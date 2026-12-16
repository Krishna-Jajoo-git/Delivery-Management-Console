const { verifyToken } = require('../utils/jwt');
const { findUserById } = require('../services/userService');
const { AppError } = require('../utils/errors');

async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(new AppError(401, 'Authentication required'));
    }

    const decoded = verifyToken(token);
    const user = await findUserById(decoded.sub);
    if (!user) {
      return next(new AppError(401, 'Invalid or expired token'));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Invalid or expired token'));
    }
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Forbidden: insufficient permissions'));
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
