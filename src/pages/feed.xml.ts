// The RSS feed at /feed.xml: every edition, the newest first, with its title, description, address
// and the time it came out (6:00 in Prague). The addresses carry the base path.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { newestFirst, publishedAt } from '../lib/editions';
import { rss } from '../lib/feed';
import { DESCRIPTION, NAME, editionPath, link } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('astro.config.mjs must name the site, for the feed’s absolute addresses');
  const absolute = (path: string) => new URL(link(path), site).href;
  const editions = newestFirst(await getCollection('vydani'));
  const body = rss({
    title: NAME,
    description: DESCRIPTION,
    link: absolute('/'),
    self: absolute('/feed.xml'),
    items: editions.map((edition) => ({
      title: edition.data.title,
      link: absolute(editionPath(edition.id)),
      description: edition.data.description,
      date: publishedAt(edition.id),
      tags: edition.data.tags,
    })),
  });
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
