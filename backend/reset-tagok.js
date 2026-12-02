
const db = require('./database/database');

const reset = db.transaction(() => {
    // A tagokhoz kapcsolódó adatok törlése
    db.prepare('DELETE FROM payments').run();
    db.prepare('DELETE FROM workout_exercises').run();
    db.prepare('DELETE FROM workouts').run();
    db.prepare('DELETE FROM reservations').run();
    db.prepare('DELETE FROM attendance').run();
    db.prepare('DELETE FROM user_berletek').run();

    // Összes tag törlése
    db.prepare('DELETE FROM users').run();

    // A tagok automatikus azonosítójának visszaállítása
    db.prepare(
        "DELETE FROM sqlite_sequence WHERE name = 'users'"
    ).run();
});

try {
    reset();

    console.log('A tagok és kapcsolódó adataik törlése sikeres!');
    console.log('A következő tag azonosítója 1 lesz.');
    console.log('Az edzők, bérlettípusok és gyakorlatok megmaradtak.');
} catch (error) {
    console.error('Hiba történt:', error.message);
} finally {
    db.close();
}
