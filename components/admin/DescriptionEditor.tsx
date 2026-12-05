"use client";

// Description editor for the admin event form: a small toolbar (Bold, Heading,
// Bullet list, Undo/Redo) plus "Auto-format" for pasted plain text. The HTML is
// submitted in a hidden input and cleaned on the server before it's saved.

import { useEffect, useRef, useState } from "react";
import { autoFormat } from "@/lib/richText";

type Cmd = "bold" | "heading" | "list" | "undo" | "redo";

export default function DescriptionEditor({
  name,
  initialHtml,
}: {
  name: string;
  initialHtml: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(initialHtml);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<{ removed: string[] } | null>(null);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initialHtml;
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {}
  }, [initialHtml]);

  const sync = () => setHtml(ref.current?.innerHTML ?? "");

  const refreshActive = () => {
    try {
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      setActive({
        bold: document.queryCommandState("bold"),
        list: document.queryCommandState("insertUnorderedList"),
        heading: block === "h4",
      });
    } catch {}
  };

  const run = (cmd: Cmd) => {
    ref.current?.focus();
    if (cmd === "bold") document.execCommand("bold");
    if (cmd === "list") document.execCommand("insertUnorderedList");
    if (cmd === "undo") document.execCommand("undo");
    if (cmd === "redo") document.execCommand("redo");
    if (cmd === "heading") {
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      document.execCommand("formatBlock", false, block === "h4" ? "p" : "h4");
    }
    sync();
    refreshActive();
  };

  const runAutoFormat = () => {
    const el = ref.current;
    if (!el) return;
    const { html: formatted, removed } = autoFormat(el.innerText);
    el.focus();
    // Replace via execCommand so Undo can bring the original back.
    document.execCommand("selectAll");
    document.execCommand("insertHTML", false, formatted || "<p></p>");
    sync();
    setNotice({ removed });
  };

  // Paste as plain text so styles from Word/WeChat/websites don't come along.
  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    sync();
  };

  const btn = (cmd: Cmd, label: React.ReactNode, title: string) => (
    <button
      type="button"
      title={title}
      className={`rte-btn${active[cmd] ? " on" : ""}`}
      onMouseDown={(e) => e.preventDefault()} // keep the text selection
      onClick={() => run(cmd)}
    >
      {label}
    </button>
  );

  return (
    <div className="rte">
      <input type="hidden" name={name} value={html} />
      <div className="rte-bar">
        {btn("bold", <b>B</b>, "Bold (select text first)")}
        {btn("heading", "Heading", "Turn the current line into a heading")}
        {btn("list", "• List", "Bullet list")}
        <span className="rte-sep" />
        {btn("undo", "↶", "Undo")}
        {btn("redo", "↷", "Redo")}
        <button type="button" className="rte-auto" onMouseDown={(e) => e.preventDefault()} onClick={runAutoFormat}>
          ✦ Auto-format
        </button>
      </div>
      <div
        ref={ref}
        className="rte-area"
        contentEditable
        suppressContentEditableWarning
        onInput={sync}
        onBlur={sync}
        onPaste={onPaste}
        onKeyUp={refreshActive}
        onMouseUp={refreshActive}
        data-placeholder="Paste the event description here, then click Auto-format…"
      />
      {notice && (
        <div className="rte-notice">
          <b>Auto-format applied.</b> Check the result — use ↶ Undo to go back.
          {notice.removed.length > 0 && (
            <>
              {" "}Removed {notice.removed.length} line{notice.removed.length === 1 ? "" : "s"} with
              prices / contacts (the drawer already shows the price and a VIP-table button):
              <ul>
                {notice.removed.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </>
          )}
          <button type="button" className="admin-mini" onClick={() => setNotice(null)}>
            OK
          </button>
        </div>
      )}
    </div>
  );
}
