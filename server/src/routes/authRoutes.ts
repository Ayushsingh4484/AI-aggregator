import { Router } from 'express';
import { db, hashPassword } from '../db/index.js';

export const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup
authRouter.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const displayName = (name && typeof name === 'string' && name.trim()) 
      ? name.trim() 
      : trimmedEmail.split('@')[0];

    const user = await db.createUser(trimmedEmail, password, displayName);
    const { token } = await db.createSession(user.id);

    return res.status(201).json({
      message: 'Account created successfully',
      user,
      token,
    });
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    next(error);
  }
});

// POST /api/auth/signin
authRouter.post('/signin', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Both email and password are required.' });
    }

    const trimmedEmail = String(email).trim().toLowerCase();
    const user = await db.findUserByEmail(trimmedEmail);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const incomingHash = hashPassword(String(password), user.salt);
    if (incomingHash !== user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { token } = await db.createSession(user.id);

    return res.json({
      message: 'Signed in successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
authRouter.get('/me', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or malformed authorization header.' });
    }

    const token = authHeader.slice(7).trim();
    const user = await db.validateSession(token);

    if (!user) {
      return res.status(401).json({ error: 'Session is invalid or has expired. Please sign in again.' });
    }

    return res.json({ user });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/signout
authRouter.post('/signout', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      await db.deleteSession(token);
    }
    return res.json({ success: true, message: 'Signed out successfully.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/forgot-password
authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const resetData = await db.createPasswordReset(trimmedEmail);

    if (!resetData) {
      // For security, don't leak user existence directly, but return clear status
      return res.json({
        success: true,
        message: 'If an account exists for this email, password reset instructions have been generated.',
      });
    }

    return res.json({
      success: true,
      message: 'Password reset instructions have been generated.',
      resetToken: resetData.resetToken,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/reset-password
authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Reset token is required.' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    await db.resetPassword(token.trim(), newPassword);

    return res.json({
      success: true,
      message: 'Your password has been successfully reset. You can now sign in with your new password.',
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || 'Failed to reset password.' });
  }
});
