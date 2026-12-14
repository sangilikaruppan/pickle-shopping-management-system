import { z } from 'zod';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Customer } from '../models/Customer.js';
import { env, isRazorpayConfigured } from '../config/env.js';
import { checkoutPayloadSchema } from '../utils/validators.js';
import { generateOrderId } from '../utils/orderId.js';
import { validateAndPriceCart, deductStockForOrder } from '../services/inventoryService.js';
import { createRazorpayOrder, verifyRazorpaySignature } from '../services/razorpayService.js';
import { sendOwnerOrderWhatsApp } from '../services/whatsappService.js';
import { upsertCustomerFromCheckout } from './orderController.js';
import { AppError } from '../middleware/errorHandler.js';

export const createOnlinePaymentOrder = async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      throw new AppError(
        'Online payment via Razorpay is not configured yet. Please use Cash on Delivery or configure Razorpay test keys.',
        503
      );
    }

    const payload = checkoutPayloadSchema.parse(req.body);
    const priced = await validateAndPriceCart(payload.items);

    const customerDoc = await upsertCustomerFromCheckout({
      customer: payload.customer,
      shippingAddress: payload.shippingAddress,
      incrementOrder: false,
    });

    const orderId = generateOrderId();
    const rpOrder = await createRazorpayOrder({
      amountInRupees: priced.grandTotal,
      receipt: orderId,
      notes: {
        orderId,
        customerMobile: payload.customer.mobile,
      },
    });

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
      paymentMethod: 'ONLINE',
      paymentStatus: 'Pending',
      orderStatus: 'Awaiting Payment',
      razorpayOrderId: rpOrder.id,
      statusHistory: [
        {
          status: 'Awaiting Payment',
          note: 'Initiated Razorpay online payment.',
          updatedBy: 'customer',
        },
      ],
    });

    await Payment.create({
      order: order._id,
      orderId: order.orderId,
      gateway: 'Razorpay',
      razorpayOrderId: rpOrder.id,
      amount: order.grandTotal,
      currency: 'INR',
      status: 'Created',
      metadata: { receipt: orderId },
    });

    res.status(201).json({
      orderId: order.orderId,
      orderMongoId: order._id,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: env.razorpay.keyId,
      prefill: {
        name: payload.customer.name,
        email: payload.customer.email || '',
        contact: payload.customer.mobile,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyOnlinePayment = async (req, res, next) => {
  try {
    const schema = z.object({
      razorpay_order_id: z.string().trim().min(1),
      razorpay_payment_id: z.string().trim().min(1),
      razorpay_signature: z.string().trim().min(1),
    });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = schema.parse(req.body);

    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!order) throw new AppError('Order not found for this payment.', 404);

    // Idempotent check if already verified
    if (order.paymentStatus === 'Paid' && order.razorpayPaymentId === razorpay_payment_id) {
      return res.json({ order, verified: true });
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      await Payment.updateOne(
        { razorpayOrderId: razorpay_order_id },
        {
          $set: {
            status: 'Failed',
            razorpayPaymentId: razorpay_payment_id,
            razorpaySignature: razorpay_signature,
            failureReason: 'Invalid Razorpay signature verification.',
          },
        }
      );
      order.paymentStatus = 'Failed';
      await order.save();
      throw new AppError('Payment signature verification failed.', 400);
    }

    // Re-validate and deduct stock atomically only after server-side signature verification
    await deductStockForOrder(order._id);
    order.stockDeducted = true;

    order.paymentStatus = 'Paid';
    order.orderStatus = 'Confirmed';
    order.razorpayPaymentId = razorpay_payment_id;
    order.statusHistory.push({
      status: 'Confirmed',
      note: `Online payment verified (Payment ID: ${razorpay_payment_id}).`,
      updatedBy: 'razorpay-verification',
    });
    await order.save();

    await Payment.updateOne(
      { razorpayOrderId: razorpay_order_id },
      {
        $set: {
          status: 'Verified',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          verifiedAt: new Date(),
        },
      }
    );

    await Customer.updateOne(
      { _id: order.customer },
      {
        $inc: { totalOrders: 1, totalSpent: order.grandTotal },
        $set: { lastOrderAt: new Date() },
      }
    );

    const whatsappResult = await sendOwnerOrderWhatsApp(order);
    const freshOrder = await Order.findById(order._id).lean();

    res.json({
      verified: true,
      order: freshOrder,
      whatsappNotification: whatsappResult,
    });
  } catch (err) {
    next(err);
  }
};

export const handleOnlinePaymentFailure = async (req, res, next) => {
  try {
    const schema = z.object({
      razorpay_order_id: z.string().trim().min(1),
      reason: z.string().trim().max(300).optional().default('Payment cancelled or failed by customer.'),
      cancelled: z.boolean().optional().default(false),
    });

    const { razorpay_order_id, reason, cancelled } = schema.parse(req.body);
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!order) throw new AppError('Order not found.', 404);

    if (order.paymentStatus === 'Paid') {
      return res.json({ message: 'Payment was already verified.', order });
    }

    order.paymentStatus = 'Failed';
    order.orderStatus = 'Cancelled';
    order.cancellationReason = reason;
    order.statusHistory.push({
      status: 'Cancelled',
      note: reason,
      updatedBy: 'customer-payment',
    });
    await order.save();

    await Payment.updateOne(
      { razorpayOrderId: razorpay_order_id },
      {
        $set: {
          status: cancelled ? 'Cancelled' : 'Failed',
          failureReason: reason,
        },
      }
    );

    res.json({ recorded: true, orderId: order.orderId, status: order.orderStatus });
  } catch (err) {
    next(err);
  }
};
