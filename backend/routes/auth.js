const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { get, run } = require('../database/helpers');
const { verifyToken } = require('../middleware/auth');
const validate = require('../middleware/validate');
const router = express.Router();

function tokenKeszites(felhasznalo) {
  return jwt.sign(
    { id: felhasznalo.id, email: felhasznalo.email, szerepkor: felhasznalo.szerepkor },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}
// POST /api/auth/regisztracio
router.post(
  '/regisztracio',
  validate({ nev: 'string', email: 'email', jelszo: 'string' }),
  async (req, res, next) => {
    try {
      const { nev, email, jelszo } = req.body;

      if (jelszo.length < 6) {
        return res.status(400).json({ error: 'A jelszó legalább 6 karakter legyen' });
      }

      const letezik = await get('SELECT id FROM felhasznalok WHERE email = ?', [email]);
      if (letezik) {
        return res.status(409).json({ error: 'Ezzel az e-mail címmel már regisztráltak' });
      }

      const titkositottJelszo = await bcrypt.hash(jelszo, 10);
      const eredmeny = await run(
        'INSERT INTO felhasznalok (nev, email, jelszo, szerepkor) VALUES (?, ?, ?, ?)',
        [nev, email, titkositottJelszo, 'felhasznalo'] // regisztrációval soha nem lehet admin
      );

      const felhasznalo = { id: eredmeny.id, nev, email, szerepkor: 'felhasznalo' };
      res.status(201).json({ felhasznalo, token: tokenKeszites(felhasznalo) });
    } catch (hiba) {
      next(hiba);
    }
  }
);

// POST /api/auth/bejelentkezes
router.post(
  '/bejelentkezes',
  validate({ email: 'email', jelszo: 'string' }),
  async (req, res, next) => {
    try {
      const { email, jelszo } = req.body;
      const felhasznalo = await get('SELECT * FROM felhasznalok WHERE email = ?', [email]);

      // Ugyanaz az üzenet mindkét esetben, hogy ne lehessen kitalálni, létezik-e az e-mail
      if (!felhasznalo || !(await bcrypt.compare(jelszo, felhasznalo.jelszo))) {
        return res.status(401).json({ error: 'Hibás e-mail vagy jelszó' });
      }

      const { jelszo: _, ...biztonsagosAdatok } = felhasznalo;
      res.json({ felhasznalo: biztonsagosAdatok, token: tokenKeszites(felhasznalo) });
    } catch (hiba) {
      next(hiba);
    }
  }
);
// GET /api/auth/profil - a bejelentkezett felhasználó adatai
router.get('/profil', verifyToken, async (req, res, next) => {
  try {
    const felhasznalo = await get(
      'SELECT id, nev, email, szerepkor FROM felhasznalok WHERE id = ?',
      [req.user.id]
      );
    if (!felhasznalo) return res.status(404).json({ error: 'Felhasználó nem található' });
    res.json(felhasznalo);
  } catch (hiba) {
    next(hiba);
  }
});
// PUT /api/auth/profil - saját profil szerkesztése (név, jelszó)
router.put(
  '/profil',
  verifyToken,
  validate({ nev: '?string', jelszo: '?string' }),
  async (req, res, next) => {
    try {
      const { nev, jelszo } = req.body;

      if (nev) {
        await run('UPDATE felhasznalok SET nev = ? WHERE id = ?', [nev, req.user.id]);
      }
      if (jelszo) {
        if (jelszo.length < 6) {
          return res.status(400).json({ error: 'A jelszó legalább 6 karakter legyen' });
        }
        const titkositottJelszo = await bcrypt.hash(jelszo, 10);
        await run('UPDATE felhasznalok SET jelszo = ? WHERE id = ?', [titkositottJelszo, req.user.id]);
      }

      const felhasznalo = await get(
        'SELECT id, nev, email, szerepkor FROM felhasznalok WHERE id = ?',
        [req.user.id]
      );
      res.json(felhasznalo);
    } catch (hiba) {
      next(hiba);
    }
  }
);

module.exports = router;