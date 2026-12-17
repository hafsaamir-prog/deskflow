const { publishEvent } = require('../config/kafka');
const env = require('../config/env');
const { uuid } = require('../utils/uuid');

async function emit(topic, ticketId, event) {
  const payload = {
    eventId: uuid(),
    type: event.type,
    tenantId: event.tenantId,
    ticketId: String(ticketId),
    occurredAt: new Date().toISOString(),
    payload: event.payload || {},
  };
  await publishEvent(topic || env.kafkaTopic, String(ticketId), payload);
  return payload;
}

module.exports = { emit };