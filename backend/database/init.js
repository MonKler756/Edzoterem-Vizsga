const db = require('./database');

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        email TEXT NOT NULL,
        jelszo TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        izomcsoport TEXT NOT NULL,
        leiras TEXT
    );

    CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        datum TEXT NOT NULL,
        nev TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );
`);

console.log('Adatbázis és táblák létrehozva!');