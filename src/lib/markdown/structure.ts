import { headingIds } from '../slug';
import { type Child, type Element, isElement, type Root, textOf } from './hast';

// What the edition's and the topic's structure share: heading ids, the bold labels, and the data
// attributes the wikilinks carry until the structure has read them.

/**
 * Gives every heading its id by GitHub's rule, in document order (docs/html.md). The wikilink
 * plugin made the same ids from the same text, so a `[[#Heading]]` finds its heading.
 */
export function assignHeadingIds(root: Root): Root {
  const ids = headingIds();
  const walk = <N extends Root | Child>(node: N): N => {
    if (node.type !== 'element' && node.type !== 'root') return node;
    const children = node.children.map((child) => walk(child as Child));
    if (node.type === 'element' && /^h[1-6]$/.test(node.tagName)) {
      return { ...node, properties: { ...node.properties, id: ids(textOf(node).trim()) }, children } as N;
    }
    return { ...node, children } as N;
  };
  return walk(root);
}

/** The properties the pipeline's own steps pass along, which never reach the page. */
const PRIVATE = ['dataWiki', 'dataTopic', 'dataDate', 'dataNumber', 'dataBare', 'dataCredit'];

/**
 * A copy of the nodes without the pipeline's data attributes. A wikilink's address is written
 * back undecoded, `#česko` rather than `#%C4%8Desko`, as the ids it points to are written.
 */
export function clean<N extends Root | Child>(node: N): N {
  if (node.type !== 'element' && node.type !== 'root') return node;
  const children = node.children.map((child) => clean(child as Child));
  if (node.type === 'root') return { ...node, children } as N;
  const properties = Object.fromEntries(Object.entries(node.properties).filter(([key]) => !PRIVATE.includes(key)));
  const href = properties['href'];
  if (node.properties['dataWiki'] && typeof href === 'string') properties['href'] = safeDecode(href);
  return { ...node, properties, children } as N;
}

/** A percent-encoded address decoded, or as it is when it doesn't decode. */
export function safeDecode(value: string): string {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

/** Every element in a list of nodes and below them, in document order. */
export function descendants(nodes: readonly Child[]): Element[] {
  return nodes.flatMap((node) => (node.type === 'element' ? [node, ...descendants(node.children)] : []));
}

/**
 * A paragraph that starts with a bold label, `**Zdroje:** …`: the label and what follows it, the
 * leading space trimmed. A colon written after the bold (`**Zdroje**:`) is taken too.
 */
export function labelled(block: Element, labels: readonly string[]): { label: string; rest: Child[] } | undefined {
  if (!isElement(block, 'p')) return undefined;
  const [first, ...after] = block.children;
  if (!isElement(first, 'strong')) return undefined;
  const bold = textOf(first).trim();
  let rest = after;
  let name = bold.replace(/:$/, '').trim();
  if (!bold.endsWith(':')) {
    const next = after[0];
    if (next?.type !== 'text' || !next.value.startsWith(':')) return undefined;
    rest = [{ ...next, value: next.value.slice(1) }, ...after.slice(1)];
  }
  const label = labels.find((known) => known.toLowerCase() === name.toLowerCase());
  if (!label) return undefined;
  name = label;
  return { label: name, rest: trimStart(rest) };
}

/** The nodes with the whitespace at their start removed. */
export function trimStart(nodes: readonly Child[]): Child[] {
  const [first, ...rest] = nodes;
  if (first?.type !== 'text') return [...nodes];
  const value = first.value.trimStart();
  return value === '' ? trimStart(rest) : [{ ...first, value }, ...rest];
}

/** The nodes with the whitespace at their end removed. */
export function trimEnd(nodes: readonly Child[]): Child[] {
  const last = nodes.at(-1);
  if (last?.type !== 'text') return [...nodes];
  const value = last.value.trimEnd();
  return value === '' ? trimEnd(nodes.slice(0, -1)) : [...nodes.slice(0, -1), { ...last, value }];
}

/** Splits inline content at its ` · ` separators, each part trimmed; empty parts are left out. */
export function splitAtDots(nodes: readonly Child[]): Child[][] {
  const parts: Child[][] = [[]];
  for (const node of nodes) {
    if (node.type !== 'text' || !node.value.includes('·')) {
      parts.at(-1)!.push(node);
      continue;
    }
    node.value.split('·').forEach((piece, i) => {
      if (i > 0) parts.push([]);
      if (piece !== '') parts.at(-1)!.push({ type: 'text', value: piece });
    });
  }
  return parts.map((part) => trimEnd(trimStart(part))).filter((part) => part.length > 0);
}
