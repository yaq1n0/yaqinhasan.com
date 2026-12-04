/**
 * The agent view's quiet highlighting (.plan/design.html `hl`): headings bold, quotes and URLs
 * muted, JSON keys muted. Returns HTML whose text is exactly the input: only spans are added and
 * every character is escaped, so the <pre>'s textContent equals the served file.
 */

const escape = (text: string): string => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const span = (cls: string, html: string) => `<span class="${cls}">${html}</span>`;

/** A URL in escaped text: stops at whitespace, ")", "&" (an escaped quote or ampersand) and quotes */
const URL = /https?:\/\/[^\s)&"'<>]+/g;

/** Wraps a URL, leaving trailing sentence punctuation outside the span */
const url = (match: string): string => {
  const [, body, tail] = match.match(/^(.*?)([.,;:!?]*)$/) ?? [match, match, ""];
  return span("u", body) + tail;
};

const line = (isJson: boolean, text: string): string => {
  const html = escape(text);
  if (isJson)
    return html.replace(
      /^(\s*)(&quot;(?:[^&]|&(?!quot;))*?&quot;)(:)/,
      (_m, indent: string, key: string, colon: string) => `${indent}${span("p", key)}${colon}`
    );
  if (/^#{1,6} /.test(text)) return span("h", html);
  if (text.startsWith(">")) return span("q", html);
  return html.replace(URL, url);
};

export const highlight = (path: string, text: string): string => {
  const isJson = path.endsWith(".json");
  return text
    .split("\n")
    .map((l) => line(isJson, l))
    .join("\n");
};
