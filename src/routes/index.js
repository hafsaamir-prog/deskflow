const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/tenants', require('./tenant.routes'));
router.use('/users', require('./user.routes'));
router.use('/tickets', require('./ticket.routes'));
router.use('/tickets', require('./comment.routes'));
router.use('/audit', require('./audit.routes'));
router.use('/plans', require('./plans.routes'));

module.exports = router;