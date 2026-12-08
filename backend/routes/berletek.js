
const express = require('express');
const router = express.Router();
const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// SEGÉDFÜGGVÉNY
function ervenyesId(id) {
    return /^\d+$/.test(String(id)) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) > 0;
}

// ÖSSZES BÉRLET LEKÉRDEZÉSE
router.get('/', (req, res) => {
    try {
        const berletek = db.prepare(`
            SELECT *
            FROM berlet
            ORDER BY id
        `).all();

        res.json(berletek);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba a bérletek lekérésekor!'
        });
    }
});

// EGY BÉRLET LEKÉRDEZÉSE ID ALAPJÁN
router.get('/:id', (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen bérletazonosító!'
            });
        }

        const berlet = db.prepare(`
            SELECT *
            FROM berlet
            WHERE id = ?
        `).get(Number(id));

        if (!berlet) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        res.json(berlet);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba a bérlet lekérésekor!'
        });
    }
});

// ÚJ BÉRLET LÉTREHOZÁSA - CSAK ADMIN
router.post('/', requireAdmin, (req, res) => {
    try {
        const { nev, ar, idotartam } = req.body;

        if (
            typeof nev !== 'string' ||
            nev.trim().length === 0 ||
            nev.trim().length > 100 ||
            !Number.isSafeInteger(ar) ||
            !Number.isSafeInteger(idotartam) ||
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
        `).run(nev.trim(), ar, idotartam);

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

// BÉRLET MÓDOSÍTÁSA - CSAK ADMIN
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;
        const { nev, ar, idotartam } = req.body;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen bérletazonosító!'
            });
        }

        if (
            typeof nev !== 'string' ||
            nev.trim().length === 0 ||
            nev.trim().length > 100 ||
            !Number.isSafeInteger(ar) ||
            !Number.isSafeInteger(idotartam) ||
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
        `).run(nev.trim(), ar, idotartam, Number(id));

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        res.json({
            message: 'Bérlet sikeresen módosítva!'
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba a bérlet módosításakor!'
        });
    }
});

// BÉRLET TÖRLÉSE - CSAK ADMIN
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen bérletazonosító!'
            });
        }

        const result = db.prepare(`
            DELETE FROM berlet
            WHERE id = ?
        `).run(Number(id));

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

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({
                error: 'A bérlet nem törölhető, mert már taghoz van rendelve!'
            });
        }

        res.status(500).json({
            error: 'Hiba történt a bérlet törlésekor!'
        });
    }
});

module.exports = router;
