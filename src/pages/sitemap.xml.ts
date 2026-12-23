import type { APIRoute } from 'astro';
import { path } from '../data/site';
import { tracks, trackUrl } from '../data/tracks';

export const GET: APIRoute = ({ site }) => {
  const urls = [path('/'), ...tracks.map((t) => trackUrl(t.id)), path('/about/'), path('/contact/')];
  const body = urls.map((u) => `  <url><loc>${new URL(u, site).href}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
