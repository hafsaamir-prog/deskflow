const Redis = require('ioredis');
const env = require('./env');
const logger = require('../utils/logger');

let client = null;
let redisAvailable = false;

function createRedis() {
  client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (times) => Math.min(times * 200, 2000),
  });

  client.on('ready', () => {
    redisAvailable = true;
    logger.info({ msg: 'Redis connected' });
  });
  client.on('error', (err) => {
    redisAvailable = false;
    logger.warn({ msg: 'Redis error', err: err.message });
  });
  client.on('close', () => {
    redisAvailable = false;
  });
  return client;
}

function getRedis() {
  if (!client) createRedis();
  return client;
}

function isRedisAvailable() {
  return redisAvailable;
}

// Safe wrapper: never hangs, returns null on failure
async function safeRedis(fn, fallback = null) {
  try {
    if (!redisAvailable || !client) return fallback;
    return await Promise.race([
      fn(client),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('redis timeout')), 300)
      ),
    ]);
  } catch (e) {
    return fallback;
  }
}

module.exports = { getRedis, createRedis, isRedisAvailable, safeRedis };