const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    const orak = db.prepare(`
        SELECT
            reservations.*,
            trainers.nev AS edzo_nev,
            users.nev AS tag_nev
        FROM reservations
        JOIN trainers ON reservations.trainer_id = trainers.id
        JOIN users ON reservations.user_id = users.id
    `).all();

    res.json(orak);
});

router.get('/edzo/:id', (req, res) => {
    const orak = db.prepare(`
        SELECT * FROM reservations
        WHERE trainer_id = ?
    `).all(req.params.id);

    res.json(orak);
});

router.post('/', (req, res) => {
    try {
        const { user_id, trainer_id, datum, idopont } = req.body;

        if (!user_id || !trainer_id || !datum || !idopont) {
            return res.status(400).json({
                error: 'Minden mező kötelező!'
            });
        }

        const foglalt = db.prepare(`
            SELECT id FROM reservations
            WHERE trainer_id = ?
            AND datum = ?
            AND idopont = ?
            AND statusz = 'foglalt'
        `).get(trainer_id, datum, idopont);

        if (foglalt) {
            return res.status(409).json({
                error: 'Ez az időpont már foglalt!'
            });
        }

        const result = db.prepare(`
            INSERT INTO reservations
            (user_id, trainer_id, datum, idopont)
            VALUES (?, ?, ?, ?)
        `).run(user_id, trainer_id, datum, idopont);

        res.status(201).json({
            message: 'Sikeres időpontfoglalás!',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Nem sikerült a foglalás!'
        });
    }
});

router.delete('/:id', (req, res) => {
    const result = db.prepare(`
        UPDATE reservations
        SET statusz = 'lemondott'
        WHERE id = ? AND statusz = 'foglalt'
    `).run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            error: 'Nincs ilyen aktív foglalás!'
        });
    }

    res.json({ message: 'Foglalás lemondva!' });
});

module.exports = router;