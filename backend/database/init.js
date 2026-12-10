const db = require('./database');

db.pragma('foreign_keys = ON');

db.exec(`

    -- 1. FELHASZNÁLÓK
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        jelszo TEXT NOT NULL,
        kor INTEGER NOT NULL,
        fogyatekossag INTEGER NOT NULL DEFAULT 0
            CHECK (fogyatekossag IN (0, 1)),
        kepessegi_szint TEXT NOT NULL
    );

    -- 2. BÉRLETTÍPUSOK
    CREATE TABLE IF NOT EXISTS berlet (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        ar INTEGER NOT NULL CHECK (ar >= 0),
        idotartam INTEGER NOT NULL CHECK (idotartam > 0)
    );

    -- 3. FELHASZNÁLÓK BÉRLETEI
    CREATE TABLE IF NOT EXISTS user_berletek (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        berlet_id INTEGER NOT NULL,

        berlet_nev TEXT NOT NULL,
        ar INTEGER NOT NULL CHECK (ar >= 0),
        idotartam INTEGER NOT NULL CHECK (idotartam > 0),

        letrehozva TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        kezdet TEXT,
        lejarat TEXT,

        statusz TEXT NOT NULL DEFAULT 'fizetesre_var'
            CHECK (
                statusz IN (
                    'fizetesre_var',
                    'aktiv',
                    'lejart',
                    'lemondott'
                )
            ),

        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (berlet_id) REFERENCES berlet(id)
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_fuggo_user_berlet
    ON user_berletek(user_id, berlet_id)
    WHERE statusz = 'fizetesre_var';

    -- 4. GYAKORLATOK
    CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        izomcsoport TEXT NOT NULL,
        leiras TEXT
    );

    -- 5. EDZÉSEK
    CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        datum TEXT NOT NULL,
        nev TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- 6. EDZÉSEKHEZ TARTOZÓ GYAKORLATOK
    CREATE TABLE IF NOT EXISTS workout_exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workout_id INTEGER NOT NULL,
        exercise_id INTEGER NOT NULL,
        sorozat INTEGER NOT NULL CHECK (sorozat > 0),
        ismetles INTEGER NOT NULL CHECK (ismetles > 0),
        suly REAL,
        FOREIGN KEY (workout_id) REFERENCES workouts(id),
        FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );

    -- 7. SZEMÉLYI EDZŐK
    CREATE TABLE IF NOT EXISTS trainers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nev TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        telefonszam TEXT NOT NULL,
        specializacio TEXT NOT NULL
    );

    -- 8. FIZETÉSEK
    CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        user_berlet_id INTEGER,
        osszeg INTEGER NOT NULL CHECK (osszeg >= 0),
        fizetes_datuma TEXT NOT NULL,
        fizetesi_mod TEXT NOT NULL,
        statusz TEXT NOT NULL DEFAULT 'sikeres'
            CHECK (statusz IN ('sikeres', 'folyamatban', 'sikertelen')),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (user_berlet_id) REFERENCES user_berletek(id)
    );

    -- 9. IDŐPONTFOGLALÁSOK
    CREATE TABLE IF NOT EXISTS reservations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        trainer_id INTEGER NOT NULL,
        datum TEXT NOT NULL,
        idopont TEXT NOT NULL,
        statusz TEXT NOT NULL DEFAULT 'foglalt'
            CHECK (statusz IN ('foglalt', 'teljesitett', 'lemondott')),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (trainer_id) REFERENCES trainers(id)
    );

    -- 10. JELENLÉTI NYILVÁNTARTÁS
    CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        belepes TEXT NOT NULL,
        kilepes TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- GYAKRABBAN HASZNÁLT KAPCSOLATI MEZŐK INDEXELÉSE
    CREATE INDEX IF NOT EXISTS idx_workouts_user
        ON workouts(user_id);

    CREATE INDEX IF NOT EXISTS idx_reservations_user
        ON reservations(user_id);

    CREATE INDEX IF NOT EXISTS idx_reservations_trainer
        ON reservations(trainer_id);

    CREATE INDEX IF NOT EXISTS idx_attendance_user
        ON attendance(user_id);

    CREATE INDEX IF NOT EXISTS idx_payments_user
        ON payments(user_id);

    

`);

function addColumnIfMissing(table, column, definition) {

    const columns = db.pragma(`table_info(${table})`);

    const exists = columns.some(col => col.name === column);

    if (!exists) {
        db.exec(`
            ALTER TABLE ${table}
            ADD COLUMN ${column} ${definition}
        `);

        console.log(`${table}.${column} oszlop hozzáadva!`);
    }
}

addColumnIfMissing('users', 'kor', 'INTEGER NOT NULL DEFAULT 18');

addColumnIfMissing(
    'users',
    'fogyatekossag',
    'INTEGER NOT NULL DEFAULT 0'
);

addColumnIfMissing(
    'users',
    'kepessegi_szint',
    "TEXT NOT NULL DEFAULT 'Kezdő'"
);

addColumnIfMissing(
    'users',
    'szerepkor',
    "TEXT NOT NULL DEFAULT 'felhasznalo'"
);

console.log('Adatbázis és táblák létrehozva!');

console.log('Edzőterem adatbázis és táblák létrehozva!');