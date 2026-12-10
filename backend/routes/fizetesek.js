
const express = require('express');
const router = express.Router();
const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// ÖSSZES FIZETÉS LEKÉRDEZÉSE - CSAK ADMIN
router.get('/', requireAdmin, (req, res) => {
    try {
        const fizetesek = db.prepare(`
            SELECT
                payments.id,
                payments.user_id,
                users.nev AS tag_nev,
                payments.user_berlet_id,
                user_berletek.berlet_nev AS berlet_nev,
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
        res.status(500).json({
            error: 'Hiba a fizetések lekérésekor!'
        });
    }
});

// EGY FIZETÉS LEKÉRÉSE - ADMIN VAGY SAJÁT FIZETÉS
router.get('/:id', (req, res) => {
    try {
        const fizetes = db.prepare(`
            SELECT
                payments.id,
                payments.user_id,
                users.nev AS tag_nev,
                payments.user_berlet_id,
                user_berletek.berlet_nev AS berlet_nev,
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

        if (
            req.user.szerepkor !== 'admin' &&
            Number(fizetes.user_id) !== Number(req.user.id)
        ) {
            return res.status(403).json({
                error: 'Nincs jogosultságod másik tag fizetésének megtekintéséhez!'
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

// ÚJ FIZETÉS RÖGZÍTÉSE - CSAK ADMIN
router.post('/', requireAdmin, (req, res) => {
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
            typeof fizetes_datuma !== 'string' ||
            !fizetes_datuma.trim() ||
            typeof fizetesi_mod !== 'string' ||
            !fizetesi_mod.trim() ||
            !engedelyezettStatuszok.includes(statusz)
        ) {
            return res.status(400).json({
                error: 'Hiányzó vagy érvénytelen fizetési adatok!'
            });
        }

        // Ellenőrizzük, hogy a bérlet valóban ehhez a taghoz tartozik-e
        const userBerlet = db.prepare(`
            SELECT id
            FROM user_berletek
            WHERE id = ? AND user_id = ?
        `).get(user_berlet_id, user_id);

        if (!userBerlet) {
            return res.status(400).json({
                error: 'A megadott bérlet nem ehhez a taghoz tartozik!'
            });
        }

        // Fizetés rögzítése
        const result = db.prepare(`
            INSERT INTO payments (
                user_id,
                user_berlet_id,
                osszeg,
                fizetes_datuma,
                fizetesi_mod,
                statusz
            )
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

        res.status(500).json({
            error: 'Hiba a fizetés rögzítésekor!'
        });
    }
});

// FIZETÉS MÓDOSÍTÁSA - CSAK ADMIN
router.put('/:id', requireAdmin, (req, res) => {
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
            typeof fizetes_datuma !== 'string' ||
            !fizetes_datuma.trim() ||
            typeof fizetesi_mod !== 'string' ||
            !fizetesi_mod.trim() ||
            !engedelyezettStatuszok.includes(statusz)
        ) {
            return res.status(400).json({
                error: 'Érvénytelen vagy hiányzó adatok!'
            });
        }

        // Ellenőrizzük, hogy létezik-e a fizetés
        const letezoFizetes = db.prepare(`
            SELECT id
            FROM payments
            WHERE id = ?
        `).get(req.params.id);

        if (!letezoFizetes) {
            return res.status(404).json({
                error: 'Nem található ilyen fizetés!'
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
            return res.status(404).json({
                error: 'Nem sikerült módosítani a fizetést!'
            });
        }

        res.json({
            message: 'Fizetés sikeresen módosítva!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a fizetés módosításakor!'
        });
    }
});

// FIZETÉS TÖRLÉSE - CSAK ADMIN
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const result = db.prepare(`
            DELETE FROM payments
            WHERE id = ?
        `).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen fizetés!'
            });
        }

        res.json({
            message: 'Fizetés sikeresen törölve!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a fizetés törlésekor!'
        });
    }
});

module.exports = router;
