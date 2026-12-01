// What a new account said it is, kept until its profile exists (email verification can delay that).
export type Pending = { role: 'parent' | 'learner'; code: string };
const KEY = 'msj.signup';

export const pendingSignup = (): Pending | null => {
  try { const v = localStorage.getItem(KEY); return v ? (JSON.parse(v) as Pending) : null; } catch { return null; }
};
export const savePendingSignup = (p: Pending) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* fine */ } };
export const clearPendingSignup = () => { try { localStorage.removeItem(KEY); } catch { /* fine */ } };

// An invite link looks like https://your-app/?join=ABCD2345
export const codeFromUrl = (): string => {
  try { return (new URLSearchParams(window.location.search).get('join') ?? '').toUpperCase(); } catch { return ''; }
};
export const inviteLink = (code: string) => `${window.location.origin}/?join=${code}`;
export const prettyCode = (c: string) => (c.length === 8 ? `${c.slice(0, 4)} ${c.slice(4)}` : c);
