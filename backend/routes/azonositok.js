
const express = require('express');
const router = express.Router();
const db = require('../database/database');

// Egy tag összes kapcsolódó azonosítójának lekérése
router.get('/:user_id', (req, res) => {
    const userId = req.params.user_id;

    const tag = db.prepare(`
        SELECT id, nev, email
        FROM users
        WHERE id = ?
    `).get(userId);

    if (!tag) {
        return res.status(404).json({
            error: 'Nem található ilyen tag!'
        });
    }

    const berletek = db.prepare(`
        SELECT ub.id AS tag_berlet_id, ub.berlet_id,
               b.nev AS berlet_nev
        FROM user_berletek ub
        JOIN berlet b ON ub.berlet_id = b.id
        WHERE ub.user_id = ?
    `).all(userId);

    const fizetesek = db.prepare(`
        SELECT id AS fizetes_id, user_berlet_id, osszeg
        FROM payments
        WHERE user_id = ?
    `).all(userId);

    const foglalasok = db.prepare(`
        SELECT id AS foglalas_id, trainer_id, datum, idopont
        FROM reservations
        WHERE user_id = ?
    `).all(userId);

    const edzesek = db.prepare(`
        SELECT id AS edzes_id, nev, datum
        FROM workouts
        WHERE user_id = ?
    `).all(userId);

    const gyakorlatok = db.prepare(`
        SELECT we.id AS edzes_gyakorlat_id,
               we.workout_id AS edzes_id,
               we.exercise_id AS gyakorlat_id,
               e.nev AS gyakorlat_nev
        FROM workout_exercises we
        JOIN workouts w ON we.workout_id = w.id
        JOIN exercises e ON we.exercise_id = e.id
        WHERE w.user_id = ?
    `).all(userId);

    res.json({
        tag,
        tag_id: tag.id,
        berletek,
        fizetesek,
        foglalasok,
        edzesek,
        gyakorlatok
    });
});

module.exports = router;
