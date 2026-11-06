const express = require('express');
const router = express.Router();
const db = require('../database/database');

// összes tag
router.get('/', (req, res) => {
  db.all('SELECT * FROM tagok', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// egy tag
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM tagok WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Nincs ilyen tag' });
    res.json(row);
  });
});

// új tag
router.post('/', (req, res) => {
  const { nev, email, telefon, csatlakozas } = req.body;
  if (!nev || !email || !csatlakozas) {
    return res.status(400).json({ error: 'Hiányzó adat' });
  }
  db.run(
    'INSERT INTO tagok (nev, email, telefon, csatlakozas) VALUES (?, ?, ?, ?)',
    [nev, email, telefon, csatlakozas],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

// módosítás
router.put('/:id', (req, res) => {
  const { nev, email, telefon } = req.body;
  db.run(
    'UPDATE tagok SET nev = ?, email = ?, telefon = ? WHERE id = ?',
    [nev, email, telefon, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Nincs ilyen tag' });
      res.json({ updated: this.changes });
    }
  );
});

// törlés
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM tagok WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Nincs ilyen tag' });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;