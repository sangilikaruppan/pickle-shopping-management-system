import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { Admin } from './models/Admin.js';
import { Category } from './models/Category.js';
import { Product } from './models/Product.js';

const DEFAULT_CATEGORIES = [
  {
    name: 'Fish Pickle',
    slug: 'fish-pickle',
    description: 'Coastal catch cured in cold-pressed gingelly oil and roasted spices.',
    image: '/images/seed/fish-pickle.jpg',
    displayOrder: 1,
  },
  {
    name: 'Prawn Pickle',
    slug: 'prawn-pickle',
    description: 'Succulent golden-fried prawns simmered in aromatic coastal masala.',
    image: '/images/seed/prawn-pickle.jpg',
    displayOrder: 2,
  },
  {
    name: 'Chicken Pickle',
    slug: 'chicken-pickle',
    description: 'Tender boneless chicken slow-cooked with roasted garlic and Guntur chillies.',
    image: '/images/seed/chicken-pickle.jpg',
    displayOrder: 3,
  },
  {
    name: 'Garlic Pickle',
    slug: 'garlic-pickle',
    description: 'Whole country garlic cloves aged in tangy tamarind and fenugreek oil.',
    image: '/images/seed/garlic-pickle.jpg',
    displayOrder: 4,
  },
  {
    name: 'Mango Pickle',
    slug: 'mango-pickle',
    description: 'Sun-dried raw orchard mangoes blended with stone-ground mustard and chilli.',
    image: '/images/seed/mango-pickle.jpg',
    displayOrder: 5,
  },
  {
    name: 'Other Pickles',
    slug: 'other-pickles',
    description: 'Heritage seasonal pickles crafted in small family-kitchen batches.',
    image: '/images/seed/hero-spread.jpg',
    displayOrder: 6,
  },
];

export const seedDatabase = async ({ closeConnection = false } = {}) => {
  if (mongoose.connection.readyState === 0 && !process.env.MONGODB_URI && !env.mongodbUri) {
    throw new Error('MONGODB_URI must be set before running the seed script.');
  }

  // 1. Seed Default Owner Admin if missing
  const adminEmail = env.adminEmail.toLowerCase();
  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const initialPassword = env.adminPassword || 'Ponpickle@2026';
    const passwordHash = await Admin.hashPassword(initialPassword);
    await Admin.create({
      name: env.adminName,
      email: adminEmail,
      passwordHash,
      role: 'owner',
      isActive: true,
    });
    console.log(`Seeded owner admin account: ${adminEmail}`);
  }

  // 2. Seed Categories
  const categoryMap = new Map();
  for (const cat of DEFAULT_CATEGORIES) {
    let doc = await Category.findOne({ slug: cat.slug });
    if (!doc) {
      doc = await Category.create(cat);
    }
    categoryMap.set(cat.slug, doc._id);
  }

  // 3. Seed Starter Products if collection is empty
  const existingProductsCount = await Product.countDocuments();
  if (existingProductsCount === 0) {
    const starterProducts = [
      {
        name: 'Kanyakumari Special Fish Pickle',
        slug: 'kanyakumari-special-fish-pickle',
        category: categoryMap.get('fish-pickle'),
        shortDescription: 'Boneless coastal seer fish cubes slow-simmered in cold-pressed gingelly oil.',
        description:
          'Handcrafted in small coastal batches using firm, boneless seer fish cubes marinated in turmeric and sun-dried red chillies. Slow-simmered in pure cold-pressed sesame oil with tempered mustard seeds, fresh curry leaves, and whole roasted garlic pods for a deep, lingering coastal aroma.',
        ingredients: [
          'Boneless Seer Fish',
          'Cold-Pressed Gingelly Oil',
          'Guntur Red Chilli Powder',
          'Whole Garlic Cloves',
          'Fresh Curry Leaves',
          'Fenugreek Seeds',
          'Mustard Seeds',
          'Rock Salt',
        ],
        spiceLevel: 'Traditional Spicy',
        shelfLife: '6 Months',
        images: [{ url: '/images/seed/fish-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 199, stock: 25, isAvailable: true },
          { weight: '250g', price: 429, stock: 30, isAvailable: true },
          { weight: '500g', price: 799, stock: 18, isAvailable: true },
          { weight: '1kg', price: 1499, stock: 10, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: true,
        isBestSeller: true,
      },
      {
        name: 'Royal Malabar Prawn Pickle',
        slug: 'royal-malabar-prawn-pickle',
        category: categoryMap.get('prawn-pickle'),
        shortDescription: 'Plump, hand-cleaned tiger prawns tossed in fiery crimson masala and garlic.',
        description:
          'Freshly caught prawns cleaned, deveined, and pan-seared to lock in natural sweetness before folding into our heritage spice base of Kashmiri and Guntur chillies, ginger juliennes, and aged vinegar. Every spoonful delivers bold coastal warmth.',
        ingredients: [
          'Fresh Deveined Prawns',
          'Cold-Pressed Sesame Oil',
          'Kashmiri & Guntur Chillies',
          'Ginger & Garlic Paste',
          'Curry Leaves',
          'Turmeric',
          'Fenugreek',
          'Natural Vinegar',
        ],
        spiceLevel: 'Fiery',
        shelfLife: '6 Months',
        images: [{ url: '/images/seed/prawn-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 229, stock: 20, isAvailable: true },
          { weight: '250g', price: 489, stock: 24, isAvailable: true },
          { weight: '500g', price: 929, stock: 15, isAvailable: true },
          { weight: '1kg', price: 1749, stock: 8, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: true,
        isBestSeller: true,
      },
      {
        name: 'Heritage Andhra Chicken Pickle',
        slug: 'heritage-andhra-chicken-pickle',
        category: categoryMap.get('chicken-pickle'),
        shortDescription: 'Succulent boneless chicken morsels infused with roasted cloves, cardamom, and chilli.',
        description:
          'Prepared using tender boneless chicken pieces crisped to golden perfection and steeped in freshly stone-ground garam masala, roasted garlic, and pure groundnut-sesame oil blend. Pairs effortlessly with steamed rice, ghee dosa, or parotta.',
        ingredients: [
          'Boneless Chicken',
          'Cold-Pressed Groundnut Oil',
          'Guntur Chilli Powder',
          'Fresh Garlic & Ginger',
          'Whole Garam Masala',
          'Lemon Juice',
          'Curry Leaves',
          'Sea Salt',
        ],
        spiceLevel: 'Traditional Spicy',
        shelfLife: '5 Months',
        images: [{ url: '/images/seed/chicken-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 189, stock: 22, isAvailable: true },
          { weight: '250g', price: 399, stock: 28, isAvailable: true },
          { weight: '500g', price: 749, stock: 16, isAvailable: true },
          { weight: '1kg', price: 1399, stock: 9, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: true,
        isBestSeller: true,
      },
      {
        name: 'Aged Poondu Garlic Pickle',
        slug: 'aged-poondu-garlic-pickle',
        category: categoryMap.get('garlic-pickle'),
        shortDescription: 'Sweet-tangy country garlic cloves mellowed in aged tamarind and roasted fenugreek.',
        description:
          'Whole country garlic pods slow-cooked until velvety soft in an heirloom South Indian masala of sun-ripened tamarind pulp, jaggery hint, asafoetida, and cold-pressed gingelly oil. Rich in flavour and comforting with curd rice or rotis.',
        ingredients: [
          'Country Garlic Cloves',
          'Aged Tamarind Pulp',
          'Cold-Pressed Gingelly Oil',
          'Red Chilli Powder',
          'Roasted Fenugreek',
          'Asafoetida',
          'Mustard Seeds',
          'Rock Salt',
        ],
        spiceLevel: 'Medium',
        shelfLife: '9 Months',
        images: [{ url: '/images/seed/garlic-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 149, stock: 35, isAvailable: true },
          { weight: '250g', price: 299, stock: 40, isAvailable: true },
          { weight: '500g', price: 549, stock: 22, isAvailable: true },
          { weight: '1kg', price: 999, stock: 12, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: true,
        isBestSeller: false,
      },
      {
        name: 'Grandma Avakaya Mango Pickle',
        slug: 'grandma-avakaya-mango-pickle',
        category: categoryMap.get('mango-pickle'),
        shortDescription: 'Crisp raw orchard mangoes cured with freshly ground mustard and sun-cured chilli.',
        description:
          'Cut from hand-picked sour green mangoes in peak summer and cured the traditional ceramic-martaban way with freshly pounded mustard flour, fenugreek, whole garlic, and golden cold-pressed sesame oil. Zero artificial preservatives.',
        ingredients: [
          'Raw Sour Mangoes',
          'Mustard Seed Flour',
          'Sun-Dried Red Chilli',
          'Cold-Pressed Gingelly Oil',
          'Fenugreek Seeds',
          'Turmeric',
          'Garlic Cloves',
          'Crystal Salt',
        ],
        spiceLevel: 'Traditional Spicy',
        shelfLife: '12 Months',
        images: [{ url: '/images/seed/mango-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 139, stock: 40, isAvailable: true },
          { weight: '250g', price: 279, stock: 36, isAvailable: true },
          { weight: '500g', price: 499, stock: 24, isAvailable: true },
          { weight: '1kg', price: 899, stock: 14, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: false,
        isBestSeller: true,
      },
      {
        name: 'Royal Heritage Ginger & Curry Leaf Pickle',
        slug: 'royal-heritage-ginger-curry-leaf-pickle',
        category: categoryMap.get('other-pickles'),
        shortDescription: 'Zesty young ginger and fragrant curry leaves balanced with tamarind and jaggery.',
        description:
          'A celebratory digestive pickle crafted from tender young ginger, crisp curry leaves, tamarind extract, and palm jaggery tempered in pure sesame oil. Bright, tangy, and aromatic.',
        ingredients: [
          'Tender Young Ginger',
          'Fresh Curry Leaves',
          'Tamarind Extract',
          'Palm Jaggery',
          'Cold-Pressed Gingelly Oil',
          'Red Chilli',
          'Asafoetida',
          'Salt',
        ],
        spiceLevel: 'Mild',
        shelfLife: '9 Months',
        images: [{ url: '/images/seed/hero-spread.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 145, stock: 25, isAvailable: true },
          { weight: '250g', price: 289, stock: 28, isAvailable: true },
          { weight: '500g', price: 529, stock: 16, isAvailable: true },
          { weight: '1kg', price: 949, stock: 10, isAvailable: true },
        ],
        isEnabled: true,
        isFeatured: false,
        isBestSeller: false,
      },
    ];

    await Product.insertMany(starterProducts);
    console.log(`Seeded ${starterProducts.length} PONPICKLE products.`);
  }

  if (closeConnection) {
    process.exit(0);
  }
};

// Run directly when invoked via `node src/seed.js`
const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase({ closeConnection: true }))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
