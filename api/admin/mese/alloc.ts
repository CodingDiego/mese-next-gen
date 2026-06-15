import { z } from 'zod';
import { handler, allowMethods, parseBody, requireAdmin, ok } from '../../../src/serverless/http';
import { allocMese } from '../../../src/serverless/services';
import { gameNameSchema, meseAllocSchema } from '../../../src/serverless/validation';

const schema = meseAllocSchema.extend({ game: gameNameSchema });

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  requireAdmin(req);
  const body = parseBody(req, schema);
  await allocMese(body.game, body.settings);
  ok(res);
});
