const { randomUUID } = require('crypto');

function log(level, obj) {
  const entry = {
    level,
    time: new Date().toISOString(),
    ...obj,
  };
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(entry));
}

module.exports = {
  info: (o) => log('info', o),
  warn: (o) => log('warn', o),
  error: (o) => log('error', o),
  debug: (o) => log('debug', o),
  newCorrelationId: () => randomUUID(),
};