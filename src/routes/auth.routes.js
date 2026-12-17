const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const { registerTenant, login } = require('../validators/auth.schema');
const auth = require('../middleware/auth');
const { loginRateLimit } = require('../middleware/rateLimit');

router.post('/register-tenant', validate(registerTenant), ctrl.registerTenant);
router.post('/register', validate(registerTenant), ctrl.registerTenant);
router.post('/login', loginRateLimit, validate(login), ctrl.login);
router.post('/refresh', ctrl.refresh);
router.post('/logout', auth, ctrl.logout);

module.exports = router;