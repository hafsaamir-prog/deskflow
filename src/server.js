const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { createRedis } = require('./config/redis');
const { connectProducer } = require('./config/kafka');
const { initSockets } = require('./sockets');
const logger = require('./utils/logger');

async function bootstrap() {
  await connectDB();
  createRedis();
  await connectProducer();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: '*' },
  });
  initSockets(io);

  server.listen(env.port, () => {
    logger.info({ msg: `DeskFlow API listening on http://localhost:${env.port}` });
  });
}

bootstrap().catch((err) => {
  logger.error({ msg: 'bootstrap failed', err: err.stack });
  process.exit(1);
});