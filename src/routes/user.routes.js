const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/user.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/', auth, rbac('admin', 'agent'), ctrl.listUsers);
router.post('/', auth, rbac('admin'), ctrl.createUser);
router.delete('/:id', auth, rbac('admin'), ctrl.deleteUser);

module.exports = router;