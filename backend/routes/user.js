const express = require('express');
const db = require('../database/database');

const router = express.Router();

// Összes felhasználó lekérése
router.get('/', (req, res) => {
    try {
        const users = db.prepare(
            'SELECT id, nev, email FROM users'
        ).all();

        res.json(users);
    } catch (error) {
        res.status(500).json({
            error: 'Hiba történt a felhasználók lekérésekor'
        });
    }
});

router.post('/', (req, res) => {
    try {
        const { nev, email, jelszo } = req.body;

        if (!nev || !email || !jelszo) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező'
            });
        }

        const stmt = db.prepare(`
            INSERT INTO users (nev, email, jelszo)
            VALUES (?, ?, ?)
        `);

        const result = stmt.run(nev, email, jelszo);

        res.status(201).json({
            message: 'Felhasználó sikeresen létrehozva',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba történt a felhasználó létrehozásakor'
        });
    }
});

module.exports = router;