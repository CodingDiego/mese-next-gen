import { handler, allowMethods, requireSession, ok } from '../src/serverless/http';
import { listPlayerGames } from '../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['GET']);
  const session = requireSession(req);
  ok(res, { subscribes: await listPlayerGames(session.user) });
});
