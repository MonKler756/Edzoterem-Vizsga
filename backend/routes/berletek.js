
const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    try {
        const berletek = db.prepare(
            'SELECT * FROM berlet'
        ).all();

        res.json(berletek);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a bérletek lekérésekor!'
        });
    }
});

router.get('/:id', (req, res) => {
    const berlet = db.prepare(
        'SELECT * FROM berlet WHERE id = ?'
    ).get(req.params.id);

    if (!berlet) {
        return res.status(404).json({
            error: 'Nem található ilyen bérlet!'
        });
    }

    res.json(berlet);
});

router.post('/', (req, res) => {
    try {
        const { nev, ar, idotartam } = req.body;

        if (
            !nev ||
            ar === undefined ||
            idotartam === undefined ||
            !Number.isInteger(ar) ||
            !Number.isInteger(idotartam) ||
            ar < 0 ||
            idotartam <= 0
        ) {
            return res.status(400).json({
                error: 'Adj meg érvényes nevet, árat és időtartamot!'
            });
        }

        const result = db.prepare(`
            INSERT INTO berlet (nev, ar, idotartam)
            VALUES (?, ?, ?)
        `).run(nev, ar, idotartam);

        res.status(201).json({
            message: 'Bérlet sikeresen létrehozva!',
            id: result.lastInsertRowid
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a bérlet létrehozásakor!'
        });
    }
});

router.put('/:id', (req, res) => {
    const { nev, ar, idotartam } = req.body;

    if (
        !nev ||
        !Number.isInteger(ar) ||
        !Number.isInteger(idotartam) ||
        ar < 0 ||
        idotartam <= 0
    ) {
        return res.status(400).json({
            error: 'Adj meg érvényes adatokat!'
        });
    }

    const result = db.prepare(`
        UPDATE berlet
        SET nev = ?, ar = ?, idotartam = ?
        WHERE id = ?
    `).run(nev, ar, idotartam, req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            error: 'Nem található ilyen bérlet!'
        });
    }

    res.json({
        message: 'Bérlet sikeresen módosítva!'
    });
});

router.delete('/:id', (req, res) => {
    try {
        const result = db.prepare(
            'DELETE FROM berlet WHERE id = ?'
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        res.json({
            message: 'Bérlet sikeresen törölve!'
        });
    } catch (error) {
        console.error(error);
        res.status(409).json({
            error: 'A bérlet nem törölhető, mert már taghoz van rendelve!'
        });
    }
});

module.exports = router;
