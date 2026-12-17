const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

const createTicket = z.object({
  body: z.object({
    title: z.string().min(3),
    description: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    assignee: objectId.optional().nullable(),
  }),
});

const updateStatus = z.object({
  params: z.object({ id: objectId }),
  body: z.object({
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
  }),
});

const listTickets = z.object({
  query: z.object({
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    assignee: objectId.optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
});

module.exports = { createTicket, updateStatus, listTickets };