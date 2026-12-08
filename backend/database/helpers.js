
const db = require('./database');

function get(sql, params = []) {
    return Promise.resolve(
        db.prepare(sql).get(...params)
    );
}

function all(sql, params = []) {
    return Promise.resolve(
        db.prepare(sql).all(...params)
    );
}

function run(sql, params = []) {
    const result = db.prepare(sql).run(...params);

    return Promise.resolve({
        id: result.lastInsertRowid,
        changes: result.changes
    });
}

module.exports = { get, all, run };
