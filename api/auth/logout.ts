import { handler, allowMethods, ok } from '../../src/serverless/http';
import { clearSessionCookie } from '../../src/serverless/session';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  clearSessionCookie(res);
  ok(res);
});
