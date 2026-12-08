require('dotenv').config();
require('./database/init');

const express = require('express');
const cors = require('cors');

const { verifyToken } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

function publicGet(req, res, next) {
    if (req.method === 'GET') {
        return next();
    }

    return verifyToken(req, res, next);
}

// Nyilvános alapútvonal
app.get('/api', (req, res) => {
    res.json({
        message: 'Az Edzőterem elindult!'
    });
});

// Hitelesítési útvonalak
// Regisztráció és bejelentkezés token nélkül is elérhető
app.use('/api/auth', require('./routes/auth'));

// Felhasználói útvonalak
app.use('/api/users', verifyToken, require('./routes/user'));

// Védett útvonalak
app.use('/api/exercises', verifyToken, require('./routes/exercise'));
app.use('/api/workouts', verifyToken, require('./routes/workout'));
app.use('/api/berletek', publicGet, require('./routes/berletek'));
app.use('/api/edzok', publicGet, require('./routes/edzok'));
app.use('/api/orak', verifyToken, require('./routes/orak'));
app.use('/api/tagberletek', verifyToken, require('./routes/tagberletek'));
app.use('/api/tagok', verifyToken, require('./routes/tagok'));
app.use('/api/fizetesek', verifyToken, require('./routes/fizetesek'));
app.use('/api/azonositok', verifyToken, require('./routes/azonositok'));

// Nem létező útvonalak kezelése
app.use(notFound);

// Központi hibakezelő
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Szerver fut: http://localhost:${PORT}`);
});
