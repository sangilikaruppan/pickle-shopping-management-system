import axios from 'axios';
import { env, isWhatsAppConfigured } from '../config/env.js';
import { Order } from '../models/Order.js';
import { Notification } from '../models/Notification.js';

export const formatFullAddress = (addr = {}) => {
  const parts = [
    addr.houseName,
    addr.street,
    addr.area,
    addr.city,
    addr.district,
    addr.state,
    addr.pincode ? `PIN: ${addr.pincode}` : '',
  ].filter(Boolean);
  return addr.deliveryInstructions
    ? `${parts.join(', ')} (Note: ${addr.deliveryInstructions})`
    : parts.join(', ');
};

export const buildOrderWhatsAppMessage = (order) => {
  const itemBlocks = (order.items || [])
    .map(
      (item) =>
        `${item.productName}\nWeight: ${item.weight}\nQuantity: ${item.quantity}\nPrice: ₹${item.lineTotal}`
    )
    .join('\n\n');

  const paymentLabel = order.paymentMethod === 'ONLINE' ? 'Online' : 'COD';
  const orderDate = new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return [
    'PONPICKLE – NEW ORDER RECEIVED!',
    '',
    `Order ID: ${order.orderId}`,
    '',
    `Customer Name: ${order.customerInfo?.name || ''}`,
    '',
    `Mobile Number: ${order.customerInfo?.mobile || ''}`,
    '',
    `Delivery Address: ${formatFullAddress(order.shippingAddress)}`,
    '',
    'ORDER DETAILS:',
    '',
    itemBlocks,
    '',
    `Subtotal: ₹${order.subtotal}`,
    '',
    `Delivery Charge: ₹${order.deliveryCharge}`,
    '',
    `Grand Total: ₹${order.grandTotal}`,
    '',
    `Payment Method: ${paymentLabel}`,
    '',
    `Payment Status: ${order.paymentStatus}`,
    '',
    `Order Date: ${orderDate}`,
  ].join('\n');
};

const buildCloudApiPayload = (order, messageBody) => {
  const to = env.whatsapp.ownerNumber.replace(/\D/g, '');
  if (env.whatsapp.useTemplate) {
    const itemsSummary = (order.items || [])
      .map((i) => `${i.productName} (${i.weight} x${i.quantity})`)
      .join(', ');
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: env.whatsapp.templateName,
        language: { code: env.whatsapp.templateLanguage },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: order.orderId },
              { type: 'text', text: order.customerInfo?.name || '' },
              { type: 'text', text: order.customerInfo?.mobile || '' },
              { type: 'text', text: itemsSummary.slice(0, 500) },
              { type: 'text', text: `₹${order.grandTotal}` },
              { type: 'text', text: `${order.paymentMethod} (${order.paymentStatus})` },
            ],
          },
        ],
      },
    };
  }

  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: {
      preview_url: false,
      body: messageBody,
    },
  };
};

export const sendOwnerOrderWhatsApp = async (orderDoc, { forceRetry = false } = {}) => {
  const order = typeof orderDoc?.toObject === 'function' ? orderDoc.toObject() : orderDoc;
  if (!order?._id) return null;

  // Prevent duplicate notifications unless explicitly retried by admin after a failure
  const lockFilter = forceRetry
    ? { _id: order._id, whatsappNotificationSent: false }
    : {
        _id: order._id,
        whatsappNotificationSent: false,
        whatsappNotificationStatus: { $in: ['Not Sent', 'Failed'] },
      };

  const claimed = await Order.findOneAndUpdate(
    lockFilter,
    { $set: { whatsappNotificationStatus: 'Pending' } },
    { new: true }
  );

  if (!claimed) {
    return { skipped: true, reason: 'Already sent or in progress' };
  }

  const messageBody = buildOrderWhatsAppMessage(order);
  const recipientPhone = env.whatsapp.ownerNumber.replace(/\D/g, '');

  const notification = await Notification.findOneAndUpdate(
    { order: order._id },
    {
      $setOnInsert: {
        order: order._id,
        orderId: order.orderId,
        channel: 'WhatsApp',
      },
      $set: {
        recipientPhone,
        messageBody,
        templateUsed: env.whatsapp.useTemplate ? env.whatsapp.templateName : '',
        status: 'Pending',
      },
      $inc: { attempts: 1 },
    },
    { upsert: true, new: true }
  );

  if (!isWhatsAppConfigured()) {
    const configError =
      'WhatsApp Cloud API credentials (WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN) are not configured.';
    await Notification.updateOne(
      { _id: notification._id },
      { $set: { status: 'Failed', errorMessage: configError } }
    );
    await Order.updateOne(
      { _id: order._id },
      { $set: { whatsappNotificationStatus: 'Failed', whatsappLastError: configError } }
    );
    return { sent: false, error: configError };
  }

  try {
    const endpoint = `https://graph.facebook.com/${env.whatsapp.apiVersion}/${env.whatsapp.phoneNumberId}/messages`;
    const payload = buildCloudApiPayload(order, messageBody);

    const response = await axios.post(endpoint, payload, {
      headers: {
        Authorization: `Bearer ${env.whatsapp.accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    const providerMessageId = response.data?.messages?.[0]?.id || '';

    await Notification.updateOne(
      { _id: notification._id },
      {
        $set: {
          status: 'Sent',
          providerMessageId,
          errorMessage: '',
          sentAt: new Date(),
          providerResponse: response.data,
        },
      }
    );

    await Order.updateOne(
      { _id: order._id },
      {
        $set: {
          whatsappNotificationSent: true,
          whatsappNotificationStatus: 'Sent',
          whatsappLastError: '',
        },
      }
    );

    return { sent: true, providerMessageId };
  } catch (err) {
    const apiError =
      err?.response?.data?.error?.message || err.message || 'WhatsApp Cloud API request failed';

    await Notification.updateOne(
      { _id: notification._id },
      {
        $set: {
          status: 'Failed',
          errorMessage: apiError,
          providerResponse: err?.response?.data || null,
        },
      }
    );

    await Order.updateOne(
      { _id: order._id },
      {
        $set: {
          whatsappNotificationSent: false,
          whatsappNotificationStatus: 'Failed',
          whatsappLastError: apiError,
        },
      }
    );

    // Important requirement: never fail order creation if WhatsApp delivery fails
    return { sent: false, error: apiError };
  }
};
