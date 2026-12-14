import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Customer } from '../models/Customer.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.js';

export const getDashboardStats = async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const activeOrderFilter = { orderStatus: { $ne: 'Awaiting Payment' } };
    const revenueOrderFilter = {
      orderStatus: { $nin: ['Awaiting Payment', 'Cancelled'] },
    };

    const [
      totalOrders,
      todaysOrders,
      totalProducts,
      totalCustomers,
      pendingOrders,
      completedOrders,
      revenueAgg,
      monthlySalesAgg,
      monthlySeries,
      recentOrders,
      allProducts,
    ] = await Promise.all([
      Order.countDocuments(activeOrderFilter),
      Order.countDocuments({ ...activeOrderFilter, createdAt: { $gte: startOfToday } }),
      Product.countDocuments({}),
      Customer.countDocuments({ totalOrders: { $gt: 0 } }),
      Order.countDocuments({
        orderStatus: { $in: ['Order Placed', 'Confirmed', 'Processing', 'Shipped'] },
      }),
      Order.countDocuments({ orderStatus: 'Delivered' }),
      Order.aggregate([
        { $match: revenueOrderFilter },
        { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' } } },
      ]),
      Order.aggregate([
        { $match: { ...revenueOrderFilter, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, monthlySales: { $sum: '$grandTotal' } } },
      ]),
      Order.aggregate([
        { $match: { ...revenueOrderFilter, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$grandTotal' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Order.find(activeOrderFilter).sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({}).populate('category', 'name').lean({ virtuals: true }),
    ]);

    const lowStockAlerts = [];
    const outOfStockProducts = [];

    for (const p of allProducts) {
      const totalStock = p.weights.reduce((s, w) => s + (w.stock || 0), 0);
      if (p.isOutOfStock || totalStock === 0) {
        outOfStockProducts.push({
          _id: p._id,
          name: p.name,
          category: p.category?.name || '',
          totalStock,
        });
      } else {
        const lowWeights = p.weights.filter(
          (w) => w.isAvailable !== false && w.stock <= (p.lowStockThreshold ?? 5)
        );
        if (lowWeights.length > 0) {
          lowStockAlerts.push({
            _id: p._id,
            name: p.name,
            category: p.category?.name || '',
            lowWeights: lowWeights.map((w) => ({ weight: w.weight, stock: w.stock })),
          });
        }
      }
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedSeries = monthlySeries.map((entry) => ({
      label: `${monthNames[entry._id.month - 1]} ${entry._id.year}`,
      revenue: entry.revenue,
      orders: entry.orders,
    }));

    res.json({
      kpis: {
        totalOrders,
        todaysOrders,
        totalProducts,
        totalCustomers,
        pendingOrders,
        completedOrders,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        monthlySales: monthlySalesAgg[0]?.monthlySales || 0,
      },
      monthlySeries: formattedSeries,
      lowStockAlerts,
      outOfStockProducts,
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
};

export const getCustomersList = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = { totalOrders: { $gt: 0 } };
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { mobile: regex }, { email: regex }];
    }

    const customers = await Customer.find(filter).sort({ lastOrderAt: -1, createdAt: -1 }).lean();
    res.json({ customers });
  } catch (err) {
    next(err);
  }
};

export const getCustomerDetails = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) throw new AppError('Customer not found.', 404);

    const orders = await Order.find({
      customer: customer._id,
      orderStatus: { $ne: 'Awaiting Payment' },
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ customer, orders });
  } catch (err) {
    next(err);
  }
};

export const getSalesReports = async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(startOfToday);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    const validMatch = { orderStatus: { $nin: ['Awaiting Payment', 'Cancelled'] } };

    const [dailyAgg, weeklyAgg, monthlyAgg, totalAgg, dailyBreakdown, bestSellers] =
      await Promise.all([
        Order.aggregate([
          { $match: { ...validMatch, createdAt: { $gte: startOfToday } } },
          { $group: { _id: null, revenue: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: { ...validMatch, createdAt: { $gte: startOfWeek } } },
          { $group: { _id: null, revenue: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: { ...validMatch, createdAt: { $gte: startOfMonth } } },
          { $group: { _id: null, revenue: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: validMatch },
          { $group: { _id: null, revenue: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
        ]),
        Order.aggregate([
          { $match: { ...validMatch, createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              revenue: { $sum: '$grandTotal' },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Order.aggregate([
          { $match: validMatch },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.product',
              productName: { $first: '$items.productName' },
              unitsSold: { $sum: '$items.quantity' },
              revenue: { $sum: '$items.lineTotal' },
            },
          },
          { $sort: { unitsSold: -1, revenue: -1 } },
          { $limit: 10 },
        ]),
      ]);

    res.json({
      summary: {
        dailySales: dailyAgg[0]?.revenue || 0,
        dailyOrders: dailyAgg[0]?.orders || 0,
        weeklySales: weeklyAgg[0]?.revenue || 0,
        weeklyOrders: weeklyAgg[0]?.orders || 0,
        monthlySales: monthlyAgg[0]?.revenue || 0,
        monthlyOrders: monthlyAgg[0]?.orders || 0,
        totalRevenue: totalAgg[0]?.revenue || 0,
        totalOrders: totalAgg[0]?.orders || 0,
      },
      dailyBreakdown: dailyBreakdown.map((d) => ({
        date: d._id,
        revenue: d.revenue,
        orders: d.orders,
      })),
      bestSellingProducts: bestSellers,
    });
  } catch (err) {
    next(err);
  }
};

const csvEscape = (value) => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportOrdersCsv = async (req, res, next) => {
  try {
    const { status = '', startDate = '', endDate = '' } = req.query;
    const filter = { orderStatus: { $ne: 'Awaiting Payment' } };
    if (status) filter.orderStatus = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();

    const headers = [
      'Order ID',
      'Order Date',
      'Customer Name',
      'Mobile Number',
      'Email',
      'Delivery Address',
      'Items',
      'Subtotal (INR)',
      'Delivery Charge (INR)',
      'Grand Total (INR)',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'WhatsApp Status',
    ];

    const rows = orders.map((o) => {
      const addr = o.shippingAddress || {};
      const fullAddress = [
        addr.houseName,
        addr.street,
        addr.area,
        addr.city,
        addr.district,
        addr.state,
        addr.pincode,
      ]
        .filter(Boolean)
        .join(', ');

      const itemsText = (o.items || [])
        .map((i) => `${i.productName} (${i.weight} x${i.quantity} @ ₹${i.unitPrice})`)
        .join(' | ');

      return [
        o.orderId,
        new Date(o.createdAt).toISOString(),
        o.customerInfo?.name || '',
        o.customerInfo?.mobile || '',
        o.customerInfo?.email || '',
        fullAddress,
        itemsText,
        o.subtotal,
        o.deliveryCharge,
        o.grandTotal,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.whatsappNotificationStatus,
      ]
        .map(csvEscape)
        .join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ponpickle-orders-report.csv"');
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
};

export const getNotificationLogs = async (_req, res, next) => {
  try {
    const notifications = await Notification.find({}).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
};
