import { handler, allowMethods, parseBody, requireAdmin, ok } from '../../../src/serverless/http';
import { initRtmese } from '../../../src/serverless/services';
import { rtmeseInitSchema } from '../../../src/serverless/validation';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  requireAdmin(req);
  await initRtmese(parseBody(req, rtmeseInitSchema));
  ok(res);
});
