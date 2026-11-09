
const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    try {
        const berletek = db.prepare(`
            SELECT
                user_berletek.*,
                users.nev AS tag_nev,
                berlet.nev AS berlet_nev,
                berlet.ar
            FROM user_berletek
            JOIN users ON user_berletek.user_id = users.id
            JOIN berlet ON user_berletek.berlet_id = berlet.id
        `).all();

        res.json(berletek);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Lekérési hiba!' });
    }
});

router.post('/', (req, res) => {
    try {
        const { user_id, berlet_id, kezdet } = req.body;

        if (!user_id || !berlet_id || !kezdet) {
            return res.status(400).json({
                error: 'Minden mező kötelező!'
            });
        }

        const berlet = db.prepare(
            'SELECT * FROM berlet WHERE id = ?'
        ).get(berlet_id);

        if (!berlet) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlettípus!'
            });
        }

        const datum = new Date(`${kezdet}T00:00:00Z`);

        if (
            Number.isNaN(datum.getTime()) ||
            datum.toISOString().slice(0, 10) !== kezdet
        ) {
            return res.status(400).json({
                error: 'Érvénytelen kezdési dátum!'
            });
        }

        const lejaratDatum = new Date(datum);
        lejaratDatum.setUTCDate(
            lejaratDatum.getUTCDate() + berlet.idotartam
        );

        const lejarat = lejaratDatum.toISOString().slice(0, 10);

        const result = db.prepare(`
            INSERT INTO user_berletek
            (user_id, berlet_id, kezdet, lejarat)
            VALUES (?, ?, ?, ?)
        `).run(user_id, berlet_id, kezdet, lejarat);

        res.status(201).json({
            message: 'Bérlet sikeresen hozzárendelve!',
            id: result.lastInsertRowid,
            lejarat
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(400).json({
                error: 'Nem létező tag vagy bérlet!'
            });
        }

        res.status(500).json({
            error: 'Hiba történt a hozzárendeléskor!'
        });
    }
});

module.exports = router;
