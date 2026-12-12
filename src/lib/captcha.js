export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

// The security check is only shown when a site key is configured.
export const turnstileEnabled = Boolean(TURNSTILE_SITE_KEY);
