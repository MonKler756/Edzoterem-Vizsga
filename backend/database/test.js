const db = require('./database');

const stmt = db.prepare(`
    INSERT INTO exercises (nev, izomcsoport, leiras)
    VALUES (?, ?, ?)
`);

stmt.run(
    'Fekvenyomás',
    'Mell',
    'Mellizom erősítésére szolgáló alapgyakorlat.'
);

console.log('Gyakorlat létrehozva!');