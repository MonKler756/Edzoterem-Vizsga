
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

function ervenyesDatum(datum) {
    if (
        typeof datum !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(datum)
    ) {
        return false;
    }

    const date = new Date(`${datum}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === datum;
}

function ervenyesIdopont(idopont) {
    return typeof idopont === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(idopont);
}

// ÖSSZES FOGLALÁS LEKÉRDEZÉSE - CSAK ADMIN
router.get('/', requireAdmin, (req, res) => {
    try {
        const orak = db.prepare(`
            SELECT
                reservations.*,
                trainers.nev AS edzo_nev,
                users.nev AS tag_nev
            FROM reservations
            JOIN trainers
                ON reservations.trainer_id = trainers.id
            JOIN users
                ON reservations.user_id = users.id
            ORDER BY reservations.datum, reservations.idopont
        `).all();

        res.json(orak);
    } catch (error) {
        console.error('Foglalások lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba a foglalások lekérdezésekor!'
        });
    }
});

// ADOTT EDZŐ FOGLALÁSAI - CSAK ADMIN
router.get('/edzo/:id', requireAdmin, (req, res) => {
    try {
        const edzoId = req.params.id;

        if (!ervenyesId(edzoId)) {
            return res.status(400).json({
                error: 'Érvénytelen edzőazonosító!'
            });
        }

        const edzo = db.prepare(`
            SELECT id
            FROM trainers
            WHERE id = ?
        `).get(Number(edzoId));

        if (!edzo) {
            return res.status(404).json({
                error: 'Nem található ilyen edző!'
            });
        }

        const orak = db.prepare(`
            SELECT
                reservations.*,
                users.nev AS tag_nev
            FROM reservations
            JOIN users
                ON reservations.user_id = users.id
            WHERE reservations.trainer_id = ?
            ORDER BY reservations.datum, reservations.idopont
        `).all(Number(edzoId));

        res.json(orak);
    } catch (error) {
        console.error('Edző foglalásainak lekérdezési hibája:', error);

        res.status(500).json({
            error: 'Hiba az edző foglalásainak lekérdezésekor!'
        });
    }
});

// ÚJ FOGLALÁS - A BEJELENTKEZETT FELHASZNÁLÓ NEVÉBEN
router.post('/', (req, res) => {
    try {
        const { trainer_id, datum, idopont } = req.body;
        const userId = req.user.id;

        if (
            !ervenyesId(trainer_id) ||
            !ervenyesDatum(datum) ||
            !ervenyesIdopont(idopont)
        ) {
            return res.status(400).json({
                error: 'Érvényes edzőazonosító, dátum és időpont megadása kötelező!'
            });
        }

        const edzo = db.prepare(`
            SELECT id
            FROM trainers
            WHERE id = ?
        `).get(Number(trainer_id));

        if (!edzo) {
            return res.status(404).json({
                error: 'Nem található ilyen edző!'
            });
        }

        const felhasznalo = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(userId);

        if (!felhasznalo) {
            return res.status(404).json({
                error: 'A bejelentkezett felhasználó nem található!'
            });
        }

        const foglalt = db.prepare(`
            SELECT id
            FROM reservations
            WHERE trainer_id = ?
                AND datum = ?
                AND idopont = ?
                AND statusz = 'foglalt'
        `).get(Number(trainer_id), datum, idopont);

        if (foglalt) {
            return res.status(409).json({
                error: 'Ez az időpont már foglalt!'
            });
        }

        const result = db.prepare(`
            INSERT INTO reservations
                (user_id, trainer_id, datum, idopont)
            VALUES (?, ?, ?, ?)
        `).run(
            userId,
            Number(trainer_id),
            datum,
            idopont
        );

        res.status(201).json({
            message: 'Sikeres időpontfoglalás!',
            id: result.lastInsertRowid
        });
    } catch (error) {
        console.error('Foglalás létrehozási hiba:', error);

        if (
            error.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
            error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY'
        ) {
            return res.status(409).json({
                error: 'Az időpont nem foglalható, vagy a megadott adatok már nem érvényesek!'
            });
        }

        res.status(500).json({
            error: 'Nem sikerült a foglalás!'
        });
    }
});

// FOGLALÁS LEMONDÁSA - SAJÁT FOGLALÁS VAGY ADMIN
router.delete('/:id', (req, res) => {
    try {
        const foglalasId = req.params.id;

        if (!ervenyesId(foglalasId)) {
            return res.status(400).json({
                error: 'Érvénytelen foglalásazonosító!'
            });
        }

        let result;

        if (req.user.szerepkor === 'admin') {
            result = db.prepare(`
                UPDATE reservations
                SET statusz = 'lemondott'
                WHERE id = ?
                    AND statusz = 'foglalt'
            `).run(Number(foglalasId));
        } else {
            result = db.prepare(`
                UPDATE reservations
                SET statusz = 'lemondott'
                WHERE id = ?
                    AND user_id = ?
                    AND statusz = 'foglalt'
            `).run(Number(foglalasId), req.user.id);
        }

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nincs ilyen aktív foglalás, vagy nincs hozzá jogosultságod!'
            });
        }

        res.json({
            message: 'Foglalás sikeresen lemondva!'
        });
    } catch (error) {
        console.error('Foglalás lemondási hiba:', error);

        res.status(500).json({
            error: 'Nem sikerült lemondani a foglalást!'
        });
    }
});

module.exports = router;
