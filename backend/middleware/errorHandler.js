function notFound(req, res, next) {
     res.status(404).json({ error: `Nem található: ${req.method} ${req.originalUrl}` });
}
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Hibás JSON formátum a kérésben' });
  }
  if (err.code === 'SQLITE_CONSTRAINT') {
    return res.status(409).json({ error: 'Ütközés: ez az adat már létezik vagy hivatkozási hiba' });
  }
  const status = err.status || 500;
  res.status(status).json({
     error: status === 500 ? 'Szerverhiba' : err.message,
  });
}

module.exports = { notFound, errorHandler };