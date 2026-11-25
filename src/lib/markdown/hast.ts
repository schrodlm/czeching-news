import type { HastNode } from 'satteri';

// A few words for building and reading the HTML trees the markdown plugins work on (the same as
// the personal site's src/lib/markdown/hast.ts, plus what the edition's structure needs).

export type Root = Extract<HastNode, { type: 'root' }>;
export type Element = Extract<HastNode, { type: 'element' }>;
export type Child = Element['children'][number];
export type Properties = Element['properties'];

export function h(tagName: string, properties: Properties = {}, children: Child[] = []): Element {
  return { type: 'element', tagName, properties, children };
}

export function text(value: string): Child {
  return { type: 'text', value };
}

/** Whether a node is an element, and of the tag name given. */
export function isElement<T extends string = string>(node: HastNode | undefined, tagName?: T): node is Element & { tagName: T } {
  return node?.type === 'element' && (tagName === undefined || node.tagName === tagName);
}

/** The element children of a node, skipping the whitespace between them. */
export function elements(node: Element | Root): Element[] {
  return (node.children as Child[]).filter((child): child is Element => child.type === 'element');
}

/** Whether a node is only whitespace: the line breaks the tree keeps between blocks. */
export function isBlank(node: HastNode): boolean {
  return node.type === 'text' && node.value.trim() === '';
}

/** The text of a node and everything in it, as the reader sees it. */
export function textOf(node: HastNode): string {
  if (node.type === 'text') return node.value;
  if ('children' in node) return node.children.map((child) => textOf(child as HastNode)).join('');
  return '';
}

/** A string property of an element, or undefined. */
export function prop(node: Element, name: string): string | undefined {
  const value = node.properties[name];
  return typeof value === 'string' ? value : undefined;
}

/** Block children joined by line breaks, as the markdown's own HTML has them, so the page source reads well. */
export function lines(children: Child[]): Child[] {
  return children.flatMap((child, i) => (i === 0 ? [text('\n'), child, text('\n')] : [child, text('\n')]));
}
