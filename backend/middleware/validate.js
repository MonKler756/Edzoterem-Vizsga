const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(schema) {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rawType] of Object.entries(schema)) {
      const optional = rawType.startsWith('?');
      const type = optional ? rawType.slice(1) : rawType;
      const value = req.body[field];

      if (value === undefined || value === null || value === '') {
        if (!optional) errors.push(`A(z) "${field}" mező kötelező`);
        continue;
      }
        if (type === 'string' && typeof value !== 'string') {
        errors.push(`A(z) "${field}" szöveg kell legyen`);
      }
      if (type === 'number' && (typeof value !== 'number' || Number.isNaN(value))) {
        errors.push(`A(z) "${field}" szám kell legyen`);
      }
      if (type === 'email' && !EMAIL_RE.test(value)) {
        errors.push(`A(z) "${field}" nem érvényes e-mail cím`);
      }
      if (type === 'date' && Number.isNaN(Date.parse(value))) {
        errors.push(`A(z) "${field}" nem érvényes dátum (ÉÉÉÉ-HH-NN)`);
      }
    }

    if (errors.length) return res.status(400).json({ errors });
    next();
  };
}

module.exports = validate;