
const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/user/:id', (req, res) => {
    try {
        const edzesek = db.prepare(`
            SELECT
                workouts.id AS workout_id,
                workouts.nev AS edzes_nev,
                workouts.datum,
                exercises.nev AS gyakorlat,
                workout_exercises.sorozat,
                workout_exercises.ismetles,
                workout_exercises.suly
            FROM workouts
            JOIN workout_exercises
                ON workouts.id = workout_exercises.workout_id
            JOIN exercises
                ON workout_exercises.exercise_id = exercises.id
            WHERE workouts.user_id = ?
        `).all(req.params.id);

        res.json(edzesek);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Hiba az edzések lekérésekor!' });
    }
});

router.post('/', (req, res) => {
    try {
        const { user_id, nev, datum, gyakorlatok } = req.body;

        if (!user_id || !nev || !datum ||
            !Array.isArray(gyakorlatok) || gyakorlatok.length === 0) {
            return res.status(400).json({
                error: 'Hiányzó adatok vagy gyakorlatok!'
            });
        }

        const rogzit = db.transaction(() => {
            const edzes = db.prepare(`
                INSERT INTO workouts (user_id, nev, datum)
                VALUES (?, ?, ?)
            `).run(user_id, nev, datum);

            const workoutId = edzes.lastInsertRowid;

            const gyakorlatBeszuras = db.prepare(`
                INSERT INTO workout_exercises
                (workout_id, exercise_id, sorozat, ismetles, suly)
                VALUES (?, ?, ?, ?, ?)
            `);

            for (const gyakorlat of gyakorlatok) {
                gyakorlatBeszuras.run(
                    workoutId,
                    gyakorlat.exercise_id,
                    gyakorlat.sorozat,
                    gyakorlat.ismetles,
                    gyakorlat.suly ?? 0
                );
            }

            return workoutId;
        });

        const workoutId = rogzit();

        res.status(201).json({
            message: 'Edzés sikeresen rögzítve!',
            workout_id: workoutId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba az edzés rögzítésekor!'
        });
    }
});

module.exports = router;
