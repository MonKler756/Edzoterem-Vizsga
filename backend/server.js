const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

console.log('Betöltött fájl:', require.resolve('./routes/tagok'));

app.use('/api/users', require('./routes/user'));
app.use('/api/exercises', require('./routes/exercise'));
app.use('/api/workouts', require('./routes/workout'));
app.use('/api/berletek', require('./routes/berletek'));
app.use('/api/edzok', require('./routes/edzok'));
app.use('/api/orak', require('./routes/orak'));
app.use('/api/tagberletek', require('./routes/tagberletek'));
app.use('/api/tagok', require('./routes/tagok'));
app.use('/api/fizetesek', require('./routes/fizetesek'));
app.use('/api/azonositok', require('./routes/azonositok'));

app.get('/api', (req, res) => {
    res.json({
        message: 'Az Edzőterem elindult!'
    });
});

app.use((req, res) => {
    res.status(404).json({
        error: 'Nincs ilyen útvonal'
    });
});

app.listen(PORT, () => {
    console.log(`Szerver fut: http://localhost:${PORT}`);
});