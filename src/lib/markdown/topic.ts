import { shortDate, weekday } from './czech';
import { type Child, type Element, h, isElement, lines, prop, type Root, text, textOf } from './hast';
import { assignHeadingIds, clean, descendants, safeDecode } from './structure';

// A topic's body (docs/html.md, "A topic's body"): its paragraphs as they are, then the Vývoj list
// turned into a ledger of the editions that carried the story, as the front page's archive is.

const VYVOJ = 'Vývoj';

/** One line of Vývoj, `- 2026-11-22 · [[2026-11-22#Heading|summary]]`, as a ledger row. */
function ledgerRow(li: Element): Element {
  const link = descendants([li]).find((node) => isElement(node, 'a') && prop(node, 'dataWiki') === 'edition');
  const date = link && prop(link, 'dataDate');
  if (!link || !date) return h('li', {}, [text(textOf(li).trim())]);
  const number = prop(link, 'dataNumber');
  const summary = prop(link, 'dataBare') ? [text(number ? `vydání č. ${number}` : 'vydání')] : link.children;
  return h('li', {}, [
    h('a', { href: safeDecode(prop(link, 'href') ?? '') }, [
      h('span', { className: ['dt'] }, [text(shortDate(date))]),
      h('span', { className: ['dy'] }, [text(weekday(date))]),
      h('span', { className: ['d'] }, summary),
      ...(number ? [h('span', { className: ['no'] }, [text(`č.\u00a0${number}`)])] : []),
    ]),
  ]);
}

/** The structured topic body. `warn` hears of a topic without its Vývoj list. */
export function structureTopic(input: Root, warn: (message: string) => void): Root {
  const root = assignHeadingIds(input);
  let inVyvoj = false;
  let found = false;
  const children: Child[] = (root.children as Child[]).map((node) => {
    if (isElement(node, 'h2') || isElement(node, 'h1')) {
      inVyvoj = textOf(node).trim().toLowerCase() === VYVOJ.toLowerCase();
      found ||= inVyvoj;
      return node;
    }
    if (inVyvoj && (isElement(node, 'ul') || isElement(node, 'ol'))) {
      return h('ol', { className: ['ledger'] }, lines(node.children.filter((li): li is Element => isElement(li, 'li')).map(ledgerRow)));
    }
    return node;
  });
  if (!found) warn(`the topic has no "## ${VYVOJ}" list`);
  return clean({ ...root, children });
}
