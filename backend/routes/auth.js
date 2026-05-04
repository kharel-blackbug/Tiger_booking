const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');

/**
 * POST /api/auth/login
 * Validates admin credentials from .env, returns JWT.
 *
 * To add multiple admins, replace this with a DB lookup.
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ message: 'Email and password are required.' });

  // Constant-time comparison against env vars
  const emailMatch = email.toLowerCase() === (process.env.ADMIN_EMAIL || '').toLowerCase();
  const passMatch  = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH || '');

  if (!emailMatch || !passMatch)
    return res.status(401).json({ message: 'Invalid credentials.' });

  const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

module.exports = router;
