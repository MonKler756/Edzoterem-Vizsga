const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
    const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Hiányzó token, jelentkezz be!' });
  }
  const token = header.split(' ')[1];
  try {