const mongoose = require('mongoose');
const { isRedisAvailable } = require('../config/redis');
const { isKafkaAvailable } = require('../config/kafka');

function live(req, res) {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
}

async function ready(req, res) {
  const mongoOk = mongoose.connection.readyState === 1;
  const redisOk = isRedisAvailable();
  const kafkaOk = isKafkaAvailable();

  let status = 'ok';
  if (!mongoOk) status = 'down';
  else if (!redisOk || !kafkaOk) status = 'degraded';

  res.status(status === 'down' ? 503 : 200).json({
    status,
    checks: {
      mongo: mongoOk ? 'up' : 'down',
      redis: redisOk ? 'up' : 'down',
      kafka: kafkaOk ? 'up' : 'down',
    },
    timestamp: new Date().toISOString(),
  });
}

module.exports = { live, ready };