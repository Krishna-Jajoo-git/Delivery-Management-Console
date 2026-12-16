const { z } = require('zod');
const {
  listRiders,
  findRiderById,
  getRiderProfileByUserId,
  listOrdersForRider,
} = require('../services/riderService');
const { AppError } = require('../utils/errors');

const riderIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid rider id'),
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

module.exports = {
  riderIdParamSchema,
  listRidersHandler,
  getRiderOrdersHandler,
  getMyProfileHandler,
  getMyOrdersHandler,
};
