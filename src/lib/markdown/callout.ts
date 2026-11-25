import { defineMdastPlugin, type MdastNode } from 'satteri';

// The Protiargumenty panel, written as an Obsidian callout (docs/content.md):
//
//   > [!protiargumenty] Jak to vidí ti, kdo nesouhlasí
//   > - **Jana Lorenzová (ekonomka, Lorem institut):** argument. ([Lorem Deník](https://…))
//
// becomes an <aside class="counter"> holding the title as <p class="why"> and the list, each voice
// split into <span class="who"> and <span class="role">. The panel's heading, whose id depends on
// the story it sits in, is added by the edition's structure (edition.ts). Any other callout type
// is left a plain quotation.

const MARKER = /^\[!protiargumenty\][+-]?[ \t]*/i;

/** The title written when a callout has none: the one the writing skill always writes. */
export const COUNTER_TITLE = 'Jak to vidí ti, kdo nesouhlasí';

type Node = MdastNode & { children?: MdastNode[]; data?: Record<string, unknown> };

const span = (type: 'strong' | 'emphasis', className: string, value: string): MdastNode =>
  ({ type, data: { hName: 'span', hProperties: { className: [className] } }, children: [{ type: 'text', value }] }) as MdastNode;

/** `**Name (role):** rest` → who, role and `: rest`. A paragraph that doesn't start so is kept. */
export function splitVoice(children: readonly MdastNode[]): MdastNode[] {
  const [first, next, ...rest] = children as Node[];
  if (first?.type !== 'strong' || first.children?.length !== 1 || first.children[0]!.type !== 'text') return [...children];
  const label = (first.children[0] as { value: string }).value.trim();
  if (!label.endsWith(':')) return [...children];
  const name = label.slice(0, -1).trim();
  const open = name.endsWith(')') ? name.lastIndexOf(' (') : -1;
  const who = open < 0 ? name : name.slice(0, open);
  const role = open < 0 ? undefined : name.slice(open + 1);
  // The colon moves out of the bold, to follow the name and the role.
  const after: MdastNode[] =
    next?.type === 'text'
      ? [{ type: 'text', value: `:${(next as { value: string }).value}` } as MdastNode, ...rest]
      : [{ type: 'text', value: ':' } as MdastNode, ...(next ? [next] : []), ...rest];
  return [span('strong', 'who', who), ...(role ? [{ type: 'text', value: ' ' } as MdastNode, span('emphasis', 'role', role)] : []), ...after];
}

/** A list item's voice split, whether the list is tight or loose. */
function voice(item: Node): MdastNode {
  const [paragraph, ...rest] = item.children ?? [];
  if (paragraph?.type !== 'paragraph') return item;
  return { ...item, children: [{ ...paragraph, children: splitVoice((paragraph as Node).children ?? []) }, ...rest] } as MdastNode;
}

export const calloutPlugin = defineMdastPlugin({
  name: 'protiargumenty',
  blockquote(node, ctx) {
    const [opening, ...body] = node.children as Node[];
    if (opening?.type !== 'paragraph') return;
    const [first, ...inline] = opening.children ?? [];
    if (first?.type !== 'text') return;
    const value = (first as { value: string }).value;
    const match = MARKER.exec(value);
    if (!match) return;

    // The title is the rest of the marker's line; anything after it on further lines is body.
    const line = value.slice(match[0].length);
    const end = line.indexOf('\n');
    const title = (end < 0 ? line : line.slice(0, end)).trim() || COUNTER_TITLE;
    const more = end < 0 ? inline : [{ type: 'text', value: line.slice(end + 1) } as MdastNode, ...inline];
    const why = { type: 'paragraph', data: { hProperties: { className: ['why'] } }, children: [{ type: 'text', value: title }] };
    const rest = more.length > 0 ? [{ type: 'paragraph', children: more }, ...body] : body;

    ctx.replaceNode(node, {
      type: 'blockquote',
      data: { hName: 'aside', hProperties: { className: ['counter'] } },
      children: [
        why,
        ...rest.map((child) =>
          child.type === 'list' ? { ...child, children: (child as Node).children!.map((item) => voice(item as Node)) } : child,
        ),
      ],
    } as MdastNode);
  },
});
