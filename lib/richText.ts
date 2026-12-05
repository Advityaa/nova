// Rich-text helpers for event descriptions. Browser-safe (no dependencies):
// used by the admin editor's "Auto-format" button and as a plain-text fallback.

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text → paragraphs (blank line = new paragraph, single newline = <br>). */
export function plainToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${block.split("\n").map((l) => esc(l.trim())).join("<br>")}</p>`)
    .join("");
}

// Lines the drawer already shows elsewhere (price bar, VIP-table button).
const PRICE_RE = /(ticket[s]?\s*price|price[s]?\s*:|\b\d{2,5}\s*(rmb|cny|元)\b|(rmb|cny|¥)\s*\d{2,5}|\bphase\s*(\d|i{1,3}|iv|v)\b.*\d{2,5})/i;
const CONTACT_RE = /(wechat|whatsapp|instagram|\bmob\s*[:.]|\+\d{2}[\d\s-]{6,}|for more details|booking contact)/i;
const STAGE_RE = /^stage\s*(\d+)\s*[-–—:]\s*(.+)$/i;
const BULLET_RE = /^(?:[-•*●▪]|\d+[.)])\s+(.+)$/;
const LABEL_RE = /^([A-Za-z][A-Za-z' ]{1,30}?)\s*:\s*(.+)$/;

const LABEL_NAMES: Record<string, string> = {
  "tickets includes": "What’s included",
  "ticket includes": "What’s included",
  "tickets include": "What’s included",
  "includes": "What’s included",
  "dress code": "Dress code",
};

function isHeadingLine(line: string, next: string | undefined): boolean {
  const words = line.split(/\s+/).length;
  if (words > 8 || line.length > 60 || /[.!?]$/.test(line)) return false;
  const letters = line.replace(/[^A-Za-z]/g, "");
  const caps = letters.length >= 3 && letters === letters.toUpperCase();
  return (caps || /:$/.test(line)) && next !== undefined;
}

function stageItem(m: RegExpMatchArray): string {
  // "Stage 1 - The Skyline Stage - House / Afro house"
  const [name, ...rest] = m[2].split(/\s+[-–—]\s+/);
  const detail = rest.join(" – ");
  return `<li><strong>${esc(name.trim())}</strong>${detail ? ` — ${esc(detail.trim())}` : ""}</li>`;
}

/**
 * Suggests formatting for pasted plain text:
 * - "Stage 1 – …" lines and "- item" / "1. item" lines become bullet lists
 * - short ALL-CAPS lines or "Label:" lines become headings
 * - "Tickets Includes: …" becomes a "What's included" heading + text
 * - ticket-price and contact lines are removed (the drawer shows those already)
 * Returns the HTML plus the removed lines so the admin can see what changed.
 */
export function autoFormat(text: string): { html: string; removed: string[] } {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim());
  const out: string[] = [];
  const removed: string[] = [];
  let list: string[] = [];
  let listHeadingNeeded = false;

  const flushList = () => {
    if (!list.length) return;
    if (listHeadingNeeded && !/<h4>[^<]*<\/h4>$/.test(out[out.length - 1] ?? "")) {
      out.push("<h4>The stages</h4>");
    }
    out.push(`<ul>${list.join("")}</ul>`);
    list = [];
    listHeadingNeeded = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) { flushList(); continue; }

    if (PRICE_RE.test(line) || CONTACT_RE.test(line)) {
      removed.push(line);
      continue;
    }

    const stage = line.match(STAGE_RE);
    if (stage) { list.push(stageItem(stage)); listHeadingNeeded = true; continue; }

    const bullet = line.match(BULLET_RE);
    if (bullet) { list.push(`<li>${esc(bullet[1])}</li>`); continue; }

    flushList();

    const label = line.match(LABEL_RE);
    if (label && label[1].split(/\s+/).length <= 4) {
      const key = label[1].trim().toLowerCase();
      out.push(`<h4>${esc(LABEL_NAMES[key] ?? label[1].trim())}</h4>`);
      out.push(`<p>${esc(label[2].trim())}</p>`);
      continue;
    }

    const next = lines.slice(i + 1).find(Boolean);
    if (isHeadingLine(line, next)) {
      out.push(`<h4>${esc(line.replace(/:$/, ""))}</h4>`);
      continue;
    }

    out.push(`<p>${esc(line)}</p>`);
  }
  flushList();
  return { html: out.join(""), removed };
}
