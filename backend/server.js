const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const app = require('./app');
const { closePool } = require('./utils/db');

if (!process.env.JWT_SECRET) {
  console.warn('[WARN] JWT_SECRET belum diset; endpoint login akan gagal hingga dikonfigurasi.');
}

const port = process.env.PORT || 5000;
const server = app.listen(port, () => console.log(`API jalan di port ${port}`));

async function shutdown(signal) {
  console.log(`Menerima ${signal}, menutup server...`);
  server.close(async () => {
    try {
      await closePool();
    } catch (err) {
      console.error(`[DB] Gagal menutup pool: ${err.message}`);
    }
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
