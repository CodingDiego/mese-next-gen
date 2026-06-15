import { adminList } from '../../src/db/index';
import { handler, allowMethods, requireAdmin, ok } from '../../src/serverless/http';

export default handler(async (req, res) => {
  allowMethods(req, ['GET']);
  requireAdmin(req);
  ok(res, await adminList());
});
