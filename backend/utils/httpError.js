class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.expose = status < 500;
    if (code) {
      this.code = code;
    }
  }
}

module.exports = HttpError;
