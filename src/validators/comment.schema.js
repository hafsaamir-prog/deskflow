const { z } = require('zod');
const objectId = z.string().regex(/^[a-f\d]{24}$/i);

const addComment = z.object({
  params: z.object({ id: objectId }),
  body: z.object({ body: z.string().min(1) }),
});

module.exports = { addComment };