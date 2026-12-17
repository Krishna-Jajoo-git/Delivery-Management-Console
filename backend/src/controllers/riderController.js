const { z } = require('zod');
const {
  listRiders,
  findRiderById,
  getRiderProfileByUserId,
  listOrdersForRider,
  createRider,
} = require('../services/riderService');
const { emitSync } = require('../config/socket');
const { AppError } = require('../utils/errors');

const riderIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid rider id'),
});

const createRiderSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  lat: z
    .number({ invalid_type_error: 'lat must be a number' })
    .finite()
    .min(-90)
    .max(90),
  lng: z
    .number({ invalid_type_error: 'lng must be a number' })
    .finite()
    .min(-180)
    .max(180),
});

async function listRidersHandler(_req, res, next) {
  try {
    const riders = await listRiders();
    return res.status(200).json({ riders });
  } catch (err) {
    return next(err);
  }
}

async function getRiderOrdersHandler(req, res, next) {
  try {
    const rider = await findRiderById(req.params.id);
    if (!rider) {
      return next(new AppError(404, 'Rider not found'));
    }
    const orders = await listOrdersForRider(rider.id);
    return res.status(200).json({ rider, orders });
  } catch (err) {
    return next(err);
  }
}

async function getMyProfileHandler(req, res, next) {
  try {
    const rider = await getRiderProfileByUserId(req.user.id);
    if (!rider) {
      return next(new AppError(404, 'Rider profile not found'));
    }
    return res.status(200).json({ rider });
  } catch (err) {
    return next(err);
  }
}

async function getMyOrdersHandler(req, res, next) {
  try {
    const rider = await getRiderProfileByUserId(req.user.id);
    if (!rider) {
      return next(new AppError(404, 'Rider profile not found'));
    }
    const orders = await listOrdersForRider(rider.id);
    return res.status(200).json({ orders });
  } catch (err) {
    return next(err);
  }
}

async function createRiderHandler(req, res, next) {
  try {
    const rider = await createRider(req.body);
    emitSync();
    return res.status(201).json({ rider });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  riderIdParamSchema,
  createRiderSchema,
  listRidersHandler,
  getRiderOrdersHandler,
  getMyProfileHandler,
  getMyOrdersHandler,
  createRiderHandler,
};
