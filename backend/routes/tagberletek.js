
const express = require('express');
const router = express.Router();
const db = require('../database/database');

// TAGOK BÉRLETEINEK LEKÉRDEZÉSE
router.get('/', (req, res) => {
    try {
        const tagberletek = db.prepare(`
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
            ORDER BY user_berletek.id
        `).all();

        res.json(tagberletek);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a tagok bérleteinek lekérdezésekor!'
        });
    }
});


// ÚJ BÉRLET HOZZÁRENDELÉSE TAGHOZ
router.post('/', (req, res) => {
    try {
        const { user_id, berlet_id, kezdet } = req.body;

        if (!user_id || !berlet_id || !kezdet) {
            return res.status(400).json({
                error: 'Minden mező kitöltése kötelező!'
            });
        }

        // Ellenőrizzük, hogy létezik-e a tag és a bérlet
        const tag = db.prepare(
            'SELECT id FROM users WHERE id = ?'
        ).get(user_id);

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        const berlet = db.prepare(
            'SELECT * FROM berlet WHERE id = ?'
        ).get(berlet_id);

        if (!berlet) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        // Lejárati dátum kiszámítása
        const kezdetDatum = new Date(kezdet + 'T00:00:00');

        if (isNaN(kezdetDatum.getTime())) {
            return res.status(400).json({
                error: 'Érvénytelen kezdési dátum!'
            });
        }

        kezdetDatum.setDate(
            kezdetDatum.getDate() + berlet.idotartam
        );

        const lejarat = kezdetDatum.toISOString().split('T')[0];

        const result = db.prepare(`
            INSERT INTO user_berletek
            (user_id, berlet_id, kezdet, lejarat, statusz)
            VALUES (?, ?, ?, ?, 'aktiv')
        `).run(
            user_id,
            berlet_id,
            kezdet,
            lejarat
        );

        res.status(201).json({
            message: 'Bérlet sikeresen hozzárendelve a taghoz!',
            id: result.lastInsertRowid,
            user_id,
            berlet_id,
            kezdet,
            lejarat,
            statusz: 'aktiv'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: error.message
        });
    }
});


// EGY TAG ÖSSZES BÉRLETKAPCSOLATÁNAK TÖRLÉSE
router.delete('/tag/:user_id', (req, res) => {
    try {
        const { user_id } = req.params;

        const result = db.prepare(`
            DELETE FROM user_berletek
            WHERE user_id = ?
        `).run(user_id);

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
            error: error.message
        });
    }
});

module.exports = router;
