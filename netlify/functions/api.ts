import serverless from 'serverless-http';
import { app } from '../../server.ts';

const baseHandler = serverless(app);

export const handler = async (
  event: Record<string, unknown>,
  context: Record<string, unknown>
) => {
  const response = (await baseHandler(event, context)) as {
    statusCode?: number;
    headers?: Record<string, string | number | boolean>;
  };

  if (response && typeof response === 'object') {
    response.headers = {
      ...(response.headers || {}),
      'X-Cash-Api': '1',
      'X-Cash-Runtime': 'netlify',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    };
  }

  return response;
};
