
const express = require('express');
const router = express.Router();

const db = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

// DÁTUM ELLENŐRZÉSE (YYYY-MM-DD)
function ervenyesDatum(datum) {
    if (typeof datum !== 'string') {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
        return false;
    }

    const date = new Date(`${datum}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === datum;
}

// POZITÍV EGÉSZ SZÁM ELLENŐRZÉSE
function pozitivEgesz(szam) {
    return Number.isSafeInteger(Number(szam)) &&
        Number(szam) > 0;
}

function maiDatum() {
    return new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Europe/Budapest',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date());
}

function hiba(status, message) {
    return Object.assign(new Error(message), {
        httpStatus: status
    });
}

function hibakezeles(error, res) {
    if (error.httpStatus) {
        return res.status(error.httpStatus).json({
            error: error.message
        });
    }

    console.error(error);

    return res.status(500).json({
        error: 'Hiba történt a bérlet feldolgozásakor.'
    });
}

// TAGOK BÉRLETEINEK LEKÉRDEZÉSE
// ADMIN: ÖSSZES BÉRLET
// FELHASZNÁLÓ: CSAK A SAJÁT BÉRLETEI
router.get('/', (req, res) => {
    try {
        let tagberletek;

        const lekerdezes = `
            SELECT
                user_berletek.id,
                user_berletek.user_id,
                user_berletek.berlet_id,
                user_berletek.kezdet,
                user_berletek.lejarat,
                user_berletek.statusz,
                users.nev AS tag_nev,
                user_berletek.berlet_nev,
                user_berletek.ar,
                user_berletek.idotartam,
                user_berletek.letrehozva
            FROM user_berletek
            JOIN users
                ON user_berletek.user_id = users.id
            JOIN berlet
                ON user_berletek.berlet_id = berlet.id
        `;

        if (req.user.szerepkor === 'admin') {
            tagberletek = db.prepare(`
                ${lekerdezes}
                ORDER BY user_berletek.id
            `).all();
        } else {
            tagberletek = db.prepare(`
                ${lekerdezes}
                WHERE user_berletek.user_id = ?
                ORDER BY user_berletek.id
            `).all(req.user.id);
        }

        res.json(tagberletek);
    } catch (error) {
        console.error('Bérletek lekérdezési hiba:', error);

        res.status(500).json({
            error: 'Hiba a bérletek lekérdezésekor!'
        });
    }
});

// SAJÁT AKTÍV BÉRLETEK

// SAJÁT AKTÍV BÉRLETEK
router.get('/sajat', (req, res) => {
    try {
        const ma = new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Europe/Budapest',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        const berletek = db.prepare(`
            SELECT
                user_berletek.id,
                user_berletek.berlet_nev,
                user_berletek.kezdet,
                user_berletek.lejarat,
                user_berletek.statusz
            FROM user_berletek
            JOIN berlet
                ON user_berletek.berlet_id = berlet.id
            WHERE user_berletek.user_id = ?
              AND user_berletek.statusz = 'aktiv'
              AND user_berletek.kezdet <= ?
              AND user_berletek.lejarat > ?
            ORDER BY user_berletek.lejarat
        `).all(req.user.id, ma, ma);

        res.json(berletek);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Nem sikerült lekérni az aktív bérleteket.'
        });
    }
});



// ÚJ BÉRLET HOZZÁRENDELÉSE TAGHOZ - CSAK ADMIN
router.post('/', requireAdmin, (req, res) => {
    try {
        const { user_id, berlet_id, kezdet } = req.body;

        if (
            !pozitivEgesz(user_id) ||
            !pozitivEgesz(berlet_id) ||
            !ervenyesDatum(kezdet)
        ) {
            return res.status(400).json({
                error: 'Érvényes tagazonosító, bérletazonosító és kezdési dátum megadása kötelező!'
            });
        }

        const userId = Number(user_id);
        const berletId = Number(berlet_id);

        // TAG ELLENŐRZÉSE
        const tag = db.prepare(`
            SELECT id, nev, ar, idotartam
            FROM berlet
            WHERE id = ?
        `).get(userId);

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        // BÉRLET ELLENŐRZÉSE
        const berlet = db.prepare(`
            SELECT id, idotartam
            FROM berlet
            WHERE id = ?
        `).get(berletId);

        if (!berlet) {
            return res.status(404).json({
                error: 'Nem található ilyen bérlet!'
            });
        }

        // BÉRLET IDŐTARTAM ELLENŐRZÉSE
        const idotartam = Number(berlet.idotartam);

        if (!Number.isSafeInteger(idotartam) || idotartam <= 0) {
            return res.status(400).json({
                error: 'A bérlet időtartama érvénytelen!'
            });
        }

        // LEJÁRATI DÁTUM KISZÁMÍTÁSA
        // Az időtartamot napokban számoljuk, a korábbi működésnek megfelelően.
        const kezdetDatum = new Date(`${kezdet}T00:00:00.000Z`);

        kezdetDatum.setUTCDate(
            kezdetDatum.getUTCDate() + idotartam
        );

        const lejarat = kezdetDatum.toISOString().slice(0, 10);

        // BÉRLET HOZZÁRENDELÉSE
        const result = db.prepare(`
            INSERT INTO user_berletek (
                user_id,
                berlet_id,
                berlet_nev,
                ar,
                idotartam,
                kezdet,
                lejarat,
                statusz
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'aktiv')
        `).run(
            userId,
            berletId,
            berlet.nev,
            berlet.ar,
            idotartam,
            kezdet,
            lejarat
        );

        res.status(201).json({
            message: 'Bérlet sikeresen hozzárendelve a taghoz!',
            id: result.lastInsertRowid,
            user_id: userId,
            berlet_id: berletId,
            kezdet,
            lejarat,
            statusz: 'aktiv'
        });
    } catch (error) {
        console.error('Bérlet hozzárendelési hiba:', error);

        if (
            error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
            error.code === 'SQLITE_CONSTRAINT_UNIQUE'
        ) {
            return res.status(409).json({
                error: 'A bérlet nem rendelhető hozzá a taghoz az adatbázisban fennálló kapcsolat miatt!'
            });
        }

        res.status(500).json({
            error: 'Hiba a bérlet hozzárendelésekor!'
        });
    }
});

// EGY TAG ÖSSZES BÉRLETKAPCSOLATÁNAK TÖRLÉSE - CSAK ADMIN
router.delete('/tag/:user_id', requireAdmin, (req, res) => {
    try {
        const userId = req.params.user_id;

        if (!pozitivEgesz(userId)) {
            return res.status(400).json({
                error: 'Érvénytelen tagazonosító!'
            });
        }

        const tag = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(Number(userId));

        if (!tag) {
            return res.status(404).json({
                error: 'Nem található ilyen tag!'
            });
        }

        const result = db.prepare(`
            DELETE FROM user_berletek
            WHERE user_id = ?
        `).run(Number(userId));

        if (result.changes === 0) {
            return res.status(404).json({
                error: 'A tagnak nincs törölhető bérletkapcsolata!'
            });
        }

        res.json({
            message: 'A tag bérletkapcsolatai sikeresen törölve!',
            torolt_rekordok: result.changes
        });
    } catch (error) {
        console.error('Bérletkapcsolat törlési hiba:', error);

        res.status(500).json({
            error: 'Hiba a bérletkapcsolatok törlésekor!'
        });
    }
});

// SAJÁT FIZETÉSRE VÁRÓ BÉRLETEK
router.get('/rendelesek', (req, res) => {
    try {
        const rendelesek = db.prepare(`
            SELECT *
            FROM user_berletek
            WHERE user_id = ?
              AND statusz = 'fizetesre_var'
            ORDER BY id DESC
        `).all(req.user.id);

        res.json(rendelesek);

    } catch (error) {
        hibakezeles(error, res);
    }
});


// BÉRLET MEGRENDELÉSE
router.post('/rendeles', (req, res) => {
    try {
        const { berlet_id, vart_ar } = req.body ?? {};
        const userId = req.user.id;

        if (
            !Number.isSafeInteger(berlet_id) ||
            berlet_id <= 0 ||
            !Number.isSafeInteger(vart_ar) ||
            vart_ar <= 0
        ) {
            throw hiba(400, 'Érvénytelen rendelési adatok.');
        }

        const rendelesTranzakcio = db.transaction(() => {

            const tag = db.prepare(`
                SELECT id
                FROM users
                WHERE id = ?
            `).get(userId);

            if (!tag) {
                throw hiba(404, 'Felhasználó nem található.');
            }

            const berlet = db.prepare(`
                SELECT id, nev, ar, idotartam
                FROM berlet
                WHERE id = ?
            `).get(berlet_id);

            if (!berlet) {
                throw hiba(404, 'A bérlet nem található.');
            }

            if (
                !Number.isSafeInteger(berlet.ar) ||
                berlet.ar <= 0 ||
                !Number.isSafeInteger(berlet.idotartam) ||
                berlet.idotartam <= 0
            ) {
                throw hiba(400, 'Érvénytelen bérletadatok.');
            }

            if (berlet.ar !== vart_ar) {
                throw hiba(
                    409,
                    'A bérlet ára megváltozott. Frissítsd az oldalt.'
                );
            }

            // Meglévő rendelés folytatása
            const meglevo = db.prepare(`
                SELECT *
                FROM user_berletek
                WHERE user_id = ?
                  AND berlet_id = ?
                  AND statusz = 'fizetesre_var'
            `).get(userId, berlet_id);

            if (meglevo) {
                return {
                    rendeles: meglevo,
                    uj: false
                };
            }

            // Új, fizetésre váró bérlet
            const eredmeny = db.prepare(`
                INSERT INTO user_berletek (
                    user_id,
                    berlet_id,
                    berlet_nev,
                    ar,
                    idotartam,
                    statusz
                )
                VALUES (?, ?, ?, ?, ?, 'fizetesre_var')
            `).run(
                userId,
                berlet.id,
                berlet.nev,
                berlet.ar,
                berlet.idotartam
            );

            const rendeles = db.prepare(`
                SELECT *
                FROM user_berletek
                WHERE id = ?
            `).get(eredmeny.lastInsertRowid);

            return {
                rendeles,
                uj: true
            };

        });

        const { rendeles, uj } =
            rendelesTranzakcio.immediate();

        res.status(uj ? 201 : 200).json(rendeles);

    } catch (error) {
        hibakezeles(error, res);
    }
});


// FIZETÉS ÉS BÉRLET AKTIVÁLÁSA
const fizetesRogzitese = db.transaction((id, userId) => {

    const berlet = db.prepare(`
        SELECT *
        FROM user_berletek
        WHERE id = ? AND user_id = ?
    `).get(id, userId);

    if (!berlet) {
        throw hiba(404, 'A bérlet nem található.');
    }

    // Ismételt fizetés megakadályozása
    if (berlet.statusz === 'aktiv') {
        return berlet;
    }

    if (berlet.statusz !== 'fizetesre_var') {
        throw hiba(409, 'A bérlet nem fizethető ki.');
    }

    const kezdet = maiDatum();

    const datum = new Date(
        `${kezdet}T00:00:00.000Z`
    );

    datum.setUTCDate(
        datum.getUTCDate() + berlet.idotartam
    );

    const lejarat =
        datum.toISOString().slice(0, 10);

    // Meglévő bérlet aktiválása
    db.prepare(`
        UPDATE user_berletek
        SET kezdet = ?,
            lejarat = ?,
            statusz = 'aktiv'
        WHERE id = ?
    `).run(kezdet, lejarat, id);

    // Fizetés rögzítése
    db.prepare(`
        INSERT INTO payments (
            user_id,
            user_berlet_id,
            osszeg,
            fizetes_datuma,
            fizetesi_mod,
            statusz
        )
        VALUES (?, ?, ?, ?, ?, 'sikeres')
    `).run(
        userId,
        id,
        berlet.ar,
        kezdet,
        'bankkartya_szimulalt'
    );

    return db.prepare(`
        SELECT *
        FROM user_berletek
        WHERE id = ?
    `).get(id);
});


// FIZETÉSI VÉGPONT
router.post('/:id/fizetes', (req, res) => {
    try {

        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            throw hiba(400, 'Érvénytelen bérletazonosító.');
        }

        const berlet = fizetesRogzitese.immediate(
            id,
            req.user.id
        );

        res.json(berlet);

    } catch (error) {
        hibakezeles(error, res);
    }
});


module.exports = router;
