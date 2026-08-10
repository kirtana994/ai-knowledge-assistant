const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  // Get token from header
  const authHeader = req.header('Authorization');
  const token = authHeader && authHeader.split(' ')[1];

  // Check if no token
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'No token, authorization denied',
        code: 'UNAUTHORIZED'
      }
    });
  }

  // Verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Token is not valid',
        code: 'INVALID_TOKEN'
      }
    });
  }
};

module.exports = authMiddleware;
