const express = require('express');
const db = require('../database/database');

const router = express.Router();

// ÖSSZES FELHASZNÁLÓ LEKÉRÉSE
router.get('/', (req, res) => {
    try {
        const users = db.prepare(
            'SELECT id, nev, email FROM users'
        ).all();

        res.json(users);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Hiba történt a felhasználók lekérésekor'
        });
    }
});

// ÚJ FELHASZNÁLÓ LÉTREHOZÁSA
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

        if (!nev || !email || !jelszo) {
            return res.status(400).json({
                error: 'Név, email és jelszó megadása kötelező'
            });
        }

        const stmt = db.prepare(`
            INSERT INTO users (
                nev,
                email,
                jelszo,
                kor,
                fogyatekossag,
                kepessegi_szint
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            nev,
            email,
            jelszo,
            kor || 18,
            fogyatekossag ? 1 : 0,
            kepessegi_szint || 'Kezdő'
        );

        res.status(201).json({
            message: 'Felhasználó sikeresen létrehozva',
            id: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Ez az email cím már regisztrálva van'
            });
        }

        res.status(500).json({
            error: 'Hiba történt a felhasználó létrehozásakor'
        });
    }
});

module.exports = router;