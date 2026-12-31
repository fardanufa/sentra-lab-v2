const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { startScheduler, runSchedulerOnce } = require('./services/schedulerService');
const { closePool } = require('./utils/db');

if (process.argv.includes('--once')) {
  runSchedulerOnce()
    .then((summary) => console.log(`[scheduler] checked=${summary.checked} online=${summary.online} offline=${summary.offline}`))
    .then(() => closePool())
    .catch(async (err) => {
      console.error(`[scheduler] gagal: ${err.message}`);
      await closePool().catch(() => {});
      process.exitCode = 1;
    });
} else {
  const scheduler = startScheduler();
  const shutdown = async (signal) => {
    console.log(`Menerima ${signal}, menghentikan scheduler...`);
    scheduler.stop();
    await closePool().catch(() => {});
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
