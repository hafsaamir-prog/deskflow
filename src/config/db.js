const mongoose = require('mongoose');
const logger = require('../utils/logger');

async function connectDB() {
  await mongoose.connect(require('./env').mongoUri);
  logger.info({ msg: 'MongoDB connected' });
}

module.exports = { connectDB };