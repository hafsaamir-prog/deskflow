const dotenv = require('dotenv');
dotenv.config();

const env = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/deskflow',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  kafkaBrokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
  kafkaClientId: process.env.KAFKA_CLIENT_ID || 'deskflow-api',
  kafkaTopic: process.env.KAFKA_TOPIC || 'ticket.events',
  kafkaDlqTopic: process.env.KAFKA_DLQ_TOPIC || 'ticket.events.dlq',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  cacheTtl: parseInt(process.env.CACHE_TTL_SECONDS || '60', 10),
  loginRateLimit: parseInt(process.env.LOGIN_RATE_LIMIT || '5', 10),
  loginRateWindow: parseInt(process.env.LOGIN_RATE_WINDOW_SECONDS || '60', 10),
  failNotify: process.env.FAIL_NOTIFY === 'true',
};

module.exports = env;