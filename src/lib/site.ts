/**
 * The public origin, for absolute links in emails and social cards. Taken from
 * config, never from the request's Host header, so a forged header can't put
 * someone else's domain into an email we send.
 */
export function siteUrl(): URL {
  if (process.env.SITE_URL) return new URL(process.env.SITE_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return new URL("http://localhost:3000");
}

export function reportUrl(id: string): string {
  return new URL(`/r/${id}`, siteUrl()).toString();
}
