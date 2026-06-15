import { handler, allowMethods, parseBody, requireAdmin, ok } from '../../../src/serverless/http';
import { scheduleRtmese } from '../../../src/serverless/services';
import { gameNameSchema, rtmeseScheduleSchema } from '../../../src/serverless/validation';

const schema = rtmeseScheduleSchema.extend({ game: gameNameSchema });

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  requireAdmin(req);
  const body = parseBody(req, schema);
  await scheduleRtmese(body.game, body.delay);
  ok(res);
});
