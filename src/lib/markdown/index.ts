import { defineHastPlugin, type HastPluginList, type MdastPluginList, type PluginFactoryContext } from 'satteri';
import { calloutPlugin } from './callout';
import { newsContext, type PipelineOptions } from './context';
import { structureEdition } from './edition';
import { FEATURES } from './features';
import { EDITION_DATA } from './keys';
import type { Root } from './hast';
import { figurePlugin, rawHtmlPlugin } from './media';
import { clean } from './structure';
import { structureTopic } from './topic';
import { wikilinkPlugin } from './wikilinks';

// The markdown pipeline: how a note of the vault becomes the HTML of docs/html.md. It runs in
// Sätteri, Astro's markdown processor, as the personal site's does; its mdast plugins are what
// remark plugins are to unified, its hast plugins what rehype plugins are. astro.config.mjs hands
// it to `satteri()`, so `render(entry)` gives the finished HTML, and the edition's data rides along
// in `remarkPluginFrontmatter.edition` for `editionData()` (data.ts).

export type { PipelineOptions } from './context';
export type { EditionData } from './edition';

/** Turns the note's body into its structure: an edition's sections and stories, a topic's ledger. */
function notePlugin(options: PipelineOptions) {
  return ({ fileURL, data }: PluginFactoryContext) => {
    const context = newsContext(data, fileURL, options);
    return defineHastPlugin({
      name: 'note-structure',
      after(root, ctx) {
        const tree = root as unknown as Root;
        if (context.kind === 'edition') {
          const edition = structureEdition(tree, context.warn);
          ctx.replaceNode(root, edition.root as never);
          edition.data.warnings = context.warnings;
          data[EDITION_DATA] = edition.data;
          // Astro returns its render's front matter as `remarkPluginFrontmatter`.
          const astro = data['astro'] as { frontmatter?: Record<string, unknown> } | undefined;
          if (astro?.frontmatter) astro.frontmatter[EDITION_DATA] = edition.data;
        } else if (context.kind === 'topic') {
          ctx.replaceNode(root, structureTopic(tree, context.warn) as never);
        } else {
          ctx.replaceNode(root, clean(tree) as never);
        }
        for (const warning of context.warnings) context.report(warning);
      },
    });
  };
}

/** Links to other sites open in the same tab, and don't hand the other site this window. */
export const externalLinkPlugin = defineHastPlugin({
  name: 'external-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      const href = node.properties['href'];
      if (typeof href === 'string' && /^https?:\/\//i.test(href)) ctx.setProperty(node, 'rel', 'noopener');
    },
  },
});

/** Everything `satteri()` takes, for astro.config.mjs and for the tests. */
export function newsMarkdown(options: PipelineOptions): {
  features: typeof FEATURES;
  mdastPlugins: MdastPluginList;
  hastPlugins: HastPluginList;
} {
  return {
    features: FEATURES,
    mdastPlugins: [
      // First, the HTML is sorted out: a YouTube iframe kept, anything else dropped.
      rawHtmlPlugin(options),
      calloutPlugin,
      wikilinkPlugin(options),
    ],
    hastPlugins: [
      figurePlugin,
      // Gives the headings their ids, then builds the note's structure around them.
      notePlugin(options),
      externalLinkPlugin,
    ],
  };
}

