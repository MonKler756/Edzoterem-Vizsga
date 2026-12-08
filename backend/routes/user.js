const express = require('express');
const router = express.Router();
const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

router.get('/', requireAdmin, (req, res) => {
    try {
        const users = db.prepare(`
            SELECT id, nev, email, kor, fogyatekossag, kepessegi_szint, szerepkor
            FROM users
        `).all();

        res.json(users);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba történt a felhasználók lekérésekor!'
        });
    }
});

module.exports = router;
