const express = require('express');
const {
  getMyProfileHandler,
  getMyOrdersHandler,
} = require('../controllers/riderController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('rider'));
router.get('/me', getMyProfileHandler);
router.get('/orders', getMyOrdersHandler);

module.exports = router;
