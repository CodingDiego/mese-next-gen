import { handler, allowMethods, parseBody, requireSession, routeParam, ok } from '../../../src/serverless/http';
import { submitRtmese } from '../../../src/serverless/services';
import { rtmeseSubmitSchema } from '../../../src/serverless/validation';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  const session = requireSession(req);
  const body = parseBody(req, rtmeseSubmitSchema);
  await submitRtmese(routeParam(req, 'game'), session.user, body);
  ok(res);
});
