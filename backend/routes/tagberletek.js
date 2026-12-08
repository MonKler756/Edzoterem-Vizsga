
const express = require('express');
const router = express.Router();

const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// DÁTUM ELLENŐRZÉSE (YYYY-MM-DD)
function ervenyesDatum(datum) {
    if (typeof datum !== 'string') {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
        return false;
    }

    const date = new Date(`${datum}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === datum;
}

// POZITÍV EGÉSZ SZÁM ELLENŐRZÉSE
function pozitivEgesz(szam) {
    return Number.isSafeInteger(Number(szam)) &&
        Number(szam) > 0;
}

// TAGOK BÉRLETEINEK LEKÉRDEZÉSE
// ADMIN: ÖSSZES BÉRLET
// FELHASZNÁLÓ: CSAK A SAJÁT BÉRLETEI
router.get('/', (req, res) => {
    try {
        let tagberletek;

        const lekerdezes = `
            SELECT
                user_berletek.id,
                user_berletek.user_id,
                user_berletek.berlet_id,
                user_berletek.kezdet,
                user_berletek.lejarat,
                user_berletek.statusz,
                users.nev AS tag_nev,
                berlet.nev AS berlet_nev,
                berlet.ar AS ar
            FROM user_berletek
            JOIN users
                ON user_berletek.user_id = users.id
            JOIN berlet
                ON user_berletek.berlet_id = berlet.id
        `;

        if (req.user.szerepkor === 'admin') {
            tagberletek = db.prepare(`
                ${lekerdezes}
                ORDER BY user_berletek.id
            `).all();
        } else {
            tagberletek = db.prepare(`
                ${lekerdezes}
                WHERE user_berletek.user_id = ?
                ORDER BY user_berletek.id
            `).all(req.user.id);
        }

        res.json(tagberletek);
    } catch (error) {
        console.error('Bérletek lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba a bérletek lekérdezésekor!'
        });
    }
});

// ÚJ BÉRLET HOZZÁRENDELÉSE TAGHOZ - CSAK ADMIN
router.post('/', requireAdmin, (req, res) => {
    try {
        const { user_id, berlet_id, kezdet } = req.body;

        if (
            !pozitivEgesz(user_id) ||
            !pozitivEgesz(berlet_id) ||
            !ervenyesDatum(kezdet)
        ) {
            return res.status(400).json({
                error: 'Érvényes tagazonosító, bérletazonosító és kezdési dátum megadása kötelező!'
            });
        }

        const userId = Number(user_id);
        const berletId = Number(berlet_id);

        // TAG ELLENŐRZÉSE
        const tag = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(userId);

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        // BÉRLET ELLENŐRZÉSE
        const berlet = db.prepare(`
            SELECT id, idotartam
            FROM berlet
            WHERE id = ?
        `).get(berletId);

        if (!berlet) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        // BÉRLET IDŐTARTAM ELLENŐRZÉSE
        const idotartam = Number(berlet.idotartam);

        if (!Number.isSafeInteger(idotartam) || idotartam <= 0) {
            return res.status(400).json({
                error: 'A bérlet időtartama érvénytelen!'
            });
        }

        // LEJÁRATI DÁTUM KISZÁMÍTÁSA
        // Az időtartamot napokban számoljuk, a korábbi működésnek megfelelően.
        const kezdetDatum = new Date(`${kezdet}T00:00:00.000Z`);

        kezdetDatum.setUTCDate(
            kezdetDatum.getUTCDate() + idotartam
        );

        const lejarat = kezdetDatum.toISOString().slice(0, 10);

        // BÉRLET HOZZÁRENDELÉSE
        const result = db.prepare(`
            INSERT INTO user_berletek
                (user_id, berlet_id, kezdet, lejarat, statusz)
            VALUES
                (?, ?, ?, ?, 'aktiv')
        `).run(
            userId,
            berletId,
            kezdet,
            lejarat
        );

        res.status(201).json({
            message: 'Bérlet sikeresen hozzárendelve a taghoz!',
            id: result.lastInsertRowid,
            user_id: userId,
            berlet_id: berletId,
            kezdet,
            lejarat,
            statusz: 'aktiv'
        });
    } catch (error) {
        console.error('Bérlet hozzárendelési hiba:', error);

        if (
            error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
            error.code === 'SQLITE_CONSTRAINT_UNIQUE'
        ) {
            return res.status(409).json({
                error: 'A bérlet nem rendelhető hozzá a taghoz az adatbázisban fennálló kapcsolat miatt!'
            });
        }

        res.status(500).json({
            error: 'Hiba a bérlet hozzárendelésekor!'
        });
    }
});

// EGY TAG ÖSSZES BÉRLETKAPCSOLATÁNAK TÖRLÉSE - CSAK ADMIN
router.delete('/tag/:user_id', requireAdmin, (req, res) => {
    try {
        const userId = req.params.user_id;

        if (!pozitivEgesz(userId)) {
            return res.status(400).json({
                error: 'Érvénytelen tagazonosító!'
            });
        }

        const tag = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(Number(userId));

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        const result = db.prepare(`
            DELETE FROM user_berletek
            WHERE user_id = ?
        `).run(Number(userId));

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'A tagnak nincs törölhető bérletkapcsolata!'
            });
        }

        res.json({
            message: 'A tag bérletkapcsolatai sikeresen törölve!',
            torolt_rekordok: result.changes
        });
    } catch (error) {
        console.error('Bérletkapcsolat törlési hiba:', error);

        res.status(500).json({
            error: 'Hiba a bérletkapcsolatok törlésekor!'
        });
    }
});

module.exports = router;
