import { handler, allowMethods, parseBody, ok } from '../../src/serverless/http';
import { loginSchema } from '../../src/serverless/validation';
import { createSession, setSessionCookie } from '../../src/serverless/session';
import { login } from '../../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  const body = parseBody(req, loginSchema);
  const result = await login(body.user, body.password);
  setSessionCookie(res, createSession(result.user, result.isAdmin));
  ok(res, result);
});
