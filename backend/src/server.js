const http = require('http');
const { env } = require('./config/env');
const { getPool } = require('./config/db');
const { initSocket } = require('./config/socket');
const app = require('./app');
const { startAutoCancelJob } = require('./jobs/autoCancel');
const { startAssignRetryJob } = require('./jobs/assignRetry');
const { startRiderSimulatorJob } = require('./jobs/riderSimulator');

const server = http.createServer(app);
initSocket(server);

server.listen(env.port, () => {
  console.log(`Server listening on port ${env.port}`);
});

const stopJobs = [
  startAutoCancelJob(),
  startAssignRetryJob(),
  startRiderSimulatorJob(),
];

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  for (const stop of stopJobs) stop();
  server.close(async () => {
    try {
      await getPool().end();
    } catch {
      // Pool was not initialized
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
