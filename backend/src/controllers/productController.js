import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import { productPayloadSchema } from '../utils/validators.js';
import { AppError } from '../middleware/errorHandler.js';

export const getPublicProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      featured = '',
      bestSeller = '',
      sort = 'featured',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = { isEnabled: true };

    if (category) {
      if (mongoose.isValidObjectId(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({ slug: category.toLowerCase(), isActive: true }).lean();
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({ products: [], total: 0, page: 1, pages: 0 });
        }
      }
    }

    if (featured === 'true') filter.isFeatured = true;
    if (bestSeller === 'true') filter.isBestSeller = true;

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { shortDescription: regex }, { description: regex }, { ingredients: regex }];
    }

    let sortSpec = { isFeatured: -1, isBestSeller: -1, createdAt: -1 };
    if (sort === 'bestseller') sortSpec = { totalSold: -1, isBestSeller: -1 };
    if (sort === 'newest') sortSpec = { createdAt: -1 };
    if (sort === 'name') sortSpec = { name: 1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));

    let products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortSpec)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean({ virtuals: true });

    if (sort === 'price_asc') {
      products = products.sort((a, b) => (a.startingPrice || 0) - (b.startingPrice || 0));
    } else if (sort === 'price_desc') {
      products = products.sort((a, b) => (b.startingPrice || 0) - (a.startingPrice || 0));
    }

    const total = await Product.countDocuments(filter);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

export const getPublicProductByIdOrSlug = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.isValidObjectId(idOrSlug)
      ? { _id: idOrSlug, isEnabled: true }
      : { slug: idOrSlug.toLowerCase(), isEnabled: true };

    const product = await Product.findOne(query)
      .populate('category', 'name slug')
      .lean({ virtuals: true });

    if (!product) throw new AppError('Product not found.', 404);
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

export const getAdminProducts = async (req, res, next) => {
  try {
    const { search = '', category = '', stockStatus = '' } = req.query;
    const filter = {};
    if (category && mongoose.isValidObjectId(category)) filter.category = category;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    let products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean({ virtuals: true });

    if (stockStatus === 'out') {
      products = products.filter((p) => p.isOutOfStock || p.totalStock === 0);
    } else if (stockStatus === 'low') {
      products = products.filter(
        (p) =>
          !p.isOutOfStock &&
          p.weights.some((w) => w.isAvailable !== false && w.stock > 0 && w.stock <= (p.lowStockThreshold ?? 5))
      );
    }

    res.json({ products });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const data = productPayloadSchema.parse(req.body);

    const categoryDoc = await Category.findById(data.category);
    if (!categoryDoc) throw new AppError('Selected category does not exist.', 400);

    const totalStock = data.weights.reduce((s, w) => s + w.stock, 0);
    const slug = await generateUniqueSlug(Product, data.name);

    const product = await Product.create({
      ...data,
      slug,
      isOutOfStock: data.isOutOfStock || totalStock === 0,
    });

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .lean({ virtuals: true });

    res.status(201).json({ product: populated });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const data = productPayloadSchema.partial().parse(req.body);
    const product = await Product.findById(req.params.id);
    if (!product) throw new AppError('Product not found.', 404);

    if (data.category) {
      const categoryDoc = await Category.findById(data.category);
      if (!categoryDoc) throw new AppError('Selected category does not exist.', 400);
      product.category = data.category;
    }

    if (data.name && data.name !== product.name) {
      product.slug = await generateUniqueSlug(Product, data.name, product._id);
      product.name = data.name;
    }

    if (data.shortDescription !== undefined) product.shortDescription = data.shortDescription;
    if (data.description !== undefined) product.description = data.description;
    if (data.ingredients !== undefined) product.ingredients = data.ingredients;
    if (data.spiceLevel !== undefined) product.spiceLevel = data.spiceLevel;
    if (data.shelfLife !== undefined) product.shelfLife = data.shelfLife;
    if (data.images !== undefined) product.images = data.images;
    if (data.weights !== undefined) {
      product.weights = data.weights;
      const totalStock = data.weights.reduce((s, w) => s + w.stock, 0);
      if (data.isOutOfStock === undefined) {
        product.isOutOfStock = totalStock === 0;
      }
    }
    if (data.isEnabled !== undefined) product.isEnabled = data.isEnabled;
    if (data.isFeatured !== undefined) product.isFeatured = data.isFeatured;
    if (data.isBestSeller !== undefined) product.isBestSeller = data.isBestSeller;
    if (data.isOutOfStock !== undefined) product.isOutOfStock = data.isOutOfStock;
    if (data.lowStockThreshold !== undefined) product.lowStockThreshold = data.lowStockThreshold;

    await product.save();

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .lean({ virtuals: true });

    res.json({ product: populated });
  } catch (err) {
    next(err);
  }
};

export const updateProductStock = async (req, res, next) => {
  try {
    const { weights, isOutOfStock } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) throw new AppError('Product not found.', 404);

    if (Array.isArray(weights)) {
      for (const patch of weights) {
        const target = product.weights.find((w) => w.weight === patch.weight);
        if (target) {
          if (patch.stock !== undefined) target.stock = Math.max(0, Number(patch.stock));
          if (patch.price !== undefined && Number(patch.price) > 0) target.price = Number(patch.price);
          if (patch.isAvailable !== undefined) target.isAvailable = Boolean(patch.isAvailable);
        }
      }
    }

    const totalStock = product.weights.reduce((s, w) => s + (Number(w.stock) || 0), 0);
    product.isOutOfStock = typeof isOutOfStock === 'boolean' ? isOutOfStock : totalStock === 0;

    await product.save();
    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .lean({ virtuals: true });

    res.json({ product: populated });
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw new AppError('Product not found.', 404);
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
