import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'ponpickle-integration-test-secret-32chars';
process.env.RAZORPAY_KEY_ID = 'rzp_test_ponpickle123';
process.env.RAZORPAY_KEY_SECRET = 'ponpickle_test_secret_key_xyz';
process.env.ADMIN_EMAIL = 'owner@ponpickle.in';
process.env.ADMIN_PASSWORD = 'TestPassword@2026';

const { createApp } = await import('../src/app.js');
const { seedDatabase } = await import('../src/seed.js');
const { Product } = await import('../src/models/Product.js');
const { Order } = await import('../src/models/Order.js');
const { Payment } = await import('../src/models/Payment.js');
const { Customer } = await import('../src/models/Customer.js');
const { Notification } = await import('../src/models/Notification.js');
const { buildOrderWhatsAppMessage } = await import('../src/services/whatsappService.js');

describe('PONPICKLE Full E-Commerce API Integration Suite', () => {
  let mongoServer;
  let app;
  let adminToken = '';
  let createdCategoryId = '';
  let createdProductId = '';
  let codOrderId = '';
  let codOrderMongoId = '';

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await mongoose.connect(uri);
    await seedDatabase();
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('1. Health endpoint and public config respond properly', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.brand, 'PONPICKLE');

    const cfg = await request(app).get('/api/config/public');
    assert.equal(cfg.status, 200);
    assert.equal(cfg.body.contactPhone, '9361490993');
    assert.equal(cfg.body.razorpayEnabled, true);
  });

  it('2. Admin authentication blocks unauthorized access and logs in valid owner', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    assert.equal(unauth.status, 401);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'owner@ponpickle.in',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'owner@ponpickle.in',
      password: 'TestPassword@2026',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    adminToken = loginRes.body.token;
  });

  it('3. Admin can create, edit, and delete categories safely', async () => {
    const createRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Gongura Pickles', description: 'Tangy sorrel leaves pickle' });

    assert.equal(createRes.status, 201);
    createdCategoryId = createRes.body.category._id;

    const updateRes = await request(app)
      .put(`/api/categories/${createdCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated tangy Andhra gongura pickle' });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.category.description, 'Updated tangy Andhra gongura pickle');
  });

  it('4. Admin can add, edit, update stock, and browse products on storefront', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Special Gongura Prawn Pickle',
        category: createdCategoryId,
        shortDescription: 'Spicy gongura with fresh prawns',
        description: 'Traditional Andhra gongura blended with crisp spiced prawns in sesame oil.',
        ingredients: 'Prawns, Gongura Leaves, Gingelly Oil, Guntur Chilli, Garlic',
        spiceLevel: 'Fiery',
        images: [{ url: '/images/seed/prawn-pickle.jpg', publicId: '' }],
        weights: [
          { weight: '100g', price: 240, stock: 10, isAvailable: true },
          { weight: '250g', price: 520, stock: 5, isAvailable: true },
          { weight: '500g', price: 980, stock: 4, isAvailable: true },
        ],
        isFeatured: true,
        isBestSeller: true,
      });

    assert.equal(createRes.status, 201);
    createdProductId = createRes.body.product._id;

    // Customer browse & search
    const searchRes = await request(app).get('/api/products?search=Gongura');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.products.length, 1);

    // Edit product stock
    const stockRes = await request(app)
      .patch(`/api/products/${createdProductId}/stock`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        weights: [{ weight: '250g', stock: 8, price: 500 }],
      });
    assert.equal(stockRes.status, 200);
    const w250 = stockRes.body.product.weights.find((w) => w.weight === '250g');
    assert.equal(w250.stock, 8);
    assert.equal(w250.price, 500);
  });

  it('5. Cart validation computes server-side prices and rejects insufficient stock', async () => {
    const okRes = await request(app)
      .post('/api/orders/validate-cart')
      .send({
        items: [{ productId: createdProductId, weight: '250g', quantity: 2 }],
      });

    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.subtotal, 1000);
    assert.equal(okRes.body.deliveryCharge, 0); // >= 999 free delivery threshold
    assert.equal(okRes.body.grandTotal, 1000);

    const overStockRes = await request(app)
      .post('/api/orders/validate-cart')
      .send({
        items: [{ productId: createdProductId, weight: '250g', quantity: 20 }],
      });
    assert.equal(overStockRes.status, 409);
  });

  it('6. COD order reduces stock, stores snapshot & notification, and succeeds even if WhatsApp API is unconfigured', async () => {
    const orderRes = await request(app)
      .post('/api/orders/cod')
      .send({
        customer: {
          name: 'Priya Dharshini',
          mobile: '9876543210',
          email: 'priya@example.com',
        },
        shippingAddress: {
          houseName: '14B Lotus Apartments',
          street: 'Gandhi Road',
          area: 'Adyar',
          city: 'Chennai',
          district: 'Chennai',
          state: 'Tamil Nadu',
          pincode: '600020',
          deliveryInstructions: 'Ring bell twice',
        },
        items: [{ productId: createdProductId, weight: '250g', quantity: 2 }],
        paymentMethod: 'COD',
      });

    assert.equal(orderRes.status, 201);
    codOrderId = orderRes.body.order.orderId;
    codOrderMongoId = orderRes.body.order._id;
    assert.equal(orderRes.body.order.paymentMethod, 'COD');
    assert.equal(orderRes.body.order.paymentStatus, 'Pending');
    assert.equal(orderRes.body.order.orderStatus, 'Order Placed');
    assert.equal(orderRes.body.order.stockDeducted, true);

    // Verify stock deducted from 8 -> 6
    const prod = await Product.findById(createdProductId).lean();
    assert.equal(prod.weights.find((w) => w.weight === '250g').stock, 6);

    // Verify WhatsApp notification logged with exact required format
    const notif = await Notification.findOne({ order: codOrderMongoId }).lean();
    assert.ok(notif);
    assert.match(notif.messageBody, /PONPICKLE – NEW ORDER RECEIVED!/);
    assert.ok(notif.messageBody.includes(codOrderId));
    assert.ok(notif.messageBody.includes('Priya Dharshini'));

    // Verify order snapshot remains intact even if product price is later changed
    await request(app)
      .put(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        weights: [{ weight: '250g', price: 650, stock: 6, isAvailable: true }],
      });

    const trackRes = await request(app).get(
      `/api/orders/track?orderId=${codOrderId}&mobile=9876543210`
    );
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.body.order.items[0].unitPrice, 500);
  });

  it('7. Razorpay verification verifies HMAC-SHA256 signature, prevents invalid signatures, and handles failures', async () => {
    const rpOrderId = 'order_test_rp_001';
    const customer = await Customer.findOne({ mobile: '9876543210' });
    const pendingOrder = await Order.create({
      orderId: 'PP-TEST-RP-001',
      customer: customer._id,
      customerInfo: { name: 'Priya Dharshini', mobile: '9876543210', email: 'priya@example.com' },
      shippingAddress: {
        houseName: '14B',
        street: 'Gandhi Road',
        area: 'Adyar',
        city: 'Chennai',
        district: 'Chennai',
        state: 'Tamil Nadu',
        pincode: '600020',
      },
      items: [
        {
          product: createdProductId,
          productName: 'Special Gongura Prawn Pickle',
          weight: '250g',
          quantity: 1,
          unitPrice: 650,
          lineTotal: 650,
        },
      ],
      subtotal: 650,
      deliveryCharge: 60,
      grandTotal: 710,
      paymentMethod: 'ONLINE',
      paymentStatus: 'Pending',
      orderStatus: 'Awaiting Payment',
      razorpayOrderId: rpOrderId,
    });
    await Payment.create({
      order: pendingOrder._id,
      orderId: pendingOrder.orderId,
      gateway: 'Razorpay',
      razorpayOrderId: rpOrderId,
      amount: 710,
      status: 'Created',
    });

    // Tampered signature must fail
    const badVerify = await request(app).post('/api/payments/razorpay/verify').send({
      razorpay_order_id: rpOrderId,
      razorpay_payment_id: 'pay_test_123',
      razorpay_signature: 'invalid_signature',
    });
    assert.equal(badVerify.status, 400);

    // Valid signature succeeds and deducts stock (6 -> 5)
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${rpOrderId}|pay_test_valid_999`)
      .digest('hex');

    const okVerify = await request(app).post('/api/payments/razorpay/verify').send({
      razorpay_order_id: rpOrderId,
      razorpay_payment_id: 'pay_test_valid_999',
      razorpay_signature: validSig,
    });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.body.verified, true);
    assert.equal(okVerify.body.order.paymentStatus, 'Paid');
    assert.equal(okVerify.body.order.orderStatus, 'Confirmed');
    assert.equal(okVerify.body.order.stockDeducted, true);

    const prodAfterPay = await Product.findById(createdProductId).lean();
    assert.equal(prodAfterPay.weights.find((w) => w.weight === '250g').stock, 5);

    // Verify WhatsApp message formatter matches required layout
    const formatted = buildOrderWhatsAppMessage(okVerify.body.order);
    assert.ok(formatted.includes('Payment Method: Online'));
    assert.ok(formatted.includes('Payment Status: Paid'));
  });

  it('8. Cancelling an order restores stock exactly once and updates reports & CSV export', async () => {
    const cancelRes = await request(app)
      .patch(`/api/orders/admin/${codOrderMongoId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Cancelled', note: 'Customer requested cancel' });

    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.order.orderStatus, 'Cancelled');
    assert.equal(cancelRes.body.order.stockRestored, true);

    // Stock should restore from 5 -> 7 (2 units from COD order)
    const prod = await Product.findById(createdProductId).lean();
    assert.equal(prod.weights.find((w) => w.weight === '250g').stock, 7);

    // Calling cancel again must not restore stock twice
    await request(app)
      .patch(`/api/orders/admin/${codOrderMongoId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Cancelled' });
    const prodAfterRepeat = await Product.findById(createdProductId).lean();
    assert.equal(prodAfterRepeat.weights.find((w) => w.weight === '250g').stock, 7);

    // Reports & CSV export
    const reportRes = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(reportRes.status, 200);
    assert.ok(reportRes.body.summary.totalRevenue >= 710);

    const csvRes = await request(app)
      .get('/api/admin/reports/export.csv')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes('Order ID'));
    assert.ok(csvRes.text.includes('PP-TEST-RP-001'));

    // Cleanup product & category deletion
    const delCatBlocked = await request(app)
      .delete(`/api/categories/${createdCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delCatBlocked.status, 409);

    const delProd = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delProd.status, 200);

    const delCatOk = await request(app)
      .delete(`/api/categories/${createdCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delCatOk.status, 200);
  });
});
