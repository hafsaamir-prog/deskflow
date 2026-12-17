const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/audit.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, rbac('admin'), ctrl.list);

module.exports = router;