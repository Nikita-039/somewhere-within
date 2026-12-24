'use client';
import { Pick } from './Pick';
import { useEffect, useMemo, useRef } from 'react';
import DOMPurify from 'dompurify';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { FontFamily, TextStyle } from '@tiptap/extension-text-style';
import { Placeholder } from '@tiptap/extensions';

export const FONTS: Record<string, string> = { serif: 'Storybook', hand: 'Handwritten', type: 'Typewriter', sans: 'Clean' };
const FAMILY: Record<string, string> = { serif: 'Newsreader, serif', hand: 'Gaegu, cursive', type: 'Elite, monospace', sans: 'Figtree, sans-serif' };

export function Rich({ html, font, hint, onChange, onFont, onFiles, autoFocus }: { html: string; font: string; hint: string; onChange: (html: string, text: string) => void; onFont: (f: string) => void; onFiles?: (f: File[]) => void; autoFocus?: boolean }) {
  const cb = useRef({ onChange, onFiles }); cb.current = { onChange, onFiles };
  const images = (l?: FileList | null) => [...(l ?? [])].filter(f => f.type.startsWith('image/'));
  const ed = useEditor({
    immediatelyRender: false, content: html, autofocus: autoFocus ? 'end' : false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, protocols: ['http', 'https', 'mailto'] } }), Highlight, TextStyle, FontFamily, TextAlign.configure({ types: ['heading', 'paragraph'] }), Placeholder.configure({ placeholder: hint })],
    editorProps: {
      attributes: { 'aria-label': 'Your words', role: 'textbox', 'aria-multiline': 'true' },
      handlePaste: (_, e) => { const f = images(e.clipboardData?.files); if (!f.length || !cb.current.onFiles) return false; cb.current.onFiles(f); return true; },
      handleDrop: (_, e) => { const f = images((e as DragEvent).dataTransfer?.files); if (!f.length || !cb.current.onFiles) return false; e.preventDefault(); cb.current.onFiles(f); return true; },
    },
    onUpdate: ({ editor }) => cb.current.onChange(editor.isEmpty ? '' : editor.getHTML(), editor.getText({ blockSeparator: '\n' })),
  });
  if (!ed) return <div className="min-h-[50vh]" />;
  return <div><Toolbar ed={ed} font={font} onFont={onFont} /><EditorContent editor={ed} className={`prose-within f-${font || 'serif'}`} /></div>;
}
function Toolbar({ ed, font, onFont }: { ed: Editor; font: string; onFont: (f: string) => void }) {
  const on = useEditorState({ editor: ed, selector: ({ editor: e }) => ({ b: e.isActive('bold'), i: e.isActive('italic'), u: e.isActive('underline'), s: e.isActive('strike'), m: e.isActive('highlight'), h: e.isActive('heading', { level: 2 }), ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), q: e.isActive('blockquote'), c: e.isActive({ textAlign: 'center' }), undo: e.can().undo(), redo: e.can().redo(), f: Object.keys(FAMILY).find(k => (e.getAttributes('textStyle').fontFamily || '').startsWith(FAMILY[k].split(',')[0])) ?? '' }) });
  const B = (label: string, active: boolean, run: () => void, face: React.ReactNode, off = false) => <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={off} onMouseDown={e => e.preventDefault()} onClick={run} className="grid h-10 min-w-10 flex-none place-items-center rounded-lg px-2 transition hover:bg-wash aria-pressed:bg-wash aria-pressed:text-accent">{face}</button>;
  const go = () => ed.chain().focus();
  return <div role="toolbar" aria-label="Formatting" className="sticky top-2 z-10 mb-5 flex items-center gap-0.5 overflow-x-auto rounded-xl border border-line bg-paper p-1 text-sm [scrollbar-width:none] sm:flex-wrap">
      <Pick label="Lettering for the page" className="h-10 flex-none rounded-lg px-2 hover:bg-wash" value={font || 'serif'} options={FONTS} look={k => ({ fontFamily: FAMILY[k] })} onChange={onFont} />
      {B('Bold', on.b, () => go().toggleBold().run(), <b>B</b>)}{B('Italic', on.i, () => go().toggleItalic().run(), <i className="font-serif text-base">I</i>)}{B('Underline', on.u, () => go().toggleUnderline().run(), <u>U</u>)}{B('Cross out', on.s, () => go().toggleStrike().run(), <s>S</s>)}{B('Highlight', on.m, () => go().toggleHighlight().run(), <span className="rounded bg-blush px-1">A</span>)}
      {B('Heading', on.h, () => go().toggleHeading({ level: 2 }).run(), 'Heading')}{B('Bullet list', on.ul, () => go().toggleBulletList().run(), 'List')}{B('Numbered list', on.ol, () => go().toggleOrderedList().run(), '1. 2.')}{B('Quote', on.q, () => go().toggleBlockquote().run(), 'Quote')}{B('Centre', on.c, () => go().setTextAlign(on.c ? 'left' : 'center').run(), 'Centre')}
      <Pick label="Lettering for the selected words" className="h-10 flex-none rounded-lg px-2 hover:bg-wash" value={on.f} options={{ '': 'Selected words', ...FONTS }} look={k => (k ? { fontFamily: FAMILY[k] } : undefined)} onChange={k => (k ? go().setFontFamily(FAMILY[k]).run() : go().unsetFontFamily().run())} />
      {B('Undo', false, () => go().undo().run(), 'Undo', !on.undo)}{B('Redo', false, () => go().redo().run(), 'Redo', !on.redo)}
  </div>;
}
/** Shows saved words. Always cleaned first, because a restored backup could contain anything. */
export function Words({ html, font }: { html: string; font?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const safe = useMemo(() => (typeof window === 'undefined' ? '' : DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input', 'img', 'video', 'audio', 'iframe'] })), [html]);
  useEffect(() => { box.current?.querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; }); }, [safe]);
  return <div ref={box} className={`prose-within f-${font || 'serif'}`} dangerouslySetInnerHTML={{ __html: safe }} />;
}
