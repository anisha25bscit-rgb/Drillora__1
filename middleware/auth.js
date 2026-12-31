const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'drillora_super_secret_jwt_key_change_in_production';

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token.' });
  }
}

module.exports = { authMiddleware, JWT_SECRET };
