const express = require('express');
const {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  createOrderHandler,
  listOrdersHandler,
  getOrderHandler,
  acceptOrderHandler,
  cancelOrderHandler,
} = require('../controllers/orderController');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  requireRole('admin'),
  validate(createOrderSchema),
  createOrderHandler
);
router.get(
  '/',
  requireRole('admin'),
  validate(listOrdersQuerySchema, 'query'),
  listOrdersHandler
);
router.get(
  '/:id',
  requireRole('admin', 'rider'),
  validate(orderIdParamSchema, 'params'),
  getOrderHandler
);
router.post(
  '/:id/accept',
  requireRole('admin'),
  validate(orderIdParamSchema, 'params'),
  acceptOrderHandler
);
router.post(
  '/:id/cancel',
  requireRole('admin'),
  validate(orderIdParamSchema, 'params'),
  cancelOrderHandler
);

module.exports = router;
