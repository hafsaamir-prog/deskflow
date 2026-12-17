const { Kafka } = require('kafkajs');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const logger = require('../src/utils/logger');

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: env.kafkaBrokers,
});

const consumer = kafka.consumer({ groupId: 'notification-service' });
const producer = kafka.producer();

// Idempotency store
const seen = new Set();
const NotificationModel = (() => {
  try {
    const m = require('mongoose');
    const schema = new m.Schema({
      eventId: { type: String, required: true, unique: true },
      type: String,
      ticketId: String,
      sentAt: Date,
    });
    return m.models.Notification || m.model('Notification', schema);
  } catch (e) {
    return null;
  }
})();

async function sendEmail(event) {
  if (env.failNotify) {
    throw new Error('FAIL_NOTIFY is enabled');
  }
  logger.info({
    msg: 'email sent',
    to: `customer-of-ticket-${event.ticketId}`,
    eventId: event.eventId,
    type: event.type,
    ticketId: event.ticketId,
    tenantId: event.tenantId,
  });
}

async function processEvent(event) {
  // Idempotency: check in-memory + Mongo
  if (seen.has(event.eventId)) {
    logger.info({ msg: 'duplicate event skipped', eventId: event.eventId });
    return;
  }
  if (NotificationModel) {
    const existing = await NotificationModel.findOne({ eventId: event.eventId });
    if (existing) {
      seen.add(event.eventId);
      logger.info({ msg: 'duplicate event skipped (db)', eventId: event.eventId });
      return;
    }
  }

  // Retry 3 times with backoff
  let attempt = 0;
  let lastErr;
  while (attempt < 3) {
    try {
      await sendEmail(event);
      lastErr = null;
      break;
    } catch (err) {
      attempt += 1;
      lastErr = err;
      const backoff = 200 * Math.pow(2, attempt); // 400, 800, 1600
      logger.warn({
        msg: 'notify attempt failed',
        eventId: event.eventId,
        attempt,
        error: err.message,
      });
      await new Promise((r) => setTimeout(r, backoff));
    }
  }

  if (lastErr) {
    // Publish to DLQ
    await producer.send({
      topic: env.kafkaDlqTopic,
      messages: [
        {
          key: event.ticketId,
          value: JSON.stringify({
            ...event,
            dlqReason: lastErr.message,
            dlqAt: new Date().toISOString(),
            attempts: attempt,
          }),
        },
      ],
    });
    logger.error({ msg: 'event sent to DLQ', eventId: event.eventId });
    return;
  }

  seen.add(event.eventId);
  if (NotificationModel) {
    await NotificationModel.create({
      eventId: event.eventId,
      type: event.type,
      ticketId: event.ticketId,
      sentAt: new Date(),
    });
  }
}

async function run() {
  await consumer.connect();
  await producer.connect();
  await consumer.subscribe({ topic: env.kafkaTopic, fromBeginning: true });

  logger.info({ msg: 'notification-service started' });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        await processEvent(event);
      } catch (err) {
        logger.error({ msg: 'notification consumer error', err: err.message });
      }
    },
  });
}

// Try to connect to Mongo for persistent idempotency if available
async function start() {
  try {
    if (env.mongoUri) {
      await mongoose.connect(env.mongoUri);
      logger.info({ msg: 'notification-service mongo connected' });
    }
  } catch (e) {
    logger.warn({ msg: 'notification-service mongo unavailable, using in-memory idempotency' });
  }
  await run();
}

start().catch((err) => {
  logger.error({ msg: 'notification-service fatal', err: err.stack });
  process.exit(1);
});