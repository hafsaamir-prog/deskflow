const { Kafka } = require('kafkajs');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const logger = require('../src/utils/logger');
const AuditLog = require('../src/models/AuditLog');

const kafka = new Kafka({
  clientId: 'audit-service',
  brokers: env.kafkaBrokers,
});

const consumer = kafka.consumer({ groupId: 'audit-service' });

async function run() {
  await mongoose.connect(env.mongoUri);
  logger.info({ msg: 'audit-service mongo connected' });

  await consumer.connect();
  await consumer.subscribe({ topic: env.kafkaTopic, fromBeginning: true });

  logger.info({ msg: 'audit-service started' });

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        // Idempotent insert: unique eventId index prevents duplicates
        await AuditLog.updateOne(
          { eventId: event.eventId },
          {
            $setOnInsert: {
              eventId: event.eventId,
              type: event.type,
              tenantId: event.tenantId,
              ticketId: event.ticketId,
              occurredAt: new Date(event.occurredAt),
              payload: event.payload,
            },
          },
          { upsert: true }
        );
        logger.info({ msg: 'audit stored', eventId: event.eventId, type: event.type });
      } catch (err) {
        if (err.code === 11000) {
          logger.info({ msg: 'duplicate audit skipped', eventId: err.keyValue?.eventId });
        } else {
          logger.error({ msg: 'audit consumer error', err: err.message });
        }
      }
    },
  });
}

run().catch((err) => {
  logger.error({ msg: 'audit-service fatal', err: err.stack });
  process.exit(1);
});