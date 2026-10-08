const express = require('express');
const db = require('./database/database');

require('./database/init');

const berletRouter = require('./routes/berlet');

const app = express();

const PORT = 3000;

app.use(express.json());

const userRoutes = require('./routes/user');
const exerciseRoutes = require('./routes/exercise');
const workoutRoutes = require('./routes/workout');

app.use('/api/user', userRoutes);
app.use('/api/exercise', exerciseRoutes);
app.use('/api/workout', workoutRoutes);
app.use('/api/berlet', berletRouter);


app.get('/api', (req, res) => {
    res.json({
        message: 'Az Edzőterem elindult!'
    });
});

app.listen(PORT, () => {
    console.log(`Edzőterem backend elindult a ${PORT} porton.`);
});


