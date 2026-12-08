
const express = require('express');
const router = express.Router();
const db = require('../database/database');

// SEGÉDFÜGGVÉNYEK

function ervenyesId(id) {
    return /^\d+$/.test(String(id)) &&
        Number.isSafeInteger(Number(id)) &&
        Number(id) > 0;
}

function ervenyesDatum(datum) {
    if (
        typeof datum !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(datum)
    ) {
        return false;
    }

    const date = new Date(`${datum}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === datum;
}

function ervenyesEdzes(nev, datum, gyakorlatok) {
    if (
        typeof nev !== 'string' ||
        nev.trim().length < 2 ||
        nev.trim().length > 100 ||
        !ervenyesDatum(datum) ||
        !Array.isArray(gyakorlatok) ||
        gyakorlatok.length === 0 ||
        gyakorlatok.length > 100
    ) {
        return false;
    }

    return gyakorlatok.every(gyakorlat => {
        if (!gyakorlat || typeof gyakorlat !== 'object') {
            return false;
        }

        const suly = gyakorlat.suly ?? 0;

        return (
            Number.isSafeInteger(gyakorlat.exercise_id) &&
            gyakorlat.exercise_id > 0 &&
            Number.isSafeInteger(gyakorlat.sorozat) &&
            gyakorlat.sorozat > 0 &&
            Number.isSafeInteger(gyakorlat.ismetles) &&
            gyakorlat.ismetles > 0 &&
            typeof suly === 'number' &&
            Number.isFinite(suly) &&
            suly >= 0
        );
    });
}

// A GYAKORLATOK LÉTEZÉSÉNEK ELLENŐRZÉSE
function ellenorizGyakorlatokat(gyakorlatok) {
    const lekerdezes = db.prepare(`
        SELECT id
        FROM exercises
        WHERE id = ?
    `);

    for (const gyakorlat of gyakorlatok) {
        const letezik = lekerdezes.get(gyakorlat.exercise_id);

        if (!letezik) {
            return false;
        }
    }

    return true;
}

// EDZÉSEK LEKÉRÉSE
// ADMIN: A MEGADOTT FELHASZNÁLÓ EDZÉSEI
// FELHASZNÁLÓ: CSAK A SAJÁT EDZÉSEI
router.get('/user/:id', (req, res) => {
    try {
        const keresettId = req.params.id;

        if (!ervenyesId(keresettId)) {
            return res.status(400).json({
                error: 'Érvénytelen felhasználóazonosító!'
            });
        }

        if (
            req.user.szerepkor !== 'admin' &&
            Number(keresettId) !== Number(req.user.id)
        ) {
            return res.status(403).json({
                error: 'Csak a saját edzéseidet kérdezheted le!'
            });
        }

        const edzesek = db.prepare(`
            SELECT
                workouts.id AS workout_id,
                workouts.user_id,
                workouts.nev AS edzes_nev,
                workouts.datum,
                exercises.nev AS gyakorlat,
                workout_exercises.exercise_id,
                workout_exercises.sorozat,
                workout_exercises.ismetles,
                workout_exercises.suly
            FROM workouts
            LEFT JOIN workout_exercises
                ON workouts.id = workout_exercises.workout_id
            LEFT JOIN exercises
                ON workout_exercises.exercise_id = exercises.id
            WHERE workouts.user_id = ?
            ORDER BY workouts.datum DESC, workouts.id
        `).all(Number(keresettId));

        res.json(edzesek);
    } catch (error) {
        console.error('Edzések lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba az edzések lekérésekor!'
        });
    }
});

// ÚJ EDZÉS RÖGZÍTÉSE
// A BEJELENTKEZETT FELHASZNÁLÓ NEVÉBEN
router.post('/', (req, res) => {
    try {
        const { nev, datum, gyakorlatok } = req.body;
        const userId = req.user.id;

        if (!ervenyesEdzes(nev, datum, gyakorlatok)) {
            return res.status(400).json({
                error: 'Érvénytelen edzésadatok vagy gyakorlatok!'
            });
        }

        if (!ellenorizGyakorlatokat(gyakorlatok)) {
            return res.status(400).json({
                error: 'A megadott gyakorlatok között nem létező gyakorlat is szerepel!'
            });
        }

        const rogzit = db.transaction(() => {
            const edzes = db.prepare(`
                INSERT INTO workouts (user_id, nev, datum)
                VALUES (?, ?, ?)
            `).run(userId, nev.trim(), datum);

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
        console.error('Edzés rögzítési hiba:', error);

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({
                error: 'Az edzés nem rögzíthető a megadott kapcsolatokkal!'
            });
        }

        res.status(500).json({
            error: 'Hiba az edzés rögzítésekor!'
        });
    }
});

// EDZÉS MÓDOSÍTÁSA
// SAJÁT EDZÉS VAGY ADMIN
router.put('/:id', (req, res) => {
    try {
        const workoutId = req.params.id;
        const { nev, datum, gyakorlatok } = req.body;

        if (!ervenyesId(workoutId)) {
            return res.status(400).json({
                error: 'Érvénytelen edzésazonosító!'
            });
        }

        if (!ervenyesEdzes(nev, datum, gyakorlatok)) {
            return res.status(400).json({
                error: 'Érvénytelen edzésadatok vagy gyakorlatok!'
            });
        }

        if (!ellenorizGyakorlatokat(gyakorlatok)) {
            return res.status(400).json({
                error: 'A megadott gyakorlatok között nem létező gyakorlat is szerepel!'
            });
        }

        const modosit = db.transaction(() => {
            let result;

            if (req.user.szerepkor === 'admin') {
                result = db.prepare(`
                    UPDATE workouts
                    SET nev = ?, datum = ?
                    WHERE id = ?
                `).run(nev.trim(), datum, Number(workoutId));
            } else {
                result = db.prepare(`
                    UPDATE workouts
                    SET nev = ?, datum = ?
                    WHERE id = ? AND user_id = ?
                `).run(
                    nev.trim(),
                    datum,
                    Number(workoutId),
                    req.user.id
                );
            }

            if (result.changes === 0) {
                return false;
            }

            db.prepare(`
                DELETE FROM workout_exercises
                WHERE workout_id = ?
            `).run(Number(workoutId));

            const gyakorlatBeszuras = db.prepare(`
                INSERT INTO workout_exercises
                    (workout_id, exercise_id, sorozat, ismetles, suly)
                VALUES (?, ?, ?, ?, ?)
            `);

            for (const gyakorlat of gyakorlatok) {
                gyakorlatBeszuras.run(
                    Number(workoutId),
                    gyakorlat.exercise_id,
                    gyakorlat.sorozat,
                    gyakorlat.ismetles,
                    gyakorlat.suly ?? 0
                );
            }

            return true;
        });

        const sikeres = modosit();

        if (!sikeres) {
            return res.status(404).json({
                error: 'Nem található ilyen edzés, vagy nincs hozzá jogosultságod!'
            });
        }

        res.json({
            message: 'Edzés sikeresen módosítva!'
        });
    } catch (error) {
        console.error('Edzés módosítási hiba:', error);

        if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
            return res.status(409).json({
                error: 'Az edzés nem módosítható a megadott kapcsolatokkal!'
            });
        }

        res.status(500).json({
            error: 'Hiba az edzés módosításakor!'
        });
    }
});

// EDZÉS TÖRLÉSE
// SAJÁT EDZÉS VAGY ADMIN
router.delete('/:id', (req, res) => {
    try {
        const workoutId = req.params.id;

        if (!ervenyesId(workoutId)) {
            return res.status(400).json({
                error: 'Érvénytelen edzésazonosító!'
            });
        }

        const torol = db.transaction(() => {
            let edzes;

            if (req.user.szerepkor === 'admin') {
                edzes = db.prepare(`
                    SELECT id
                    FROM workouts
                    WHERE id = ?
                `).get(Number(workoutId));
            } else {
                edzes = db.prepare(`
                    SELECT id
                    FROM workouts
                    WHERE id = ? AND user_id = ?
                `).get(Number(workoutId), req.user.id);
            }

            if (!edzes) {
                return false;
            }

            db.prepare(`
                DELETE FROM workout_exercises
                WHERE workout_id = ?
            `).run(Number(workoutId));

            db.prepare(`
                DELETE FROM workouts
                WHERE id = ?
            `).run(Number(workoutId));

            return true;
        });

        const sikeres = torol();

        if (!sikeres) {
            return res.status(404).json({
                error: 'Nem található ilyen edzés, vagy nincs hozzá jogosultságod!'
            });
        }

        res.json({
            message: 'Edzés sikeresen törölve!'
        });
    } catch (error) {
        console.error('Edzés törlési hiba:', error);

        res.status(500).json({
            error: 'Hiba az edzés törlésekor!'
        });
    }
});

module.exports = router;
