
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

function ervenyesEdzo(nev, email, telefonszam, specializacio) {
    const emailMinta = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return (
        typeof nev === 'string' &&
        nev.trim().length > 0 &&
        nev.trim().length <= 100 &&
        typeof email === 'string' &&
        emailMinta.test(email.trim()) &&
        typeof telefonszam === 'string' &&
        telefonszam.trim().length > 0 &&
        telefonszam.trim().length <= 30 &&
        typeof specializacio === 'string' &&
        specializacio.trim().length > 0 &&
        specializacio.trim().length <= 200
    );
}

// ÖSSZES EDZŐ LEKÉRDEZÉSE
router.get('/', (req, res) => {
    try {
        const edzok = db.prepare(`
            SELECT *
            FROM trainers
            ORDER BY nev
        `).all();

        res.json(edzok);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Nem sikerült lekérdezni az edzőket.'
        });
    }
});

// ÚJ EDZŐ LÉTREHOZÁSA - CSAK ADMIN
router.post('/', requireAdmin, (req, res) => {
    try {
        const { nev, email, telefonszam, specializacio } = req.body;

        if (!ervenyesEdzo(nev, email, telefonszam, specializacio)) {
            return res.status(400).json({
                error: 'Adj meg érvényes nevet, email-címet, telefonszámot és specializációt!'
            });
        }

        const result = db.prepare(`
            INSERT INTO trainers
                (nev, email, telefonszam, specializacio)
            VALUES (?, ?, ?, ?)
        `).run(
            nev.trim(),
            email.trim().toLowerCase(),
            telefonszam.trim(),
            specializacio.trim()
        );

        res.status(201).json({
            message: 'Edző sikeresen létrehozva!',
            id: result.lastInsertRowid
        });
    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Ezzel az email-címmel már létezik edző!'
            });
        }

        res.status(500).json({
            error: 'Nem sikerült létrehozni az edzőt.'
        });
    }
});

// EDZŐ ADATAINAK MÓDOSÍTÁSA - CSAK ADMIN
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;
        const { nev, email, telefonszam, specializacio } = req.body;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen edzőazonosító!'
            });
        }

        if (!ervenyesEdzo(nev, email, telefonszam, specializacio)) {
            return res.status(400).json({
                error: 'Adj meg érvényes nevet, email-címet, telefonszámot és specializációt!'
            });
        }

        const result = db.prepare(`
            UPDATE trainers
            SET nev = ?, email = ?, telefonszam = ?, specializacio = ?
            WHERE id = ?
        `).run(
            nev.trim(),
            email.trim().toLowerCase(),
            telefonszam.trim(),
            specializacio.trim(),
            Number(id)
        );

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

        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Ezzel az email-címmel már létezik edző!'
            });
        }

        res.status(500).json({
            error: 'Nem sikerült módosítani az edző adatait.'
        });
    }
});

// EDZŐ TÖRLÉSE - CSAK ADMIN
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen edzőazonosító!'
            });
        }

        const result = db.prepare(`
            DELETE FROM trainers
            WHERE id = ?
        `).run(Number(id));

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

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({
                error: 'Az edző nem törölhető, mert kapcsolódó foglalásai vannak!'
            });
        }

        res.status(500).json({
            error: 'Hiba történt az edző törlésekor!'
        });
    }
});

module.exports = router;
