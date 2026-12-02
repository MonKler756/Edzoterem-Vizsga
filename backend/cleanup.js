
const db = require('./database/database');

const takaritas = db.transaction(() => {
    // 1. A Teszt Elek felhasználók fizetései,
    // beleértve a hozzájuk tartozó bérletekre hivatkozó fizetéseket
    db.prepare(`
        DELETE FROM payments
        WHERE user_id IN (
            SELECT id FROM users WHERE nev = 'Teszt Elek'
        )
        OR user_berlet_id IN (
            SELECT ub.id
            FROM user_berletek ub
            JOIN users u ON u.id = ub.user_id
            WHERE u.nev = 'Teszt Elek'
        )
    `).run();

    // 2. Edzésekhez tartozó gyakorlatok
    db.prepare(`
        DELETE FROM workout_exercises
        WHERE workout_id IN (
            SELECT w.id
            FROM workouts w
            JOIN users u ON u.id = w.user_id
            WHERE u.nev = 'Teszt Elek'
        )
    `).run();

    // 3. Edzések
    db.prepare(`
        DELETE FROM workouts
        WHERE user_id IN (
            SELECT id FROM users WHERE nev = 'Teszt Elek'
        )
    `).run();

    // 4. Foglalások
    db.prepare(`
        DELETE FROM reservations
        WHERE user_id IN (
            SELECT id FROM users WHERE nev = 'Teszt Elek'
        )
    `).run();

    // 5. Jelenléti adatok
    db.prepare(`
        DELETE FROM attendance
        WHERE user_id IN (
            SELECT id FROM users WHERE nev = 'Teszt Elek'
        )
    `).run();

    // 6. Bérletkapcsolatok
    db.prepare(`
        DELETE FROM user_berletek
        WHERE user_id IN (
            SELECT id FROM users WHERE nev = 'Teszt Elek'
        )
    `).run();

    // 7. Tesztfelhasználók
    db.prepare(`
        DELETE FROM users
        WHERE nev = 'Teszt Elek'
    `).run();
});

try {
    takaritas();
    console.log('A tesztfelhasználók és kapcsolódó adataik törlése sikeres!');
} catch (error) {
    console.error('Hiba történt:', error.message);
}

db.close();
