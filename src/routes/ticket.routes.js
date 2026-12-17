const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/ticket.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createTicket, updateStatus, listTickets } = require('../validators/ticket.schema');

router.get('/', auth, rbac('admin', 'agent', 'customer'), validate(listTickets), ctrl.list);
router.post('/', auth, rbac('admin', 'agent', 'customer'), validate(createTicket), ctrl.create);
router.get('/stats', auth, rbac('admin', 'agent'), ctrl.stats);
router.get('/:id', auth, rbac('admin', 'agent', 'customer'), ctrl.getOne);
router.patch(
  '/:id/status',
  auth,
  rbac('admin', 'agent'),
  validate(updateStatus),
  ctrl.updateStatus
);

module.exports = router;