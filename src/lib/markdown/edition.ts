import { hastToHtml } from 'satteri';
import { ART } from '../art';
import { type KostceItem, type RenderedEdition, type SectionInfo, SECTIONS, type SectionName, type StoryInfo } from '../edition-model';
import { shortDate, storyCount } from './czech';
import { type Child, type Element, h, isBlank, isElement, lines, prop, type Root, text, textOf } from './hast';
import { figureKind } from './media';
import { assignHeadingIds, clean, descendants, labelled, safeDecode, splitAtDots } from './structure';

// An edition's body, turned into draft B's markup (docs/html.md, "The news sections" and "A
// story"): each `## Section` a <section>, each `### story` an <article> numbered across the
// edition, the bold labels turned into labelled blocks, Zdroje and Souvisí into the story's
// footer, the Protiargumenty callout into its panel. "Dnes v kostce" leaves the HTML and comes
// back as data, with the sections, the stories and their reading times.

/** Everything about an edition but its HTML: what `editionData()` hands the pages. */
export type EditionData = Omit<RenderedEdition, 'html'>;

const KOSTCE = 'Dnes v kostce';
const LABELS = ['Ve zkratce', 'Proč na tom záleží', 'Co bude dál', 'Zdroje', 'Souvisí'] as const;
/** Reading speed, in words a minute. */
const WORDS_A_MINUTE = 200;

interface Draft {
  heading: Element;
  section: SectionName;
  blocks: Element[];
}

/** Counts the words of some text: runs of characters with a letter or a digit among them. */
export function countWords(value: string): number {
  return value.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Reading time in whole minutes, rounded up, at least one. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.ceil(words / WORDS_A_MINUTE));
}

/** The structured edition and its data. `warn` hears of everything that doesn't fit the contract. */
export function structureEdition(input: Root, warn: (message: string) => void): { root: Root; data: EditionData } {
  const root = assignHeadingIds(input);
  const kostceBlocks: Element[] = [];
  const sections: { name: SectionName; heading: Element; stories: Draft[] }[] = [];
  let mode: 'start' | 'kostce' | 'section' | 'unknown' = 'start';

  for (const block of root.children) {
    if (isBlank(block)) continue;
    if (!isElement(block)) {
      warn(`text outside any story is left out: ${textOf(block).trim().slice(0, 60)}`);
      continue;
    }
    const section = sections.at(-1);
    if (block.tagName === 'h2') {
      const name = textOf(block).trim();
      if (name.toLowerCase() === KOSTCE.toLowerCase()) {
        mode = 'kostce';
      } else if ((SECTIONS as readonly string[]).includes(name)) {
        const known = name as SectionName;
        if (sections.some((earlier) => earlier.name === known)) warn(`the section "${name}" appears twice`);
        else if (sections.some((earlier) => SECTIONS.indexOf(earlier.name) > SECTIONS.indexOf(known)))
          warn(`the section "${name}" is out of order; the order is ${SECTIONS.join(', ')}`);
        sections.push({ name: known, heading: block, stories: [] });
        mode = 'section';
      } else {
        warn(`"## ${name}" is not a section (${SECTIONS.join(', ')}); it is left out with all it holds`);
        mode = 'unknown';
      }
    } else if (mode === 'kostce') {
      kostceBlocks.push(block);
    } else if (mode === 'section' && section) {
      if (block.tagName === 'h3') section.stories.push({ heading: block, section: section.name, blocks: [] });
      else if (section.stories.length > 0) section.stories.at(-1)!.blocks.push(block);
      else warn(`"${textOf(block).trim().slice(0, 60)}" stands in "${section.name}" before its first story; it is left out`);
    } else if (mode === 'start') {
      warn(`"${textOf(block).trim().slice(0, 60)}" stands before the first section; it is left out`);
    }
  }

  let n = 0;
  const infos: SectionInfo[] = [];
  const html: Element[] = [];
  for (const section of sections) {
    const no = SECTIONS.indexOf(section.name) + 1;
    const id = prop(section.heading, 'id') ?? '';
    const built = section.stories.map((draft) => buildStory(draft, ++n, warn));
    if (built.length === 0) warn(`the section "${section.name}" has no stories`);
    infos.push({ name: section.name, no, id, stories: built.map((story) => story.info) });
    html.push(
      h('section', { className: ['section'], ariaLabelledby: id }, lines([
        h('div', { className: ['sec-head'] }, [
          h('h2', { id }, [h('span', { className: ['no'] }, [text(`§${no}`)]), ...section.heading.children]),
          h('span', { className: ['count'] }, [text(storyCount(built.length))]),
        ]),
        h('div', { className: ['strip', 'divider'] }, [h('div', { className: ['braille'], ariaHidden: 'true' }, [text(ART.wave.join('\n'))])]),
        ...built.map((story) => story.article),
      ])),
    );
  }

  const stories = infos.flatMap((section) => section.stories);
  return {
    root: clean({ type: 'root', children: lines(html) }),
    data: {
      kostce: kostce(kostceBlocks, stories, warn),
      sections: infos,
      stories,
      minutes: stories.reduce((sum, story) => sum + story.minutes, 0),
      warnings: [],
    },
  };
}

/** The lines of "Dnes v kostce", each pointing at a story of this edition. */
function kostce(blocks: Element[], stories: StoryInfo[], warn: (message: string) => void): KostceItem[] {
  const items = blocks.filter((block) => isElement(block, 'ul') || isElement(block, 'ol')).flatMap((list) => list.children.filter((li) => isElement(li, 'li')));
  return items.flatMap((li) => {
    const link = descendants([li]).find((node) => isElement(node, 'a') && (prop(node, 'href') ?? '').startsWith('#'));
    const id = link ? safeDecode((prop(link, 'href') ?? '').slice(1)) : '';
    const story = stories.find((candidate) => candidate.id === id);
    if (!link || !story) {
      warn(`the "${KOSTCE}" line "${textOf(li).trim().slice(0, 60)}" names no story of this edition; it is left out`);
      return [];
    }
    return [{ n: story.n, id: story.id, html: hastToHtml(clean({ type: 'root', children: link.children }) as never) }];
  });
}

/** One story's <article> and its data. */
function buildStory(draft: Draft, n: number, warn: (message: string) => void): { article: Element; info: StoryInfo } {
  const id = prop(draft.heading, 'id') ?? '';
  const headingText = textOf(draft.heading).trim();
  const problem = (message: string) => warn(`the story "${headingText}" ${message}`);

  // The parts in the order the markdown has them; the figures and the footer are placed after.
  const flow: Element[] = [];
  let tldr: Element | undefined;
  let firstParagraph: Element | undefined;
  let image: Element | undefined;
  let video: Element | undefined;
  let sources: Element | undefined;
  let related: Element | undefined;
  let words = 0;
  const seen = new Set<string>();

  for (const block of draft.blocks) {
    const media = figureKind(block);
    if (media === 'image') {
      if (image) problem('has more than one image; the first is kept');
      image ??= block;
      continue;
    }
    if (media === 'video') {
      if (video) problem('has more than one video; the first is kept');
      video ??= block;
      continue;
    }
    if (isElement(block, 'aside')) {
      // The Protiargumenty panel (callout.ts) gets its heading here, where the story's id is known.
      const panel = h('aside', { ...block.properties, ariaLabelledby: `${id}-pa` }, lines([
        h('h4', { id: `${id}-pa` }, [text('Protiargumenty')]),
        ...block.children.filter((child): child is Element => isElement(child)),
      ]));
      words += countWords(textOf({ ...panel, children: panel.children.filter((child) => !isElement(child, 'h4') && !(isElement(child, 'p'))) }));
      flow.push(panel);
      continue;
    }
    const label = labelled(block, LABELS);
    if (label) seen.add(label.label);
    switch (label?.label) {
      case 'Ve zkratce':
        tldr = h('p', { className: ['tldr'] }, [h('span', { className: ['lbl'] }, [text('Ve zkratce')]), ...label.rest]);
        words += countWords(textOf(h('p', {}, label.rest)));
        flow.push(tldr);
        break;
      case 'Proč na tom záleží':
      case 'Co bude dál':
        flow.push(h('h4', { className: ['lbl'] }, [text(label.label)]), h('p', {}, label.rest));
        words += countWords(textOf(h('p', {}, label.rest)));
        break;
      case 'Zdroje': {
        const links = label.rest.filter((node): node is Element => isElement(node, 'a'));
        if (links.length < 2) problem('has fewer than two sources');
        sources = footRow('Zdroje', links.map((link) => h('li', {}, [link])));
        break;
      }
      case 'Souvisí':
        related = footRow('Souvisí', splitAtDots(label.rest).map(relatedItem));
        break;
      default:
        firstParagraph ??= isElement(block, 'p') ? block : undefined;
        words += countWords(textOf(block));
        flow.push(block);
    }
  }
  if (!seen.has('Ve zkratce')) problem('has no "**Ve zkratce:**" line');
  if (!seen.has('Proč na tom záleží')) problem('has no "**Proč na tom záleží:**" paragraph');
  if (!seen.has('Zdroje')) problem('has no "**Zdroje:**" line');

  // An image goes right after the Ve zkratce line, a video right after the first paragraph.
  if (image) flow.splice(tldr ? flow.indexOf(tldr) + 1 : 0, 0, image);
  if (video) flow.splice(firstParagraph ? flow.indexOf(firstParagraph) + 1 : image ? flow.indexOf(image) + 1 : tldr ? flow.indexOf(tldr) + 1 : 0, 0, video);

  const minutes = readingMinutes(words);
  const topics = [...new Set(descendants(draft.blocks).filter((node) => prop(node, 'dataWiki') === 'topic').map((node) => prop(node, 'dataTopic') ?? ''))].filter(Boolean);
  const foot = [sources, related].filter((row): row is Element => row !== undefined);

  const article = h('article', { className: ['story'], ariaLabelledby: id }, lines([
    h('p', { className: ['story-meta'] }, [
      h('span', { className: ['n'] }, [text(String(n).padStart(2, '0'))]),
      h('span', { className: ['tag'] }, [text(draft.section)]),
      h('span', {}, [text(`${minutes} min čtení`)]),
    ]),
    draft.heading,
    ...flow,
    ...(foot.length > 0 ? [h('footer', { className: ['story-foot'] }, lines(foot))] : []),
  ]));
  return { article, info: { n, id, heading: headingText, section: draft.section, minutes, topics } };
}

/** A row of the story's footer: its label and a list. */
function footRow(label: string, items: Element[]): Element {
  return h('div', {}, [h('span', { className: ['lbl'] }, [text(label)]), h('ul', {}, lines(items))]);
}

/** One wikilink of Souvisí: a topic, an earlier edition or story, or the plain text of a missing note. */
function relatedItem(part: Child[]): Element {
  const link = part.length === 1 && isElement(part[0], 'a') ? part[0] : undefined;
  const kind = link && prop(link, 'dataWiki');
  if (!link || !kind) return h('li', {}, part);
  const href = safeDecode(prop(link, 'href') ?? '');
  if (kind === 'topic') return h('li', {}, [h('a', { className: ['topic'], href }, link.children)]);
  const date = prop(link, 'dataDate') ?? '';
  const number = prop(link, 'dataNumber');
  const when = `↳ ${shortDate(date)}: `;
  const label = prop(link, 'dataBare') ? [text(`${when}${number ? `vydání č. ${number}` : 'vydání'}`)] : [text(when), ...link.children];
  return h('li', { className: ['earlier'] }, [h('a', { href }, label)]);
}
