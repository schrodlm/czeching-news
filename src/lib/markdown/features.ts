import type { Features } from 'satteri';

// The markdown the vault is written in, for every parse: the pages' and the vault index's, so a
// heading reads the same to both and a wikilink finds its id.
export const FEATURES: Features = {
  // GFM, as Obsidian has it.
  gfm: true,
  // [[Note]], [[Note#Heading]], [[Note|alias]]: parsed as links, which the wikilink plugin resolves.
  wikilinks: true,
  // The writing skill already writes Czech typography („“, –, …). Smart punctuation would only
  // turn a `--` into a dash, and a heading so changed would no longer match the wikilinks to it.
  smartPunctuation: false,
};
