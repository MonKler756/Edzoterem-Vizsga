
const db = require('./database');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question('Add meg a tag ID-ját: ', (valasz) => {
    const userId = Number(valasz);

    if (!Number.isInteger(userId) || userId <= 0) {
        console.log('Hibás tag ID!');
        rl.close();
        db.close();
        return;
    }

    const tag = db.prepare(
        'SELECT id, nev FROM users WHERE id = ?'
    ).get(userId);

    if (!tag) {
        console.log('Nem található ilyen tag!');
        rl.close();
        db.close();
        return;
    }

    console.log(`\n--- ${tag.nev} kapcsolódó adatai ---`);

    const foglalasok = db.prepare(
        'SELECT * FROM reservations WHERE user_id = ?'
    ).all(userId);

    const jelenletek = db.prepare(
        'SELECT * FROM attendance WHERE user_id = ?'
    ).all(userId);

    const edzesek = db.prepare(
        'SELECT * FROM workouts WHERE user_id = ?'
    ).all(userId);

    const fizetesek = db.prepare(
        'SELECT * FROM payments WHERE user_id = ?'
    ).all(userId);

    const berletek = db.prepare(
        'SELECT * FROM user_berletek WHERE user_id = ?'
    ).all(userId);

    console.log('Foglalások:', foglalasok);
    console.log('Jelenlétek:', jelenletek);
    console.log('Edzések:', edzesek);
    console.log('Fizetések:', fizetesek);
    console.log('Bérletek:', berletek);

    const torles = db.prepare(
        'DELETE FROM reservations WHERE id = ? AND user_id = ?'
    ).run(5, userId);

    console.log('Véglegesen törölt foglalások:', torles.changes);

    rl.close();
    db.close();
});
