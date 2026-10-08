const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    const berletek = db.prepare('SELECT * FROM berlet').all();
    res.json(berletek);
});

module.exports = router;

router.post('/', (req, res) => {
    const { nev, ar, idotartam } = req.body;

    const result = db.prepare(`
        INSERT INTO berlet (nev, ar, idotartam)
        VALUES (?, ?, ?)
    `).run(nev, ar, idotartam);

    res.json({
        message: 'Bérlet létrehozva!',
        id: result.lastInsertRowid
    });
});