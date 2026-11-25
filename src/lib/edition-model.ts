// What the markdown pipeline hands the pages for one edition, besides its HTML. The pages build
// the front page's lists, the edition's table of contents and the topics' backlinks from this,
// never by parsing the HTML. docs/html.md describes the HTML and how each field is worked out.

/** The news sections, in the order an edition gives them. A section's number (§1–§4) is its place here. */
export const SECTIONS = ['Svět', 'Česko', 'Umělá inteligence', 'Informatika'] as const;
export type SectionName = (typeof SECTIONS)[number];

export interface StoryInfo {
  /** 1-based, in document order across the whole edition; shown as two digits, `01`. */
  n: number;
  /** The id of the story's `<h3>`, by headingIds() (src/lib/slug.ts). */
  id: string;
  /** The heading as plain text. */
  heading: string;
  section: SectionName;
  /** Reading time in whole minutes, at least 1. */
  minutes: number;
  /** Slugs of the topics the story links to, anywhere in it, each once, in order of first link. */
  topics: string[];
}

export interface SectionInfo {
  name: SectionName;
  /** 1–4: the section's place in SECTIONS, kept when an earlier section is missing. */
  no: number;
  /** The id of the section's `<h2>`. */
  id: string;
  stories: StoryInfo[];
}

/** One line of "Dnes v kostce". */
export interface KostceItem {
  /** The number of the story it points to. */
  n: number;
  /** That story's heading id. */
  id: string;
  /** The summary (the wikilink's alias) as inline HTML. */
  html: string;
}

export interface RenderedEdition {
  /** The news sections, one `<section class="section">` each (docs/html.md). Not the kostce. */
  html: string;
  kostce: KostceItem[];
  sections: SectionInfo[];
  /** Every story in order; the same objects as in `sections`. */
  stories: StoryInfo[];
  /** The sum of the stories' minutes. */
  minutes: number;
  /** Links to notes that don't exist, and the like; the build prints them and goes on. */
  warnings: string[];
}

export interface RenderedTopic {
  /** The topic's body: its paragraphs, then the Vývoj list (docs/html.md). */
  html: string;
  warnings: string[];
}
