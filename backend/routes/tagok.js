
const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// SEGÉDFÜGGVÉNYEK
function ervenyesId(id) {
    return /^\d+$/.test(String(id)) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) > 0;
}

function ervenyesEmail(email) {
    return typeof email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function ervenyesSzoveg(szoveg) {
    return typeof szoveg === 'string' &&
        szoveg.trim().length > 0;
}

function ervenyesFogyatekossag(ertek) {
    return [0, 1, false, true].includes(ertek);
}

function hibaKezeles(error, res, altalanosUzenet) {
    console.error(error);

    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({
            error: 'Ez az email cím már foglalt!'
        });
    }

    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
        return res.status(409).json({
            error: 'A művelet nem hajtható végre kapcsolódó rekordok miatt!'
        });
    }

    return res.status(500).json({
        error: altalanosUzenet
    });
}

// ÖSSZES TAG LEKÉRDEZÉSE - CSAK ADMIN
router.get('/', requireAdmin, (req, res) => {
    try {
        const tagok = db.prepare(`
            SELECT
                users.id,
                users.nev,
                users.email,
                users.kor,
                users.fogyatekossag,
                users.kepessegi_szint,
                berlet.nev AS berlet_nev,
                user_berletek.kezdet AS berlet_kezdete,
                user_berletek.lejarat AS berlet_lejarata,
                user_berletek.statusz AS berlet_statusz
            FROM users
            LEFT JOIN user_berletek
                ON users.id = user_berletek.user_id
            LEFT JOIN berlet
                ON user_berletek.berlet_id = berlet.id
            ORDER BY users.id
        `).all();

        res.json(tagok);
    } catch (error) {
        hibaKezeles(
            error,
            res,
            'Hiba a tagok lekérésekor!'
        );
    }
});

// EGY TAG LEKÉRDEZÉSE
// ADMIN: BÁRMELYIK TAG
// FELHASZNÁLÓ: CSAK SAJÁT MAGA
router.get('/:id', (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen tagazonosító!'
            });
        }

        if (
            req.user.szerepkor !== 'admin' &&
            Number(req.user.id) !== Number(id)
        ) {
            return res.status(403).json({
                error: 'Csak a saját adataidat kérdezheted le!'
            });
        }

        const tag = db.prepare(`
            SELECT
                users.id,
                users.nev,
                users.email,
                users.kor,
                users.fogyatekossag,
                users.kepessegi_szint,
                berlet.nev AS berlet_nev,
                user_berletek.kezdet AS berlet_kezdete,
                user_berletek.lejarat AS berlet_lejarata,
                user_berletek.statusz AS berlet_statusz
            FROM users
            LEFT JOIN user_berletek
                ON users.id = user_berletek.user_id
            LEFT JOIN berlet
                ON user_berletek.berlet_id = berlet.id
            WHERE users.id = ?
        `).all(Number(id));

        if (tag.length === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        res.json(tag);
    } catch (error) {
        hibaKezeles(
            error,
            res,
            'Hiba a tag lekérésekor!'
        );
    }
});

// ÚJ TAG LÉTREHOZÁSA - CSAK ADMIN
router.post('/', requireAdmin, async (req, res) => {
    try {
        const {
            nev,
            email,
            jelszo,
            kor,
            fogyatekossag,
            kepessegi_szint
        } = req.body;

        if (
            !ervenyesSzoveg(nev) ||
            !ervenyesEmail(email) ||
            typeof jelszo !== 'string' ||
            jelszo.length < 6 ||
            !Number.isInteger(kor) ||
            kor < 1 ||
            kor > 120 ||
            !ervenyesFogyatekossag(fogyatekossag) ||
            !ervenyesSzoveg(kepessegi_szint)
        ) {
            return res.status(400).json({
                error: 'Érvénytelen vagy hiányzó adatok! A jelszó legalább 6 karakter legyen.'
            });
        }

        const titkositottJelszo = await bcrypt.hash(jelszo, 10);

        const result = db.prepare(`
            INSERT INTO users
                (nev, email, jelszo, kor, fogyatekossag, kepessegi_szint, szerepkor)
            VALUES (?, ?, ?, ?, ?, ?, 'felhasznalo')
        `).run(
            nev.trim(),
            email.trim().toLowerCase(),
            titkositottJelszo,
            kor,
            fogyatekossag ? 1 : 0,
            kepessegi_szint.trim()
        );

        res.status(201).json({
            message: 'Tag sikeresen létrehozva!',
            id: result.lastInsertRowid
        });
    } catch (error) {
        hibaKezeles(
            error,
            res,
            'Hiba a tag létrehozásakor!'
        );
    }
});

// TAG ADATAINAK MÓDOSÍTÁSA - CSAK ADMIN
router.put('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen tagazonosító!'
            });
        }

        const {
            nev,
            email,
            kor,
            fogyatekossag,
            kepessegi_szint
        } = req.body;

        if (
            !ervenyesSzoveg(nev) ||
            !ervenyesEmail(email) ||
            !Number.isInteger(kor) ||
            kor < 1 ||
            kor > 120 ||
            !ervenyesFogyatekossag(fogyatekossag) ||
            !ervenyesSzoveg(kepessegi_szint)
        ) {
            return res.status(400).json({
                error: 'Érvénytelen vagy hiányzó adatok!'
            });
        }

        const tag = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(Number(id));

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        db.prepare(`
            UPDATE users
            SET
                nev = ?,
                email = ?,
                kor = ?,
                fogyatekossag = ?,
                kepessegi_szint = ?
            WHERE id = ?
        `).run(
            nev.trim(),
            email.trim().toLowerCase(),
            kor,
            fogyatekossag ? 1 : 0,
            kepessegi_szint.trim(),
            Number(id)
        );

        res.json({
            message: 'Tag adatai sikeresen módosítva!'
        });
    } catch (error) {
        hibaKezeles(
            error,
            res,
            'Hiba a tag módosításakor!'
        );
    }
});

// TAG TÖRLÉSE - CSAK ADMIN
router.delete('/:id', requireAdmin, (req, res) => {
    try {
        const id = req.params.id;

        if (!ervenyesId(id)) {
            return res.status(400).json({
                error: 'Érvénytelen tagazonosító!'
            });
        }

        const result = db.prepare(`
            DELETE FROM users
            WHERE id = ?
        `).run(Number(id));

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        res.json({
            message: 'Tag sikeresen törölve!'
        });
    } catch (error) {
        hibaKezeles(
            error,
            res,
            'Hiba a tag törlésekor!'
        );
    }
});

module.exports = router;
