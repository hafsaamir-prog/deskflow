const { Kafka } = require('kafkajs');
const env = require('./env');
const logger = require('../utils/logger');

const kafka = new Kafka({
  clientId: env.kafkaClientId,
  brokers: env.kafkaBrokers,
  retry: { retries: 3 },
});

let producer = null;
let kafkaAvailable = false;

async function connectProducer() {
  try {
    producer = kafka.producer();
    await producer.connect();
    kafkaAvailable = true;
    logger.info({ msg: 'Kafka producer connected' });
  } catch (err) {
    kafkaAvailable = false;
    logger.warn({ msg: 'Kafka producer connect failed', err: err.message });
  }
}

function isKafkaAvailable() {
  return kafkaAvailable;
}

async function publishEvent(topic, key, value) {
  if (!producer || !kafkaAvailable) {
    logger.warn({ msg: 'Kafka unavailable, skipping publish', topic, key });
    return false;
  }
  try {
    await producer.send({
      topic,
      messages: [{ key, value: JSON.stringify(value) }],
    });
    return true;
  } catch (err) {
    logger.warn({ msg: 'Kafka publish failed', err: err.message });
    return false;
  }
}

module.exports = { kafka, connectProducer, publishEvent, isKafkaAvailable };