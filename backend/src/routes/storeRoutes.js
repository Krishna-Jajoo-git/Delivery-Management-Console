const express = require('express');
const { getStores } = require('../controllers/storeController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('admin'));
router.get('/', getStores);

module.exports = router;
