const db = require('./database');

db.pragma('foreign_keys = ON');

const tables = db.prepare(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
    ORDER BY name
`).all();

console.log('Adatbázis táblái:');
console.table(tables);

const existingUser = db.prepare(`
    SELECT id FROM users WHERE email = ?
`).get('teszt@edzoterem.hu');

if (!existingUser) {
    const insertUser = db.prepare(`
        INSERT INTO users (
            nev, email, jelszo, kor, fogyatekossag, kepessegi_szint
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
        'Teszt Elek',
        'teszt@edzoterem.hu',
        'tesztjelszo',
        20,
        0,
        'Kezdő'
    );

    console.log('Tesztfelhasználó hozzáadva!');
}

const users = db.prepare('SELECT * FROM users').all();

console.log('Felhasználók az adatbázisban:');
console.table(users);

db.close();