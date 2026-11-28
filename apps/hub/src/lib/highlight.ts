import { codeToHtml } from 'shiki';

/**
 * Server-side syntax highlighting for the Code and Usage tabs. Both themes are emitted as CSS variables
 * (see globals.css), so the page switches between light and dark with no re-render and no client JavaScript.
 */
export async function highlight(code: string, lang = 'tsx'): Promise<string> {
  try {
    return await codeToHtml(code, { lang, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false });
  } catch {
    const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<pre class="shiki"><code>${esc}</code></pre>`;
  }
}
