// POC is frontend-only; backend is a no-op so the manifest stays symmetric.
export function start(api) { return () => {}; }
if (typeof spindle !== 'undefined') start(spindle);
