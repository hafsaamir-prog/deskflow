const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const correlation = require('./middleware/correlation');
const errorHandler = require('./middleware/errorHandler');
const auth = require('./middleware/auth');
const tenant = require('./middleware/tenant');
const routes = require('./routes');
const healthRoutes = require('./routes/health.routes');
const ticketCtrl = require('./controllers/ticket.controller');
const rbac = require('./middleware/rbac');

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(correlation);
app.use(morgan('tiny'));

// Health
app.use('/health', healthRoutes);

// Public plans endpoint (no auth)
app.use('/api/v1/plans', require('./routes/plans.routes'));

// Auth middleware for everything else under /api/v1
app.use('/api/v1', (req, res, next) => {
  if (
    req.path.startsWith('/auth/register-tenant') ||
    req.path.startsWith('/auth/register') ||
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

// Alias GET /api/v1/stats -> tickets stats
app.get('/api/v1/stats', auth, tenant, rbac('admin', 'agent'), ticketCtrl.stats);

app.use('/api/v1', routes);
app.use(express.static('public'));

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