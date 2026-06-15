import { handler, allowMethods, parseBody, requireSession, ok } from '../../src/serverless/http';
import { passwordSchema } from '../../src/serverless/validation';
import { changePassword } from '../../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  const session = requireSession(req);
  const body = parseBody(req, passwordSchema);
  await changePassword(session.user, body.password, body.newPassword);
  ok(res);
});
