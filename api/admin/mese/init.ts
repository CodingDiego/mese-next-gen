import { handler, allowMethods, parseBody, requireAdmin, ok } from '../../../src/serverless/http';
import { initMese } from '../../../src/serverless/services';
import { meseInitSchema } from '../../../src/serverless/validation';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  requireAdmin(req);
  await initMese(parseBody(req, meseInitSchema));
  ok(res);
});
