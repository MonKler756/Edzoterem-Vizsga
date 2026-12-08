
const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Hiányzó token, jelentkezz be!'
        });
    }

    const token = header.split(' ')[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (err) {
        return res.status(401).json({
            error: 'Érvénytelen vagy lejárt token'
        });
    }
}

function requireAdmin(req, res, next) {
    if (!req.user || req.user.szerepkor !== 'admin') {
        return res.status(403).json({
            error: 'Ehhez admin jogosultság kell'
        });
    }

    next();
}

module.exports = {
    verifyToken,
    requireAdmin
};
