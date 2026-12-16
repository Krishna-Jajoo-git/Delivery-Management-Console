const { listStores } = require('../services/storeService');

async function getStores(_req, res, next) {
  try {
    const stores = await listStores();
    return res.status(200).json({ stores });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getStores };
