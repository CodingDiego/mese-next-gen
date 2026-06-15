import { handler, allowMethods, requireSession, routeParam, ok } from '../../../src/serverless/http';
import { getMeseReport } from '../../../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['GET']);
  const session = requireSession(req);
  ok(res, { report: await getMeseReport(routeParam(req, 'game'), session.user) });
});
