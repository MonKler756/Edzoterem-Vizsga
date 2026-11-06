const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    const edzok = db.prepare('SELECT * FROM trainers').all();
    res.json(edzok);
});

router.post('/', (req, res) => {
    try {
        const { nev, email, telefonszam, specializacio } = req.body;

        if (!nev || !email || !telefonszam || !specializacio) {
            return res.status(400).json({
                error: 'Minden mező kötelező!'
            });
        }

        const result = db.prepare(`
            INSERT INTO trainers (nev, email, telefonszam, specializacio)
            VALUES (?, ?, ?, ?)
        `).run(nev, email, telefonszam, specializacio);

        res.status(201).json({
            message: 'Edző sikeresen létrehozva!',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(error.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 409 : 500).json({
            error: 'Nem sikerült létrehozni az edzőt.'
        });
    }
});

module.exports = router;