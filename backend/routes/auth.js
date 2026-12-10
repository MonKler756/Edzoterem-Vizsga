
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { get, run } = require('../database/helpers');
const { verifyToken } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// SEGÉDFÜGGVÉNYEK

function tokenKeszites(felhasznalo) {
    if (!process.env.JWT_SECRET) {
        throw new Error('A JWT_SECRET nincs beállítva a .env fájlban!');
    }

    return jwt.sign(
        {
            id: felhasznalo.id,
            email: felhasznalo.email,
            szerepkor: felhasznalo.szerepkor
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '2h'
        }
    );
}

function ervenyesNev(nev) {
    return typeof nev === 'string' &&
        nev.trim().length >= 2 &&
        nev.trim().length <= 100;
}

function ervenyesEmail(email) {
    return typeof email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function ervenyesJelszo(jelszo) {
    return typeof jelszo === 'string' &&
        jelszo.length >= 6;
}

// REGISZTRÁCIÓ
// POST /api/auth/regisztracio
router.post(
    '/regisztracio',
    validate({
        nev: 'string',
        email: 'email',
        jelszo: 'string'
    }),
    async (req, res, next) => {
        try {
            const { nev, email, jelszo, kor } = req.body;

            if (
                !ervenyesNev(nev) ||
                !ervenyesEmail(email) ||
                !ervenyesJelszo(jelszo)
            ) {
                return res.status(400).json({
                    error: 'Érvénytelen név, e-mail-cím vagy jelszó! A jelszó legalább 6 karakter legyen.'
                });
            }

            if (!Number.isInteger(kor) || kor < 1 || kor > 120) {
                return res.status(400).json({
                    error: 'Adj meg egy érvényes életkort (1–120)!'
                });
            }
            const tisztaNev = nev.trim();
            const tisztaEmail = email.trim().toLowerCase();

            const letezik = await get(
                'SELECT id FROM users WHERE email = ?',
                [tisztaEmail]
            );

            if (letezik) {
                return res.status(409).json({
                    error: 'Ezzel az e-mail-címmel már regisztráltak!'
                });
            }

            const titkositottJelszo = await bcrypt.hash(jelszo, 10);

            const eredmeny = await run(
                `INSERT INTO users
                    (
                        nev,
                        email,
                        jelszo,
                        kor,
                        fogyatekossag,
                        kepessegi_szint,
                        szerepkor
                    )
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    tisztaNev,
                    tisztaEmail,
                    titkositottJelszo,
                    kor,
                    0,
                    'Nincs megadva',
                    'felhasznalo'
                ]
            );

            const felhasznalo = {
                id: eredmeny.id,
                nev: tisztaNev,
                email: tisztaEmail,
                szerepkor: 'felhasznalo'
            };

            const token = tokenKeszites(felhasznalo);

            res.status(201).json({
                message: 'Sikeres regisztráció!',
                felhasznalo,
                token
            });
        } catch (hiba) {
            if (hiba.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return res.status(409).json({
                    error: 'Ezzel az e-mail-címmel már regisztráltak!'
                });
            }

            next(hiba);
        }
    }
);

// BEJELENTKEZÉS
// POST /api/auth/bejelentkezes
router.post(
    '/bejelentkezes',
    validate({
        email: 'email',
        jelszo: 'string'
    }),
    async (req, res, next) => {
        try {
            const { email, jelszo } = req.body;

            if (!ervenyesEmail(email) || !ervenyesJelszo(jelszo)) {
                return res.status(400).json({
                    error: 'Érvénytelen e-mail-cím vagy jelszó!'
                });
            }

            const tisztaEmail = email.trim().toLowerCase();

            const felhasznalo = await get(
                'SELECT * FROM users WHERE email = ?',
                [tisztaEmail]
            );

            if (
                !felhasznalo ||
                !(await bcrypt.compare(jelszo, felhasznalo.jelszo))
            ) {
                return res.status(401).json({
                    error: 'Hibás e-mail vagy jelszó!'
                });
            }

            const {
                jelszo: _,
                ...biztonsagosAdatok
            } = felhasznalo;

            const token = tokenKeszites(felhasznalo);

            res.json({
                message: 'Sikeres bejelentkezés!',
                felhasznalo: biztonsagosAdatok,
                token
            });
        } catch (hiba) {
            next(hiba);
        }
    }
);

// SAJÁT PROFIL LEKÉRDEZÉSE
// GET /api/auth/profil
router.get('/profil', verifyToken, async (req, res, next) => {
    try {
        const felhasznalo = await get(
            `SELECT id, nev, email, kor,
                    fogyatekossag, kepessegi_szint, szerepkor
             FROM users
             WHERE id = ?`,
            [req.user.id]
        );

        if (!felhasznalo) {
            return res.status(404).json({
                error: 'Felhasználó nem található!'
            });
        }

        res.json(felhasznalo);
    } catch (hiba) {
        next(hiba);
    }
});

// SAJÁT PROFIL MÓDOSÍTÁSA
// PUT /api/auth/profil
router.put(
  '/profil',
  verifyToken,
  validate({
    nev: '?string',
    jelszo: '?string',
    jelenlegiJelszo: '?string'
  }),
  async (req, res, next) => {
    try {
      const { nev, jelszo, jelenlegiJelszo } = req.body;

      if (nev === undefined && jelszo === undefined) {
        return res.status(400).json({
          error: 'Nem adtál meg módosítandó adatot.'
        });
      }

      if (nev !== undefined && !ervenyesNev(nev)) {
        return res.status(400).json({
          error: 'A név 2–100 karakter hosszú legyen.'
        });
      }

      if (
        jelszo !== undefined &&
        (
          !ervenyesJelszo(jelszo) ||
          jelszo.length < 8 ||
          Buffer.byteLength(jelszo, 'utf8') > 72
        )
      ) {
        return res.status(400).json({
          error: 'Az új jelszó legalább 8 karakter és legfeljebb 72 bájt legyen.'
        });
      }

      const felhasznalo = await get(
        'SELECT id, jelszo FROM users WHERE id = ?',
        [req.user.id]
      );

      if (!felhasznalo) {
        return res.status(404).json({
          error: 'Felhasználó nem található.'
        });
      }

      // Jelszócsere esetén a jelenlegi jelszó is kötelező.
      if (jelszo !== undefined) {
        if (
          typeof jelenlegiJelszo !== 'string' ||
          jelenlegiJelszo.length === 0
        ) {
          return res.status(400).json({
            error: 'Add meg a jelenlegi jelszavadat.'
          });
        }

        const egyezik = await bcrypt.compare(
          jelenlegiJelszo,
          felhasznalo.jelszo
        );

        if (!egyezik) {
          return res.status(401).json({
            error: 'Hibás jelenlegi jelszó.'
          });
        }

        const ugyanaz = await bcrypt.compare(
          jelszo,
          felhasznalo.jelszo
        );

        if (ugyanaz) {
          return res.status(400).json({
            error: 'Az új jelszó nem egyezhet meg a régivel.'
          });
        }
      }

      // Névmódosítás
      if (nev !== undefined) {
        await run(
          'UPDATE users SET nev = ? WHERE id = ?',
          [nev.trim(), req.user.id]
        );
      }

      // Jelszó módosítása bcrypt hashként
      if (jelszo !== undefined) {
        const titkositottJelszo = await bcrypt.hash(
          jelszo,
          10
        );

        await run(
          'UPDATE users SET jelszo = ? WHERE id = ?',
          [titkositottJelszo, req.user.id]
        );
      }

      const frissitettFelhasznalo = await get(
        `SELECT id, nev, email, kor,
                fogyatekossag, kepessegi_szint, szerepkor
         FROM users
         WHERE id = ?`,
        [req.user.id]
      );

      res.json({
        message: 'Profil sikeresen módosítva!',
        felhasznalo: frissitettFelhasznalo
      });

    } catch (hiba) {
      next(hiba);
    }
  }
);

module.exports = router;