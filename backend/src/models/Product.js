import mongoose from 'mongoose';

const weightOptionSchema = new mongoose.Schema(
  {
    weight: {
      type: String,
      required: true,
      enum: ['100g', '250g', '500g', '1kg'],
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 280,
      default: '',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    ingredients: {
      type: [String],
      default: [],
    },
    spiceLevel: {
      type: String,
      enum: ['Mild', 'Medium', 'Traditional Spicy', 'Fiery'],
      default: 'Traditional Spicy',
    },
    shelfLife: {
      type: String,
      trim: true,
      default: '6 Months',
    },
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
        },
      ],
      default: [],
    },
    weights: {
      type: [weightOptionSchema],
      validate: {
        validator: (val) => Array.isArray(val) && val.length > 0,
        message: 'At least one weight option is required.',
      },
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    isOutOfStock: {
      type: Boolean,
      default: false,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },
    totalSold: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('totalStock').get(function getTotalStock() {
  if (!Array.isArray(this.weights)) return 0;
  return this.weights.reduce((sum, w) => sum + (Number(w.stock) || 0), 0);
});

productSchema.virtual('startingPrice').get(function getStartingPrice() {
  if (!Array.isArray(this.weights) || this.weights.length === 0) return 0;
  const activePrices = this.weights
    .filter((w) => w.isAvailable !== false)
    .map((w) => w.price);
  const prices = activePrices.length ? activePrices : this.weights.map((w) => w.price);
  return Math.min(...prices);
});

productSchema.index({ name: 'text', description: 'text', ingredients: 'text' });
productSchema.index({ category: 1, isEnabled: 1 });

export const Product = mongoose.model('Product', productSchema);
