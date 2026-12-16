const { z } = require('zod');
const { findUserByEmail, comparePassword } = require('../services/userService');
const { signToken } = require('../utils/jwt');
const { AppError } = require('../utils/errors');

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await findUserByEmail(email);
    if (!user) {
      return next(new AppError(401, 'Invalid email or password'));
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return next(new AppError(401, 'Invalid email or password'));
    }

    const token = signToken({ sub: user.id, role: user.role });

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function me(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { login, me, loginSchema };
