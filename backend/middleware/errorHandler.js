function notFound(req, res, next) {
     res.status(404).json({ error: `Nem található: ${req.method} ${req.originalUrl}` });
}
function errorHandler(err, req, res, next) {
  console.error(err);