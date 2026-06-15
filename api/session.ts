import { handler, allowMethods, ok } from '../src/serverless/http';
import { readSession } from '../src/serverless/session';

export default handler(async (req, res) => {
  allowMethods(req, ['GET']);
  const session = readSession(req);
  ok(res, {
    user: session?.user ?? null,
    isAdmin: session?.sudo ?? false,
  });
});
