
const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    try {
        const fizetesek = db.prepare(`
            SELECT
                payments.id,
                payments.user_id,
                users.nev AS tag_nev,
                payments.user_berlet_id,
                berlet.nev AS berlet_nev,
                payments.osszeg,
                payments.fizetes_datuma,
                payments.fizetesi_mod,
                payments.statusz
            FROM payments
            JOIN users
                ON payments.user_id = users.id
            JOIN user_berletek
                ON payments.user_berlet_id = user_berletek.id
            JOIN berlet
                ON user_berletek.berlet_id = berlet.id
            ORDER BY payments.id DESC
        `).all();

        res.json(fizetesek);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Hiba a fizetések lekérésekor!' });
    }
});

// Egy fizetés lekérése azonosító alapján
router.get('/:id', (req, res) => {
    try {
        const fizetes = db.prepare(`
            SELECT
                payments.id,
                payments.user_id,
                users.nev AS tag_nev,
                payments.user_berlet_id,
                berlet.nev AS berlet_nev,
                payments.osszeg,
                payments.fizetes_datuma,
                payments.fizetesi_mod,
                payments.statusz
            FROM payments
            JOIN users
                ON payments.user_id = users.id
            JOIN user_berletek
                ON payments.user_berlet_id = user_berletek.id
            JOIN berlet
                ON user_berletek.berlet_id = berlet.id
            WHERE payments.id = ?
        `).get(req.params.id);

        if (!fizetes) {
            return res.status(404).json({
                error: 'Nem található ilyen fizetés!'
            });
        }

        res.json(fizetes);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a fizetés lekérésekor!'
        });
    }
});

router.post('/', (req, res) => {
    try {
        const {
            user_id,
            user_berlet_id,
            osszeg,
            fizetes_datuma,
            fizetesi_mod,
            statusz
        } = req.body;

        const engedelyezettStatuszok = [
            'sikeres',
            'folyamatban',
            'sikertelen'
        ];

        if (
            !Number.isInteger(user_id) ||
            !Number.isInteger(user_berlet_id) ||
            !Number.isInteger(osszeg) ||
            osszeg <= 0 ||
            !fizetes_datuma ||
            !fizetesi_mod ||
            !engedelyezettStatuszok.includes(statusz)
        ) {
            return res.status(400).json({
                error: 'Hiányzó vagy érvénytelen fizetési adatok!'
            });
        }

        const result = db.prepare(`
            INSERT INTO payments
            (user_id, user_berlet_id, osszeg, fizetes_datuma, fizetesi_mod, statusz)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            user_id,
            user_berlet_id,
            osszeg,
            fizetes_datuma,
            fizetesi_mod,
            statusz
        );

        res.status(201).json({
            message: 'Fizetés sikeresen rögzítve!',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(400).json({
                error: 'A megadott tag vagy bérlet nem létezik, vagy nem hozzá tartozik!'
            });
        }

        res.status(500).json({ error: 'Hiba a fizetés rögzítésekor!' });
    }
});

router.put('/:id', (req, res) => {
    try {
        const {
            osszeg,
            fizetes_datuma,
            fizetesi_mod,
            statusz
        } = req.body;

        const engedelyezettStatuszok = [
            'sikeres',
            'folyamatban',
            'sikertelen'
        ];

        if (
            !Number.isInteger(osszeg) ||
            osszeg <= 0 ||
            !fizetes_datuma ||
            !fizetesi_mod ||
            !engedelyezettStatuszok.includes(statusz)
        ) {
            return res.status(400).json({
                error: 'Érvénytelen vagy hiányzó adatok!'
            });
        }

        const result = db.prepare(`
            UPDATE payments
            SET osszeg = ?,
                fizetes_datuma = ?,
                fizetesi_mod = ?,
                statusz = ?
            WHERE id = ?
        `).run(
            osszeg,
            fizetes_datuma,
            fizetesi_mod,
            statusz,
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Nem található ilyen fizetés!' });
        }

        res.json({ message: 'Fizetés sikeresen módosítva!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Hiba a fizetés módosításakor!' });
    }
});

router.delete('/:id', (req, res) => {
    try {
        const result = db.prepare(
            'DELETE FROM payments WHERE id = ?'
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Nem található ilyen fizetés!' });
        }

        res.json({ message: 'Fizetés sikeresen törölve!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Hiba a fizetés törlésekor!' });
    }
});

module.exports = router;
