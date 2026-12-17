const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/health.controller');

router.get('/live', ctrl.live);
router.get('/ready', ctrl.ready);

module.exports = router;