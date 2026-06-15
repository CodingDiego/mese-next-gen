import { handler, allowMethods, requireAdmin, routeParam, ok } from '../../../../src/serverless/http';
import { getRtmeseReport } from '../../../../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['GET']);
  requireAdmin(req);
  ok(res, { report: await getRtmeseReport(routeParam(req, 'game')) });
});
