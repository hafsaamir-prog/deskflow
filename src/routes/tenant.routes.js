const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/tenant.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/me', auth, rbac('admin', 'agent', 'customer'), ctrl.getCurrent);

module.exports = router;