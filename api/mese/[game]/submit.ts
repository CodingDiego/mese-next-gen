import { handler, allowMethods, parseBody, requireSession, routeParam, ok } from '../../../src/serverless/http';
import { submitMese } from '../../../src/serverless/services';
import { meseSubmitSchema } from '../../../src/serverless/validation';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  const session = requireSession(req);
  const body = parseBody(req, meseSubmitSchema);
  ok(res, { report: await submitMese(routeParam(req, 'game'), session.user, body) });
});
