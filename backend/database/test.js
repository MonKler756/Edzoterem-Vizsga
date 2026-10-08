const db = require('./database');

const result = db.prepare(`
    INSERT INTO berlet (nev, ar, idotartam)
    VALUES (?, ?, ?)
`).run('Havi bérlet', 15000, 30);

console.log('Bérlet létrehozva:', result.lastInsertRowid);