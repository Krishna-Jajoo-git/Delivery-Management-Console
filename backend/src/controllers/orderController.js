const { z } = require('zod');
const {
  createOrder,
  listOrders,
  findOrderById,
  findRiderByUserId,
} = require('../services/orderService');
const { transitionOrder } = require('../services/orderStatus');
const { assignNearestRider } = require('../services/assignment');
const { emitSync } = require('../config/socket');
const { AppError } = require('../utils/errors');

const ORDER_STATUSES = [
  'placed',
  'accepted',
  'rider_assigned',
  'picked_up',
  'delivered',
  'cancelled',
];

const createOrderSchema = z.object({
  store_id: z.coerce.number().int().positive('Valid store_id is required'),
  customer_lat: z
    .number({ invalid_type_error: 'customer_lat must be a number' })
    .finite()
    .min(-90, 'customer_lat must be >= -90')
    .max(90, 'customer_lat must be <= 90'),
  customer_lng: z
    .number({ invalid_type_error: 'customer_lng must be a number' })
    .finite()
    .min(-180, 'customer_lng must be >= -180')
    .max(180, 'customer_lng must be <= 180'),
  amount: z
    .number({ invalid_type_error: 'amount must be a number' })
    .finite()
    .positive('amount must be greater than 0'),
});

const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
});

const orderIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid order id'),
});

async function createOrderHandler(req, res, next) {
  try {
    const { store_id, customer_lat, customer_lng, amount } = req.body;
    const order = await createOrder({
      storeId: store_id,
      customerLat: customer_lat,
      customerLng: customer_lng,
      amount,
    });
    emitSync();
    return res.status(201).json({ order });
  } catch (err) {
    return next(err);
  }
}

async function listOrdersHandler(req, res, next) {
  try {
    const { status } = req.query;
    const orders = await listOrders({ status });
    return res.status(200).json({ orders });
  } catch (err) {
    return next(err);
  }
}

async function getOrderHandler(req, res, next) {
  try {
    const order = await findOrderById(req.params.id);
    if (!order) {
      return next(new AppError(404, 'Order not found'));
    }

    if (req.user.role === 'rider') {
      const rider = await findRiderByUserId(req.user.id);
      if (!rider || order.rider_id !== rider.id) {
        return next(new AppError(403, 'Forbidden: cannot view another rider order'));
      }
    }

    return res.status(200).json({ order });
  } catch (err) {
    return next(err);
  }
}

async function acceptOrderHandler(req, res, next) {
  try {
    await transitionOrder(req.params.id, 'accepted');
    const order = await assignNearestRider(req.params.id);
    emitSync({ riderId: order.rider_id });
    return res.status(200).json({ order });
  } catch (err) {
    return next(err);
  }
}

async function cancelOrderHandler(req, res, next) {
  try {
    const order = await transitionOrder(req.params.id, 'cancelled');
    emitSync({ riderId: order.rider_id });
    return res.status(200).json({ order });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  createOrderHandler,
  listOrdersHandler,
  getOrderHandler,
  acceptOrderHandler,
  cancelOrderHandler,
};
