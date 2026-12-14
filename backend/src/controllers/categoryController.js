import { z } from 'zod';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import { AppError } from '../middleware/errorHandler.js';

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  description: z.string().trim().max(400).optional().default(''),
  image: z.string().trim().optional().default(''),
  displayOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const getPublicCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    const counts = await Product.aggregate([
      { $match: { isEnabled: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
};

export const getAdminCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find({}).sort({ displayOrder: 1, name: 1 }).lean();
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    res.json({
      categories: categories.map((cat) => ({
        ...cat,
        productCount: countMap.get(String(cat._id)) || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = await generateUniqueSlug(Category, data.name);
    const category = await Category.create({ ...data, slug });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const data = categorySchema.partial().parse(req.body);
    const category = await Category.findById(req.params.id);
    if (!category) throw new AppError('Category not found.', 404);

    if (data.name && data.name !== category.name) {
      category.slug = await generateUniqueSlug(Category, data.name, category._id);
      category.name = data.name;
    }
    if (data.description !== undefined) category.description = data.description;
    if (data.image !== undefined) category.image = data.image;
    if (data.displayOrder !== undefined) category.displayOrder = data.displayOrder;
    if (data.isActive !== undefined) category.isActive = data.isActive;

    await category.save();
    res.json({ category });
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) throw new AppError('Category not found.', 404);

    const productCount = await Product.countDocuments({ category: category._id });
    if (productCount > 0) {
      throw new AppError(
        `Cannot delete "${category.name}" because ${productCount} product(s) belong to it. Reassign or delete those products first.`,
        409
      );
    }

    await category.deleteOne();
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
