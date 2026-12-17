const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const correlation = require('./middleware/correlation');
const errorHandler = require('./middleware/errorHandler');
const auth = require('./middleware/auth');
const tenant = require('./middleware/tenant');
const routes = require('./routes');
const healthRoutes = require('./routes/health.routes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(correlation);
app.use(morgan('tiny'));

// Health endpoints (no auth)
app.use('/health', healthRoutes);

// Auth + tenant middleware applied globally to /api/v1
app.use('/api/v1', (req, res, next) => {
  // Allow auth endpoints without token
  if (
    req.path.startsWith('/auth/register-tenant') ||
    req.path.startsWith('/auth/login') ||
    req.path.startsWith('/auth/refresh')
  ) {
    return next();
  }
  auth(req, res, (err) => {
    if (err) return next(err);
    tenant(req, res, next);
  });
});

app.use('/api/v1', routes);

// Static minimal socket test page
app.use(express.static('public'));

// 404
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
});

app.use(errorHandler);

module.exports = app;