import { handler, allowMethods, parseBody, requireSession, ok } from '../src/serverless/http';
import { subscriptionSchema } from '../src/serverless/validation';
import { setSubscription } from '../src/serverless/services';

export default handler(async (req, res) => {
  allowMethods(req, ['POST']);
  const session = requireSession(req);
  const body = parseBody(req, subscriptionSchema);
  ok(res, { subscribes: await setSubscription(session.user, body.game, body.enabled) });
});
