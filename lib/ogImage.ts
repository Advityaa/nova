import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Shared helpers for the generated link-preview images (WhatsApp, iMessage,
// Telegram, Facebook, X…). 1200×630 is the standard preview size.

export const OG_SIZE = { width: 1200, height: 630 };

/** Archivo ExtraBold (the site's display font), subset to the given text.
 *  Falls back to the built-in font if Google Fonts can't be reached. */
export async function loadDisplayFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Archivo:wght@800&text=${encodeURIComponent(text)}`,
        { cache: "force-cache" }
      )
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url, { cache: "force-cache" });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Fetches an image and returns it as a data URI (null on failure/timeout). */
export async function imageAsDataUri(src: string, timeoutMs = 8000): Promise<string | null> {
  if (!src) return null;
  try {
    if (src.startsWith("/")) {
      const buf = await readFile(join(process.cwd(), "public", src));
      const type = src.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${buf.toString("base64")}`;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(src, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(t);
    if (!res.ok) return null;
    const type = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
    if (!type.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function logoDataUri(): Promise<string | null> {
  return imageAsDataUri("/nova-logo.png");
}
