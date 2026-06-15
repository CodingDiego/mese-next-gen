import { z } from 'zod';
import { addMessage, listMessages } from '../src/db/index';
import { handler, allowMethods, parseBody, requireAdmin, requireSession, ok } from '../src/serverless/http';
import { messageSchema } from '../src/serverless/validation';

const querySchema = z.object({
  after: z.coerce.number().int().min(0).default(0),
});

export default handler(async (req, res) => {
  if (req.method === 'GET') {
    requireSession(req);
    const query = querySchema.parse(req.query);
    ok(res, { messages: await listMessages(query.after) });
    return;
  }

  allowMethods(req, ['POST']);
  requireAdmin(req);
  const body = parseBody(req, messageSchema);
  ok(res, { message: await addMessage(body.message) });
});
