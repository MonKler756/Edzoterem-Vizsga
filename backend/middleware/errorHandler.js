function notFound(req, res, next) {
     res.status(404).json({ error: `Nem található: ${req.method} ${req.originalUrl}` });
}