const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use('/api/tagok', require('./routes/tagok'));
app.use('/api/edzok', require('./routes/edzok'));
app.use('/api/orak', require('./routes/orak'));
app.use('/api/berletek', require('./routes/berletek'));
app.use('/api/jelentkezesek', require('./routes/jelentkezesek'));

app.use((req, res) => {
  res.status(404).json({ error: 'Nincs ilyen útvonal' });
});

app.listen(PORT, () => {
  console.log(`Szerver fut: http://localhost:${PORT}`);
});