
const express = require('express');
const router = express.Router();
const db = require('../database/database');

// GET – Összes gyakorlat lekérése
router.get('/', (req, res) => {
    try {
        const exercises = db.prepare(
            'SELECT * FROM exercises'
        ).all();

        res.json(exercises);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlatok lekérésekor!'
        });
    }
});

// GET – Egy gyakorlat lekérése ID alapján
router.get('/:id', (req, res) => {
    try {
        const exercise = db.prepare(
            'SELECT * FROM exercises WHERE id = ?'
        ).get(req.params.id);

        if (!exercise) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json(exercise);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlat lekérésekor!'
        });
    }
});

// POST – Új gyakorlat létrehozása
router.post('/', (req, res) => {
    try {
        const { nev, izomcsoport, leiras } = req.body;

        if (!nev || !izomcsoport || !leiras) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező!'
            });
        }

        const result = db.prepare(`
            INSERT INTO exercises (nev, izomcsoport, leiras)
            VALUES (?, ?, ?)
        `).run(nev, izomcsoport, leiras);

        res.status(201).json({
            message: 'Gyakorlat sikeresen létrehozva!',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlat létrehozásakor!'
        });
    }
});

// PUT – Gyakorlat módosítása
router.put('/:id', (req, res) => {
    try {
        const { nev, izomcsoport, leiras } = req.body;

        if (!nev || !izomcsoport || !leiras) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező!'
            });
        }

        const result = db.prepare(`
            UPDATE exercises
            SET nev = ?, izomcsoport = ?, leiras = ?
            WHERE id = ?
        `).run(nev, izomcsoport, leiras, req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json({
            message: 'Gyakorlat sikeresen módosítva!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlat módosításakor!'
        });
    }
});

// DELETE – Gyakorlat törlése
router.delete('/:id', (req, res) => {
    try {
        const result = db.prepare(
            'DELETE FROM exercises WHERE id = ?'
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json({
            message: 'Gyakorlat sikeresen törölve!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlat törlésekor!'
        });
    }
});

module.exports = router;
