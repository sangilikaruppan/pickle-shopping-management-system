import { z } from 'zod';
import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import { Payment } from '../models/Payment.js';
import { generateOrderId } from '../utils/orderId.js';
import { checkoutPayloadSchema, normalizePhone } from '../utils/validators.js';
import {
  validateAndPriceCart,
  deductStockForOrder,
  restoreStockForOrder,
} from '../services/inventoryService.js';
import { sendOwnerOrderWhatsApp } from '../services/whatsappService.js';
import { AppError } from '../middleware/errorHandler.js';

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const upsertCustomerFromCheckout = async ({ customer, shippingAddress, incrementOrder = false, orderAmount = 0 }) => {
  const mobile = normalizePhone(customer.mobile);
  let doc = await Customer.findOne({ mobile });

  if (!doc) {
    doc = await Customer.create({
      name: customer.name,
      mobile,
      email: customer.email || '',
      latestAddress: shippingAddress,
      addresses: [shippingAddress],
      totalOrders: incrementOrder ? 1 : 0,
      totalSpent: incrementOrder ? orderAmount : 0,
      lastOrderAt: incrementOrder ? new Date() : null,
    });
    return doc;
  }

  doc.name = customer.name;
  if (customer.email) doc.email = customer.email;
  doc.latestAddress = shippingAddress;

  const addrExists = doc.addresses.some(
    (a) =>
      a.houseName === shippingAddress.houseName &&
      a.street === shippingAddress.street &&
      a.pincode === shippingAddress.pincode
  );
  if (!addrExists) {
    doc.addresses.push(shippingAddress);
  }

  if (incrementOrder) {
    doc.totalOrders += 1;
    doc.totalSpent += orderAmount;
    doc.lastOrderAt = new Date();
  }

  await doc.save();
  return doc;
};

export const validateCartEndpoint = async (req, res, next) => {
  try {
    const schema = z.object({
      items: z.array(
        z.object({
          productId: z.string().trim().min(1),
          weight: z.enum(['100g', '250g', '500g', '1kg']),
          quantity: z.coerce.number().int().min(1).max(50),
        })
      ),
    });
    const { items } = schema.parse(req.body);
    const summary = await validateAndPriceCart(items);
    res.json(summary);
  } catch (err) {
    next(err);
  }
};

export const createCodOrder = async (req, res, next) => {
  try {
    const payload = checkoutPayloadSchema.parse(req.body);
    const priced = await validateAndPriceCart(payload.items);

    const customerDoc = await upsertCustomerFromCheckout({
      customer: payload.customer,
      shippingAddress: payload.shippingAddress,
      incrementOrder: false,
    });

    const orderId = generateOrderId();
    const order = await Order.create({
      orderId,
      customer: customerDoc._id,
      customerInfo: {
        name: payload.customer.name,
        mobile: payload.customer.mobile,
        email: payload.customer.email || '',
      },
      shippingAddress: payload.shippingAddress,
      items: priced.items.map(({ availableStock: _ignored, ...item }) => item),
      subtotal: priced.subtotal,
      deliveryCharge: priced.deliveryCharge,
      grandTotal: priced.grandTotal,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Order placed with Cash on Delivery.',
          updatedBy: 'customer',
        },
      ],
    });

    try {
      await deductStockForOrder(order._id);
    } catch (stockErr) {
      await Order.deleteOne({ _id: order._id });
      throw stockErr;
    }

    await Customer.updateOne(
      { _id: customerDoc._id },
      {
        $inc: { totalOrders: 1, totalSpent: priced.grandTotal },
        $set: { lastOrderAt: new Date() },
      }
    );

    await Payment.create({
      order: order._id,
      orderId: order.orderId,
      gateway: 'COD',
      amount: order.grandTotal,
      status: 'Pending',
    });

    // Send WhatsApp notification without failing order creation if API errors
    const whatsappResult = await sendOwnerOrderWhatsApp(order);
    const freshOrder = await Order.findById(order._id).lean();

    res.status(201).json({
      order: freshOrder,
      whatsappNotification: whatsappResult,
    });
  } catch (err) {
    next(err);
  }
};

export const trackOrder = async (req, res, next) => {
  try {
    const rawOrderId = String(req.query.orderId || '').trim().toUpperCase();
    const rawMobile = normalizePhone(req.query.mobile || '');

    if (!rawOrderId || !rawMobile) {
      throw new AppError('Please provide both Order ID and Registered Mobile Number.', 400);
    }

    const order = await Order.findOne({
      orderId: rawOrderId,
      'customerInfo.mobile': rawMobile,
      orderStatus: { $ne: 'Awaiting Payment' },
    })
      .select(
        'orderId customerInfo shippingAddress items subtotal deliveryCharge grandTotal paymentMethod paymentStatus orderStatus statusHistory createdAt updatedAt'
      )
      .lean();

    if (!order) {
      throw new AppError(
        'No order found matching that Order ID and Mobile Number. Please verify and try again.',
        404
      );
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const getPublicOrderSummary = async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || '').trim().toUpperCase();
    const mobile = normalizePhone(req.query.mobile || '');
    const filter = { orderId, orderStatus: { $ne: 'Awaiting Payment' } };
    if (mobile) filter['customerInfo.mobile'] = mobile;

    const order = await Order.findOne(filter)
      .select(
        'orderId customerInfo shippingAddress items subtotal deliveryCharge grandTotal paymentMethod paymentStatus orderStatus statusHistory createdAt'
      )
      .lean();

    if (!order) throw new AppError('Order not found.', 404);
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const getAdminOrders = async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      startDate = '',
      endDate = '',
      includeIncomplete = '',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (status) {
      filter.orderStatus = status;
    } else if (includeIncomplete !== 'true') {
      filter.orderStatus = { $ne: 'Awaiting Payment' };
    }

    if (search.trim()) {
      const q = search.trim();
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderId: regex },
        { 'customerInfo.name': regex },
        { 'customerInfo.mobile': regex },
      ];
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      orders,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) throw new AppError('Order not found.', 404);
    const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 }).lean();
    res.json({ order, payment });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(ORDER_STATUSES),
      note: z.string().trim().max(300).optional().default(''),
      paymentStatus: z.enum(['Pending', 'Paid', 'Failed', 'Refunded']).optional(),
    });

    const { status, note, paymentStatus } = schema.parse(req.body);
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Order not found.', 404);

    if (order.orderStatus === 'Awaiting Payment' && status !== 'Cancelled') {
      throw new AppError('Cannot advance an order whose online payment has not been verified.', 400);
    }

    if (order.orderStatus === 'Delivered' && status === 'Cancelled') {
      throw new AppError('Delivered orders cannot be cancelled.', 400);
    }

    // Restore stock atomically once if transitioning to Cancelled
    if (status === 'Cancelled' && order.orderStatus !== 'Cancelled') {
      const { restored } = await restoreStockForOrder(order._id);
      if (restored) {
        order.stockRestored = true;
      }
      order.cancellationReason = note || 'Cancelled by owner';
      if (order.paymentStatus === 'Paid' && !paymentStatus) {
        order.paymentStatus = 'Refunded';
      }
      await Customer.updateOne(
        { _id: order.customer, totalOrders: { $gt: 0 } },
        { $inc: { totalOrders: -1, totalSpent: -order.grandTotal } }
      );
    }

    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
      await Payment.updateOne(
        { order: order._id },
        { $set: { status: paymentStatus === 'Paid' ? 'Verified' : paymentStatus } }
      );
    } else if (status === 'Delivered' && order.paymentMethod === 'COD' && order.paymentStatus === 'Pending') {
      order.paymentStatus = 'Paid';
      await Payment.updateOne(
        { order: order._id },
        { $set: { status: 'Verified', verifiedAt: new Date() } }
      );
    }

    order.orderStatus = status;
    order.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.admin?.email || 'admin',
      updatedAt: new Date(),
    });

    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

export const resendOrderWhatsApp = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new AppError('Order not found.', 404);
    const result = await sendOwnerOrderWhatsApp(order, { forceRetry: true });
    const updated = await Order.findById(order._id).lean();
    res.json({ order: updated, whatsappNotification: result });
  } catch (err) {
    next(err);
  }
};
