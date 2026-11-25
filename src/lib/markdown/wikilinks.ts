import { defineMdastPlugin, type MdastNode, type PluginFactoryContext } from 'satteri';
import { headingIds } from '../slug';
import { newsContext, type NewsContext, type PipelineOptions } from './context';
import { findHeading, headingTexts, type Heading } from './vault';

// Obsidian's wikilinks, resolved against the vault (docs/content.md, "Wikilinks"). Sätteri parses
// `[[target|alias]]` into an ordinary link whose url is the target as written; this plugin tells it
// from a markdown link by its source, which starts with `[[`, and points it at the page the note
// has on the site. A link to a note that doesn't exist becomes its plain text, with a warning.
//
// The link keeps what later steps need as data attributes, which the note's structure plugin
// (edition.ts, topic.ts) reads and then removes: `data-wiki` (topic or edition), `data-topic`
// (the topic's slug), `data-date` and `data-number` (an edition's) and `data-bare` (no alias and no
// heading: the link names the edition alone).

export interface Wikilink {
  /** The note's name as written; empty for `[[#Heading]]`, a heading on the same page. */
  note: string;
  heading?: string;
  alias?: string;
}

/** Splits `[[note#heading|alias]]` into its parts. */
export function parseWikilink(source: string): Wikilink {
  const inner = source.replace(/^!?\[\[/, '').replace(/\]\]$/, '');
  const bar = inner.indexOf('|');
  const target = bar < 0 ? inner : inner.slice(0, bar);
  const alias = bar < 0 ? undefined : inner.slice(bar + 1).trim();
  const hash = target.indexOf('#');
  const note = (hash < 0 ? target : target.slice(0, hash)).trim();
  // Obsidian's [[Note#Heading#Subheading]] names the last heading of the path.
  const heading = hash < 0 ? undefined : target.slice(hash + 1).split('#').pop()!.trim();
  return { note, ...(heading ? { heading } : {}), ...(alias ? { alias } : {}) };
}

export type Resolution =
  | { kind: 'topic'; href: string; slug: string; label: string }
  | { kind: 'edition'; href: string; date: string; number: number | undefined; label: string; bare: boolean }
  | { kind: 'missing'; label: string };

export interface Here {
  kind: NewsContext['kind'];
  /** The note being rendered: its date or topic name. */
  name: string;
  /** Its own headings, for `[[#Heading]]`. */
  headings: readonly Heading[];
}

/**
 * Where a wikilink goes, and the text it shows when it has no alias: the heading it names, else
 * the note's name. Problems are handed to `warn`; the link still resolves as far as it can.
 */
export function resolveWikilink(
  link: Wikilink,
  { vault, base, here, warn }: { vault: NewsContext['vault']; base: string; here: Here; warn: (message: string) => void },
): Resolution {
  const written = `[[${link.note}${link.heading ? `#${link.heading}` : ''}]]`;
  const samePage = link.note === '';
  const name = samePage ? here.name : link.note;

  const edition = /^\d{4}-\d{2}-\d{2}$/.test(name) ? vault.editions.get(name) : undefined;
  const topic = edition ? undefined : vault.topics.get(name.toLowerCase());
  const onThisPage = samePage || (here.kind === 'edition' && edition?.date === here.name) || (here.kind === 'topic' && topic?.name === here.name);

  if (!edition && !topic && !(samePage && here.kind !== 'other')) {
    warn(`${written} links to a note that does not exist; it is shown as plain text`);
    return { kind: 'missing', label: link.alias ?? (link.heading ? `${name} › ${link.heading}` : name) };
  }

  const headings = onThisPage ? here.headings : (edition ?? topic)!.headings;
  let found: Heading | undefined;
  if (link.heading) {
    found = findHeading(headings, link.heading);
    if (!found) warn(`${written}: no heading "${link.heading}" in that note; the link goes to the note`);
  }
  const fragment = found ? `#${found.id}` : '';

  if (topic || (samePage && here.kind === 'topic')) {
    const topicName = topic?.name ?? here.name;
    const slug = topic?.slug ?? '';
    const href = samePage ? fragment || '#' : `${base}temata/${slug}/${fragment}`;
    return { kind: 'topic', href, slug, label: found?.text ?? topicName };
  }
  const date = edition?.date ?? here.name;
  const href = samePage ? fragment || '#' : `${base}vydani/${date}/${fragment}`;
  return { kind: 'edition', href, date, number: edition?.number, label: found?.text ?? date, bare: !link.alias && !found };
}

/** The data attributes a resolved link carries to the structure plugins. */
function linkData(resolution: Exclude<Resolution, { kind: 'missing' }>): Record<string, unknown> {
  if (resolution.kind === 'topic') return { className: ['wikilink'], dataWiki: 'topic', dataTopic: resolution.slug };
  return {
    className: ['wikilink'],
    dataWiki: 'edition',
    dataDate: resolution.date,
    ...(resolution.number ? { dataNumber: String(resolution.number) } : {}),
    ...(resolution.bare ? { dataBare: 'true' } : {}),
  };
}

type Positioned = { position?: { start: { offset?: number | undefined }; end: { offset?: number | undefined } } | undefined };

/** The markdown a node was parsed from. */
function sourceOf(node: Positioned, source: string): string {
  const { start, end } = node.position ?? { start: {}, end: {} };
  return start.offset === undefined || end.offset === undefined ? '' : source.slice(start.offset, end.offset);
}

/** The mdast plugin: one per render, so it can learn the note's own headings first. */
export function wikilinkPlugin(options: PipelineOptions) {
  return ({ fileURL, data }: PluginFactoryContext) => {
    const context = newsContext(data, fileURL, options);
    let here: Here = { kind: context.kind, name: context.name, headings: [] };

    return defineMdastPlugin({
      name: 'wikilinks',
      options: { position: true },
      before(root) {
        // The ids the page will give its headings, made by the same rule from the same text.
        const ids = headingIds();
        here = { ...here, headings: headingTexts(root as MdastNode).map((text) => ({ text, id: ids(text) })) };
      },
      link(node, ctx) {
        const source = sourceOf(node, ctx.source);
        if (!source.startsWith('[[')) return;
        const link = parseWikilink(source);
        const resolution = resolveWikilink(link, { vault: context.vault, base: context.base, here, warn: context.warn });
        // With an alias, the link keeps the alias as Sätteri parsed it, markup and all.
        const children = link.alias ? [...node.children] : [{ type: 'text' as const, value: resolution.label }];
        if (resolution.kind === 'missing') {
          ctx.replaceNode(node, children);
          return;
        }
        ctx.replaceNode(node, {
          type: 'link',
          url: resolution.href,
          title: null,
          children,
          data: { hProperties: linkData(resolution) },
        });
      },
      image(node, ctx) {
        if (!sourceOf(node, ctx.source).startsWith('![[')) return;
        context.warn(`embeds are not supported; ${sourceOf(node, ctx.source)} is left out`);
        ctx.removeNode(node);
      },
    });
  };
}
