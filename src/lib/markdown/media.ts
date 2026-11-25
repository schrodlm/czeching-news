import { defineHastPlugin, defineMdastPlugin, type MdastNode, type PluginFactoryContext } from 'satteri';
import { newsContext, type PipelineOptions } from './context';
import { type Child, type Element, elements, h, isBlank, isElement, prop, text, textOf } from './hast';

// Pictures and videos (docs/html.md, "Image" and "Video"). The only raw HTML a note may hold is a
// YouTube iframe from youtube-nocookie.com, alone on its line; any other HTML is dropped with a
// warning, so nothing the writer didn't mean reaches the page. Both become a <figure> with the
// credit written after them as its caption; the edition's structure moves the figure to its place.

const VIDEO_SOURCE = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+(?:\?[^"\s]*)?$/;
const IFRAME = /^<iframe\b([^>]*)>\s*<\/iframe>\s*(?:\*(Video:[^*]+)\*)?\s*$/i;

/** The attributes of an HTML tag, `name="value"`, entities decoded. */
function attributes(source: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, name, value] of source.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) {
    found.set(name!.toLowerCase(), value!.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  }
  return found;
}

/** The video an HTML block holds, or undefined when it is anything else. */
export function parseVideo(html: string): { src: string; title: string; credit?: string } | undefined {
  const match = IFRAME.exec(html.trim());
  if (!match) return undefined;
  const attrs = attributes(match[1] ?? '');
  const src = attrs.get('src') ?? '';
  if (!VIDEO_SOURCE.test(src)) return undefined;
  return { src, title: attrs.get('title')?.trim() || 'Video', ...(match[2] ? { credit: match[2].trim() } : {}) };
}

/** The mdast plugin: keeps a YouTube iframe as an <iframe> element and drops all other HTML. */
export function rawHtmlPlugin(options: PipelineOptions) {
  return ({ fileURL, data }: PluginFactoryContext) => {
    const context = newsContext(data, fileURL, options);
    return defineMdastPlugin({
      name: 'raw-html',
      html(node, ctx) {
        const video = parseVideo(node.value);
        if (!video) {
          // An HTML comment is a note to the editor, not content: it goes without a word.
          if (!node.value.trim().startsWith('<!--')) context.warn(`raw HTML is not allowed and is left out: ${node.value.trim().slice(0, 80)}`);
          ctx.removeNode(node);
          return;
        }
        ctx.replaceNode(node, {
          type: 'paragraph',
          data: {
            hName: 'iframe',
            hProperties: {
              src: video.src,
              title: video.title,
              ...(video.credit ? { dataCredit: video.credit } : {}),
            },
          },
          children: [],
        } as MdastNode);
      },
    });
  };
}

const credit = (value: string): Element => h('figcaption', {}, [h('span', { className: ['credit'] }, [text(value)])]);

/** `<p><img> <em>Foto: credit</em></p>` → the image's figure; undefined for any other paragraph. */
export function imageFigure(paragraph: Element): Element | undefined {
  const content = paragraph.children.filter((child) => !isBlank(child));
  const [image, caption, ...rest] = content;
  if (!isElement(image, 'img') || rest.length > 0) return undefined;
  if (caption && !isElement(caption, 'em')) return undefined;
  const img = h('img', { src: prop(image, 'src') ?? '', alt: prop(image, 'alt') ?? '', loading: 'lazy', decoding: 'async' });
  return h('figure', {}, caption ? [img, credit(textOf(caption).trim())] : [img]);
}

/** The iframe the mdast plugin kept → the video's figure. */
export function videoFigure(iframe: Element): Element {
  const caption = prop(iframe, 'dataCredit');
  const frame = h('iframe', {
    src: prop(iframe, 'src') ?? '',
    title: prop(iframe, 'title') ?? 'Video',
    loading: 'lazy',
    allow: 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen',
    referrerPolicy: 'strict-origin-when-cross-origin',
    allowFullScreen: true,
  });
  return h('figure', {}, [h('div', { className: ['video-box'] }, [frame]), ...(caption ? [credit(caption)] : [])]);
}

/** Whether a block is a figure this module made, and of what. */
export function figureKind(node: Element): 'image' | 'video' | undefined {
  if (!isElement(node, 'figure')) return undefined;
  const [first] = elements(node);
  if (isElement(first, 'img')) return 'image';
  if (isElement(first, 'div')) return 'video';
  return undefined;
}

/** The hast plugin: turns the image paragraphs and the kept iframes into figures, wherever they are. */
export const figurePlugin = defineHastPlugin({
  name: 'figures',
  element: {
    filter: ['p', 'iframe'],
    visit(node, ctx) {
      const figure = node.tagName === 'iframe' ? videoFigure(node) : imageFigure(node);
      if (figure) ctx.replaceNode(node, figure as Child);
    },
  },
});
