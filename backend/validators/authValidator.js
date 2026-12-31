const HttpError = require('../utils/httpError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginInput(body) {
  const payload = body && typeof body === 'object' ? body : {};
  const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!rawEmail || rawEmail.length > 160 || !EMAIL_PATTERN.test(rawEmail)) {
    throw new HttpError(400, 'Format email tidak valid', 'VALIDATION_ERROR');
  }

  if (!password || password.length > 200) {
    throw new HttpError(400, 'Password wajib diisi', 'VALIDATION_ERROR');
  }

  return { email: rawEmail, password };
}

module.exports = {
  validateLoginInput,
};
