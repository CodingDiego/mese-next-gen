import { z } from 'zod';
import { handler, allowMethods, parseBody, requireAdmin, ok } from '../../../src/serverless/http';
import { stopRtmese } from '../../../src/serverless/services';
import { gameNameSchema } from '../../../src/serverless/validation';

const schema = z.object({ game: gameNameSchema });

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  requireAdmin(req);
  const body = parseBody(req, schema);
  await stopRtmese(body.game);
  ok(res);
});
