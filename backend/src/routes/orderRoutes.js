const express = require('express');
const {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  createOrderHandler,
  listOrdersHandler,
  getOrderHandler,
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

module.exports = router;
