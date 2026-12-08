
const express = require('express');
const router = express.Router();

const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// SEGÉDFÜGGVÉNYEK
function ervenyesId(id) {
    return /^\d+$/.test(String(id)) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) > 0;
}

function ervenyesSzoveg(ertek, maxHossz = 2000) {
    return typeof ertek === 'string' &&
        ertek.trim().length > 0 &&
        ertek.trim().length <= maxHossz;
}

// GET – ÖSSZES GYAKORLAT LEKÉRÉSE
router.get('/', (req, res) => {
    try {
        const exercises = db.prepare(`
            SELECT id, nev, izomcsoport, leiras
            FROM exercises
            ORDER BY id
        `).all();

        res.json(exercises);
    } catch (error) {
        console.error('Gyakorlatok lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba a gyakorlatok lekérésekor!'
        });
    }
});

// GET – EGY GYAKORLAT LEKÉRÉSE ID ALAPJÁN
router.get('/:id', (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen gyakorlatazonosító!'
            });
        }

        const exercise = db.prepare(`
            SELECT id, nev, izomcsoport, leiras
            FROM exercises
            WHERE id = ?
        `).get(Number(id));

        if (!exercise) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json(exercise);
    } catch (error) {
        console.error('Gyakorlat lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba a gyakorlat lekérésekor!'
        });
    }
});

// POST – ÚJ GYAKORLAT LÉTREHOZÁSA (CSAK ADMIN)
router.post('/', requireAdmin, (req, res) => {
    try {
        const { nev, izomcsoport, leiras } = req.body;

        if (
            !ervenyesSzoveg(nev, 100) ||
            !ervenyesSzoveg(izomcsoport, 100) ||
            !ervenyesSzoveg(leiras)
        ) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező, és a mezők hossza nem lehet túl nagy!'
            });
        }

        const result = db.prepare(`
            INSERT INTO exercises (nev, izomcsoport, leiras)
            VALUES (?, ?, ?)
        `).run(
            nev.trim(),
            izomcsoport.trim(),
            leiras.trim()
        );

        res.status(201).json({
            message: 'Gyakorlat sikeresen létrehozva!',
            id: result.lastInsertRowid
        });
    } catch (error) {
        console.error('Gyakorlat létrehozási hiba:', error);

        res.status(500).json({
            error: 'Hiba a gyakorlat létrehozásakor!'
        });
    }
});

// PUT – GYAKORLAT MÓDOSÍTÁSA (CSAK ADMIN)
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen gyakorlatazonosító!'
            });
        }

        const { nev, izomcsoport, leiras } = req.body;

        if (
            !ervenyesSzoveg(nev, 100) ||
            !ervenyesSzoveg(izomcsoport, 100) ||
            !ervenyesSzoveg(leiras)
        ) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező, és a mezők hossza nem lehet túl nagy!'
            });
        }

        const result = db.prepare(`
            UPDATE exercises
            SET nev = ?, izomcsoport = ?, leiras = ?
            WHERE id = ?
        `).run(
            nev.trim(),
            izomcsoport.trim(),
            leiras.trim(),
            Number(id)
        );

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json({
            message: 'Gyakorlat sikeresen módosítva!'
        });
    } catch (error) {
        console.error('Gyakorlat módosítási hiba:', error);

        res.status(500).json({
            error: 'Hiba a gyakorlat módosításakor!'
        });
    }
});

// DELETE – GYAKORLAT TÖRLÉSE (CSAK ADMIN)
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen gyakorlatazonosító!'
            });
        }

        const result = db.prepare(`
            DELETE FROM exercises
            WHERE id = ?
        `).run(Number(id));

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen gyakorlat!'
            });
        }

        res.json({
            message: 'Gyakorlat sikeresen törölve!'
        });
    } catch (error) {
        console.error('Gyakorlat törlési hiba:', error);

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({
                error: 'A gyakorlat nem törölhető, mert edzéstervekben szerepel!'
            });
        }

        res.status(500).json({
            error: 'Hiba a gyakorlat törlésekor!'
        });
    }
});

module.exports = router;
