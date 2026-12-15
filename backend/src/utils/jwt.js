const jwt = require('jsonwebtoken');
const { env, requireEnv } = require('../config/env');

function signToken(payload) {
  const secret = requireEnv('JWT_SECRET', env.jwtSecret);
  return jwt.sign(payload, secret, { expiresIn: env.jwtExpiresIn });
}

function verifyToken(token) {
  const secret = requireEnv('JWT_SECRET', env.jwtSecret);
  return jwt.verify(token, secret);
}

module.exports = { signToken, verifyToken };
