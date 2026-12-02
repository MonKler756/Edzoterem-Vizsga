
const express = require('express');
const router = express.Router();
const db = require('../database/database');

// Összes edző lekérdezése
router.get('/', (req, res) => {
    try {
        const edzok = db.prepare('SELECT * FROM trainers').all();
        res.json(edzok);
    } catch (error) {
        res.status(500).json({
            error: 'Nem sikerült lekérdezni az edzőket.'
        });
    }
});

// Új edző létrehozása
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
        res.status(
            error.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 409 : 500
        ).json({
            error: 'Nem sikerült létrehozni az edzőt.'
        });
    }
});


// Edző adatainak módosítása
router.put('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const { nev, email, telefonszam, specializacio } = req.body;

        if (!nev || !email || !telefonszam || !specializacio) {
            return res.status(400).json({
                error: 'Minden mező kötelező!'
            });
        }

        const result = db.prepare(`
            UPDATE trainers
            SET nev = ?, email = ?, telefonszam = ?, specializacio = ?
            WHERE id = ?
        `).run(nev, email, telefonszam, specializacio, id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen edző!'
            });
        }

        res.json({
            message: 'Edző adatai sikeresen módosítva!'
        });

    } catch (error) {
        console.error(error);

        res.status(
            error.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 409 : 500
        ).json({
            error: 'Nem sikerült módosítani az edző adatait.'
        });
    }
});

// Edző törlése
router.delete('/:id', (req, res) => {
    try {
        const { id } = req.params;

        const result = db.prepare(
            'DELETE FROM trainers WHERE id = ?'
        ).run(id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen edző!'
            });
        }

        res.json({
            message: 'Edző sikeresen törölve!'
        });

    } catch (error) {
        console.error(error);
        res.status(409).json({
            error: 'Az edző nem törölhető, mert kapcsolódó foglalásai vannak!'
        });
    }
});

module.exports = router;
