const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    try {
        const tagok = db.prepare(`
            SELECT id, nev, email, kor, fogyatekossag, kepessegi_szint
            FROM users
        `).all();

        res.json(tagok);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a tagok lekérésekor!'
        });
    }
});

router.get('/:id', (req, res) => {
    const tag = db.prepare(`
        SELECT id, nev, email, kor, fogyatekossag, kepessegi_szint
        FROM users
        WHERE id = ?
    `).get(req.params.id);

    if (!tag) {
        return res.status(404).json({
            error: 'Nem található ilyen tag!'
        });
    }

    res.json(tag);
});

router.post('/', (req, res) => {
    try {
        const {
            nev,
            email,
            jelszo,
            kor,
            fogyatekossag,
            kepessegi_szint
        } = req.body;

        if (!nev || !email || !jelszo || !kor || !kepessegi_szint) {
            return res.status(400).json({
                error: 'Minden kötelező mezőt ki kell tölteni!'
            });
        }

        if (
            !Number.isInteger(kor) ||
            kor < 1 ||
            ![0, 1, false, true].includes(fogyatekossag)
        ) {
            return res.status(400).json({
                error: 'Érvénytelen életkor vagy fogyatékosság érték!'
            });
        }

        const result = db.prepare(`
            INSERT INTO users
            (nev, email, jelszo, kor, fogyatekossag, kepessegi_szint)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            nev,
            email,
            jelszo,
            kor,
            fogyatekossag ? 1 : 0,
            kepessegi_szint
        );

        res.status(201).json({
            message: 'Tag sikeresen regisztrálva!',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Ez az email cím már foglalt!'
            });
        }

        res.status(500).json({
            error: 'Hiba a regisztráció során!'
        });
    }
});

router.put('/:id', (req, res) => {
    const {
        nev,
        email,
        kor,
        fogyatekossag,
        kepessegi_szint
    } = req.body;

    if (
        !nev ||
        !email ||
        !Number.isInteger(kor) ||
        kor < 1 ||
        !kepessegi_szint ||
        ![0, 1, false, true].includes(fogyatekossag)
    ) {
        return res.status(400).json({
            error: 'Érvénytelen vagy hiányzó adatok!'
        });
    }

    try {
        const result = db.prepare(`
            UPDATE users
            SET nev = ?, email = ?, kor = ?,
                fogyatekossag = ?, kepessegi_szint = ?
            WHERE id = ?
        `).run(
            nev,
            email,
            kor,
            fogyatekossag ? 1 : 0,
            kepessegi_szint,
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        res.json({
            message: 'Tag sikeresen módosítva!'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Ez az email cím már foglalt!'
            });
        }

        res.status(500).json({
            error: 'Hiba a módosítás során!'
        });
    }
});

router.delete('/:id', (req, res) => {
    try {
        const result = db.prepare(
            'DELETE FROM users WHERE id = ?'
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        res.json({
            message: 'Tag sikeresen törölve!'
        });

    } catch (error) {
        console.error(error);
        res.status(409).json({
            error: 'A tag nem törölhető, mert kapcsolódó rekordjai vannak!'
        });
    }
});

module.exports = router;