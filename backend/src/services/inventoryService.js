import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export const calculateDeliveryCharge = (subtotal) => {
  if (subtotal <= 0) return 0;
  if (env.store.freeDeliveryThreshold > 0 && subtotal >= env.store.freeDeliveryThreshold) {
    return 0;
  }
  return Math.max(0, env.store.deliveryCharge);
};

export const validateAndPriceCart = async (requestedItems = []) => {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new AppError('Your cart is empty.', 400);
  }

  // Merge duplicate productId + weight pairs so stock checks are accurate
  const mergedMap = new Map();
  for (const item of requestedItems) {
    const key = `${item.productId}::${item.weight}`;
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError('Quantity must be a positive integer.', 400);
    }
    const existing = mergedMap.get(key);
    if (existing) {
      existing.quantity += qty;
    } else {
      mergedMap.set(key, {
        productId: item.productId,
        weight: item.weight,
        quantity: qty,
      });
    }
  }

  const normalizedItems = Array.from(mergedMap.values());
  const productIds = [...new Set(normalizedItems.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const validatedItems = [];
  const issues = [];
  let subtotal = 0;

  for (const reqItem of normalizedItems) {
    const product = productMap.get(String(reqItem.productId));
    if (!product) {
      issues.push({
        productId: reqItem.productId,
        weight: reqItem.weight,
        reason: 'Product is no longer available.',
      });
      continue;
    }

    if (!product.isEnabled) {
      issues.push({
        productId: reqItem.productId,
        productName: product.name,
        weight: reqItem.weight,
        reason: `${product.name} is currently unavailable.`,
      });
      continue;
    }

    if (product.isOutOfStock) {
      issues.push({
        productId: reqItem.productId,
        productName: product.name,
        weight: reqItem.weight,
        reason: `${product.name} is currently out of stock.`,
      });
      continue;
    }

    const weightOption = (product.weights || []).find((w) => w.weight === reqItem.weight);
    if (!weightOption || weightOption.isAvailable === false) {
      issues.push({
        productId: reqItem.productId,
        productName: product.name,
        weight: reqItem.weight,
        reason: `${product.name} (${reqItem.weight}) is not available.`,
      });
      continue;
    }

    if (weightOption.stock < reqItem.quantity) {
      issues.push({
        productId: reqItem.productId,
        productName: product.name,
        weight: reqItem.weight,
        availableStock: weightOption.stock,
        reason:
          weightOption.stock === 0
            ? `${product.name} (${reqItem.weight}) is out of stock.`
            : `Only ${weightOption.stock} pack(s) of ${product.name} (${reqItem.weight}) left in stock.`,
      });
      continue;
    }

    const unitPrice = Number(weightOption.price);
    const lineTotal = unitPrice * reqItem.quantity;
    subtotal += lineTotal;

    validatedItems.push({
      product: product._id,
      productName: product.name,
      productDescription: product.shortDescription || product.description.slice(0, 180),
      productImage: product.images?.[0]?.url || '',
      weight: reqItem.weight,
      quantity: reqItem.quantity,
      unitPrice,
      lineTotal,
      availableStock: weightOption.stock,
    });
  }

  if (issues.length > 0) {
    throw new AppError(issues[0].reason, 409, { issues });
  }

  const deliveryCharge = calculateDeliveryCharge(subtotal);
  const grandTotal = subtotal + deliveryCharge;

  return {
    items: validatedItems,
    subtotal,
    deliveryCharge,
    grandTotal,
    freeDeliveryThreshold: env.store.freeDeliveryThreshold,
  };
};

const syncProductOutOfStockFlag = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) return;
  const totalStock = (product.weights || []).reduce((sum, w) => sum + (Number(w.stock) || 0), 0);
  if (totalStock <= 0 && !product.isOutOfStock) {
    product.isOutOfStock = true;
    await product.save();
  } else if (totalStock > 0 && product.isOutOfStock) {
    product.isOutOfStock = false;
    await product.save();
  }
};

export const deductStockForOrder = async (orderId) => {
  // Atomically claim the deduction lock so concurrent requests can never deduct twice
  const claimedOrder = await Order.findOneAndUpdate(
    { _id: orderId, stockDeducted: false },
    { $set: { stockDeducted: true } },
    { new: true }
  );

  if (!claimedOrder) {
    const existing = await Order.findById(orderId).select('stockDeducted').lean();
    if (!existing) throw new AppError('Order not found for stock deduction.', 404);
    return { alreadyDeducted: true };
  }

  const deductedItems = [];
  try {
    for (const item of claimedOrder.items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isEnabled: true,
          isOutOfStock: false,
          weights: {
            $elemMatch: {
              weight: item.weight,
              isAvailable: true,
              stock: { $gte: item.quantity },
            },
          },
        },
        {
          $inc: {
            'weights.$.stock': -item.quantity,
            totalSold: item.quantity,
          },
        },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for ${item.productName} (${item.weight}). Please update your cart.`,
          409
        );
      }

      deductedItems.push(item);
      await syncProductOutOfStockFlag(item.product);
    }

    return { alreadyDeducted: false };
  } catch (err) {
    // Roll back any partial deductions and release the stockDeducted lock
    for (const item of deductedItems) {
      await Product.updateOne(
        { _id: item.product, 'weights.weight': item.weight },
        {
          $inc: {
            'weights.$.stock': item.quantity,
            totalSold: -item.quantity,
          },
        }
      );
      await syncProductOutOfStockFlag(item.product);
    }
    await Order.updateOne({ _id: orderId }, { $set: { stockDeducted: false } });
    throw err;
  }
};

export const restoreStockForOrder = async (orderId) => {
  const claimedOrder = await Order.findOneAndUpdate(
    { _id: orderId, stockDeducted: true, stockRestored: false },
    { $set: { stockRestored: true } },
    { new: true }
  );

  if (!claimedOrder) {
    return { restored: false };
  }

  for (const item of claimedOrder.items) {
    await Product.updateOne(
      { _id: item.product, 'weights.weight': item.weight },
      {
        $inc: {
          'weights.$.stock': item.quantity,
          totalSold: -item.quantity,
        },
      }
    );
    await syncProductOutOfStockFlag(item.product);
  }

  return { restored: true };
};
