const express = require('express');
const {
  riderIdParamSchema,
  createRiderSchema,
  listRidersHandler,
  getRiderOrdersHandler,
  createRiderHandler,
} = require('../controllers/riderController');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, requireRole('admin'));
router.get('/', listRidersHandler);
router.post('/', validate(createRiderSchema), createRiderHandler);
router.get(
  '/:id/orders',
  validate(riderIdParamSchema, 'params'),
  getRiderOrdersHandler
);

module.exports = router;
