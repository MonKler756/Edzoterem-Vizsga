const db = require('./database');

db.exec(`
    CREATE TABLE IF NOT EXISTS berlet (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        ar INTEGER NOT NULL,
        idotartam INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        email TEXT NOT NULL,
        jelszo TEXT NOT NULL,
        kor INTEGER NOT NULL,
        fogyatekossag BOOLEAN NOT NULL,
        berlet_id INTEGER,
        kepessegi_szint TEXT NOT NULL,
        FOREIGN KEY (berlet_id) REFERENCES berlet(id)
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

    CREATE TABLE IF NOT EXISTS trainers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        email TEXT NOT NULL,
        telefonszam INTEGER NOT NULL,
        specializacio TEXT NOT NULL
    );
`);



console.log('Adatbázis és táblák létrehozva!');