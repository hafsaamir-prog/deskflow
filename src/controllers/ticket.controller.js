const ticketService = require('../services/ticket.service');
const cache = require('../services/cache.service');
const env = require('../config/env');

async function create(req, res, next) {
  try {
    const ticket = await ticketService.createTicket(req.user, req.validated.body);
    res.status(201).json(ticketService.sanitize(ticket));
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const key = cache.ticketListKey(req.user.tenantId, req.query);
    const cached = await cache.get(key);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(JSON.parse(cached));
    }
    const result = await ticketService.listTickets(req.user, req.query);
    await cache.set(key, JSON.stringify(result));
    res.setHeader('X-Cache', 'MISS');
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const ticket = await ticketService.getTicket(req.user, req.params.id);
    res.json(ticket);
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const ticket = await ticketService.updateStatus(
      req.user,
      req.params.id,
      req.validated.body.status
    );
    res.json(ticket);
  } catch (err) {
    next(err);
  }
}

async function stats(req, res, next) {
  try {
    const key = cache.statsKey(req.user.tenantId);
    const cached = await cache.get(key);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(JSON.parse(cached));
    }
    const s = await ticketService.getStats(req.user);
    await cache.set(key, JSON.stringify(s));
    res.setHeader('X-Cache', 'MISS');
    res.json(s);
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, getOne, updateStatus, stats };