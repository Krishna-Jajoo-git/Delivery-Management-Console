const express = require('express');
const {
  riderIdParamSchema,
  listRidersHandler,
  getRiderOrdersHandler,
} = require('../controllers/riderController');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, requireRole('admin'));
router.get('/', listRidersHandler);
router.get(
  '/:id/orders',
  validate(riderIdParamSchema, 'params'),
  getRiderOrdersHandler
);

module.exports = router;
