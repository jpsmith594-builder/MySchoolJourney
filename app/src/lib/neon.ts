import { createClient } from '@neon/neon-js';
import { BetterAuthReactAdapter } from '@neon/neon-js/auth/react/adapters';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL as string | undefined;

export const configured = Boolean(authUrl && dataApiUrl);

// One client for sign-in and for queries. Once someone is signed in, their token is added to
// every query automatically, so the row level security rules in the database apply to them.
export const neon = createClient({
  auth: { adapter: BetterAuthReactAdapter(), url: authUrl ?? 'http://localhost/auth' },
  dataApi: { url: dataApiUrl ?? 'http://localhost/rest/v1' },
});
