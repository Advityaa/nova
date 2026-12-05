"use client";

// Event details. mode="sheet": the drawer (phones: bottom sheet, desktop:
// two-column modal). mode="page": the same content as a full page (/events/…),
// which is where shared links land.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  priceRange,
  type EventItem,
  WHATSAPP_NUMBER,
  WECHAT_ID,
} from "@/lib/data";
import s from "./EventSheet.module.css";

export type SheetEvent = EventItem;

// ---------- date helpers (times are stored as Shanghai wall-clock in UTC) ----------
const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const WD = ["SUN","MON","TUE","WED","THU","FRI","SAT"];

function dateParts(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    mon: MON[d.getUTCMonth()],
    day: d.getUTCDate(),
    wd: WD[d.getUTCDay()],
    y: d.getUTCFullYear(),
    m: d.getUTCMonth(),
    d: d.getUTCDate(),
  };
}

function countdownText(iso?: string): string | null {
  const p = dateParts(iso);
  if (!p) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.UTC(p.y, p.m, p.d) - today) / 86400000);
  if (days < 0) return null;
  if (days === 0) return "Tonight";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

const pad = (n: number) => String(n).padStart(2, "0");
function calStamp(t: number) {
  const d = new Date(t);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
}
const icsEscape = (v: string) => v.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");

function calendarTimes(ev: SheetEvent) {
  if (!ev.startsAt) return null;
  const start = new Date(ev.startsAt).getTime();
  return { start: calStamp(start), end: calStamp(start + 5 * 3600 * 1000) };
}

function downloadIcs(ev: SheetEvent) {
  const t = calendarTimes(ev);
  if (!t) return;
  const loc = [ev.venue, ev.address || ev.area].filter(Boolean).join(", ");
  const url = `${location.origin}/events/${ev.id}`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOVA Events//EN",
    "BEGIN:VEVENT",
    `UID:${ev.id}@novaeventsgroup.com`,
    `DTSTAMP:${calStamp(Date.now())}Z`,
    `DTSTART;TZID=Asia/Shanghai:${t.start}`,
    `DTEND;TZID=Asia/Shanghai:${t.end}`,
    `SUMMARY:${icsEscape(ev.name)}`,
    `LOCATION:${icsEscape(loc)}`,
    `DESCRIPTION:${icsEscape(`Tickets & details: ${url}`)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${ev.id}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function googleCalUrl(ev: SheetEvent) {
  const t = calendarTimes(ev);
  if (!t) return "#";
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.name,
    dates: `${t.start}/${t.end}`,
    ctz: "Asia/Shanghai",
    location: [ev.venue, ev.address || ev.area].filter(Boolean).join(", "),
    details: `Tickets & details: ${location.origin}/events/${ev.id}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function lineupNames(lineup: string): string[] {
  return lineup
    .split(/\s*(?:\/|\||,|·|&)\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
}

// ---------- tiny inline icons ----------
const I = {
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  glass: <path d="M8 3h8l-1 7a3 3 0 0 1-6 0L8 3zM12 13v7M8 21h8" />,
  pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></>,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};
function Icon({ name, size = 18 }: { name: keyof typeof I; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {I[name]}
    </svg>
  );
}

// ---------- full-screen image viewer ----------
function Lightbox({ images, start, onClose }: { images: string[]; start: number; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(start);
  useLayoutEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
  }, [start]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  return (
    <div className={s.lb} role="dialog" aria-label="Image viewer">
      <button className={s.lbClose} onClick={onClose} aria-label="Close"><Icon name="x" size={22} /></button>
      {images.length > 1 && <div className={s.lbCount}>{i + 1} / {images.length}</div>}
      <div
        className={s.lbTrack}
        ref={track}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {images.map((src, n) => (
          <div className={s.lbSlide} key={n}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- small bottom menu inside the sheet ----------
function Menu({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className={s.menuWrap} onClick={onClose}>
      <div className={s.menu} onClick={(e) => e.stopPropagation()}>
        <div className={s.menuTitle}>{title}</div>
        {children}
        <button className={s.menuCancel} onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

// Description with "Read more". Rendered with key={event id}, so every event
// starts collapsed with its own fresh state (switching events used to keep the
// previous event's "expanded" state and lose the button).
function AboutText({ html, text }: { html?: string; text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 4);
    measure();
    const ro = new ResizeObserver(measure); // fonts loading, rotation, resize
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, html, text]);

  return (
    <>
      <div
        ref={ref}
        className={`${s.about} ${open ? s.aboutOpen : ""}`}
        {...(html
          ? { dangerouslySetInnerHTML: { __html: html } }
          : { children: text.split(/\n\s*\n/).map((p, n) => <p key={n}>{p}</p>) })}
      />
      {clamped && !open && (
        <button className={s.more} onClick={() => setOpen(true)}>Read more</button>
      )}
    </>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className={s.sec}>
      <div className={s.secHead}>
        <h4>{title}</h4>
        {sub && <span>{sub}</span>}
      </div>
      {children}
    </section>
  );
}

// ---------- the sheet ----------
export default function EventSheet({
  event,
  open,
  onClose,
  moreEvents = [],
  onSelectEvent,
  mode = "sheet",
}: {
  event: SheetEvent | null;
  open: boolean;
  onClose: () => void;
  moreEvents?: SheetEvent[];
  onSelectEvent?: (id: string) => void;
  mode?: "sheet" | "page";
}) {
  const isPage = mode === "page";
  // Keep the last event rendered so the closing animation still has content.
  const [ev, setEv] = useState<SheetEvent | null>(event);
  useEffect(() => { if (event) setEv(event); }, [event]);

  const scroller = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<{ images: string[]; start: number } | null>(null);
  const [menu, setMenu] = useState<null | "cal" | "table">(null);
  const [toast, setToast] = useState("");
  const [drag, setDrag] = useState(0);
  const [countdown, setCountdown] = useState<string | null>(null);
  const touch = useRef<{ y: number; active: boolean } | null>(null);
  const pushed = useRef(false);

  // Reset per event
  useEffect(() => {
    setMenu(null);
    setCountdown(countdownText(ev?.startsAt));
    scroller.current?.scrollTo({ top: 0 });
  }, [ev?.id, ev?.startsAt]);


  // Lock the page behind (works on iOS too), Esc + phone back button close.
  useEffect(() => {
    if (!open || isPage) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, left: b.left, right: b.right, width: b.width };
    Object.assign(b, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" });

    history.pushState({ eventSheet: true }, "");
    pushed.current = true;
    const onPop = () => { pushed.current = false; onClose(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      Object.assign(b, prev);
      window.scrollTo(0, y);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const requestClose = useCallback(() => {
    setMenu(null);
    if (pushed.current) {
      pushed.current = false;
      history.back(); // popstate → onClose
    } else onClose();
  }, [onClose]);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2200);
  };
  const copy = async (text: string, msg: string) => {
    try { await navigator.clipboard.writeText(text); flash(msg); }
    catch { flash(text); }
  };

  // Swipe down to close (phones): from the handle, or anywhere when scrolled to top.
  const onTouchStart = (e: React.TouchEvent) => {
    if (isPage) return;
    const atTop = (scroller.current?.scrollTop ?? 0) <= 0;
    const onHandle = (e.target as HTMLElement).closest(`.${s.grab}`);
    touch.current = { y: e.touches[0].clientY, active: atTop || !!onHandle };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touch.current?.active) return;
    const dy = e.touches[0].clientY - touch.current.y;
    setDrag(dy > 0 ? dy : 0);
  };
  const onTouchEnd = () => {
    if (drag > 110) requestClose();
    setDrag(0);
    touch.current = null;
  };

  if (!ev) return null;

  const range = priceRange(ev);
  const dp = dateParts(ev.startsAt);
  const names = lineupNames(ev.lineup || "");
  const fullAddress = ev.address || ev.area;
  const mapQuery = [ev.venue, fullAddress].filter(Boolean).join(", ");
  const others = moreEvents.filter((m) => m.id !== ev.id);
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/events/${ev.id}` : "";
  const tableMsg = encodeURIComponent(`Hi NOVA, I'd like to book a VIP table for ${ev.name}${dp ? ` (${dp.day} ${dp.mon})` : ""}.`);

  async function share() {
    const data = { title: ev!.name, text: `${ev!.name}${dp ? ` · ${dp.wd} ${dp.day} ${dp.mon}` : ""}`, url: shareUrl };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* cancelled */ }
    } else copy(shareUrl, "Link copied");
  }

  const style = { ["--ev" as string]: ev.color, ["--ev-ink" as string]: ev.ink, transform: drag ? `translateY(${drag}px)` : undefined, transition: drag ? "none" : undefined } as CSSProperties;

  const Wrap = isPage ? "div" : "aside";
  const wrapProps = isPage
    ? { className: s.page, style }
    : {
        className: `${s.sheet} ${open ? s.on : ""}`,
        style,
        role: "dialog",
        "aria-modal": true,
        "aria-label": ev.name,
        onTouchStart,
        onTouchMove,
        onTouchEnd,
      };

  return (
    <>
      {!isPage && <div className={`${s.scrim} ${open ? s.on : ""}`} onClick={requestClose} />}
      <Wrap {...wrapProps}>
        {!isPage && (
          <>
            <div className={s.grab} aria-hidden="true"><span /></div>
            <button className={s.close} onClick={requestClose} aria-label="Close"><Icon name="x" /></button>
          </>
        )}

        <div className={isPage ? s.pageScroll : s.scroll} ref={scroller}>
          {/* HERO — framed flyer on a blurred wash of its own colours */}
          <div className={s.hero}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.ambient} src={ev.img} alt="" aria-hidden="true" />
            <button className={s.flyer} onClick={() => setLightbox({ images: [ev.img], start: 0 })} aria-label="View full flyer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ev.img} alt={`${ev.name} flyer`} />
              <span className={s.zoomHint}><Icon name="expand" size={14} /> Tap to view</span>
            </button>
          </div>

          <div className={s.body}>
            {/* TITLE + KEY FACTS */}
            <div className={s.titleBlock}>
              {ev.status && <span className={s.status}>{ev.status}</span>}
              <h2 className={s.title}>{ev.name}</h2>
            </div>

            <div className={s.info}>
              {dp && (
                <div className={s.dateTile}>
                  <span>{dp.mon}</span>
                  <strong>{dp.day}</strong>
                  <span>{dp.wd}</span>
                </div>
              )}
              <div className={s.facts}>
                {(ev.time || countdown) && (
                  <div className={s.fact}>
                    <Icon name="clock" size={16} />
                    <div>
                      {ev.time && <b>{ev.time}</b>}
                      {countdown && <small>{countdown}</small>}
                    </div>
                  </div>
                )}
                {ev.venue && (
                  <div className={s.fact}>
                    <Icon name="pin" size={16} />
                    <div>
                      <b>{ev.venue}</b>
                      {ev.area && <small>{ev.area}</small>}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!!ev.highlights?.length && (
              <ul className={s.chips}>
                {ev.highlights.map((h) => <li key={h}>{h}</li>)}
              </ul>
            )}

            <div className={s.actions}>
              <button onClick={share}><Icon name="share" /> Share</button>
              {ev.startsAt && <button onClick={() => setMenu("cal")}><Icon name="cal" /> Calendar</button>}
              <button onClick={() => setMenu("table")}><Icon name="glass" /> VIP table</button>
            </div>

            {names.length > 0 && (
              <Section title="Lineup">
                <ul className={s.lineup}>
                  {names.map((n) => <li key={n}>{n}</li>)}
                </ul>
              </Section>
            )}

            {(ev.descriptionHtml || ev.desc) && (
              <Section title="About the night">
                <AboutText key={ev.id} html={ev.descriptionHtml} text={ev.desc} />
              </Section>
            )}

            {!!ev.pastPhotos?.length && (
              <Section title="The experience" sub={ev.pastLabel}>
                <div className={s.photos}>
                  {ev.pastPhotos.map((src, n) => (
                    <button key={n} onClick={() => setLightbox({ images: ev.pastPhotos!, start: n })} aria-label={`Photo ${n + 1}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              </Section>
            )}

            {(fullAddress || ev.addressZh) && (
              <Section title="Getting there">
                <div className={s.where}>
                  <b>{ev.venue}</b>
                  {fullAddress && <p>{fullAddress}</p>}
                  {ev.addressZh && (
                    <div className={s.zh}>
                      <div>
                        <small>For your driver · 给司机看</small>
                        <span>{ev.addressZh}</span>
                      </div>
                      <button onClick={() => copy(ev.addressZh!, "Chinese address copied")}>
                        <Icon name="copy" size={15} /> Copy
                      </button>
                    </div>
                  )}
                  <div className={s.maps}>
                    <a href={`https://uri.amap.com/search?keyword=${encodeURIComponent(ev.addressZh || mapQuery)}&city=021&src=nova`} target="_blank" rel="noopener noreferrer">Amap 高德</a>
                    <a href={`https://maps.apple.com/?q=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noopener noreferrer">Apple Maps</a>
                  </div>
                </div>
              </Section>
            )}

            {others.length > 0 && (
              <Section title="More events">
                <div className={s.moreEvents}>
                  {others.map((m) => {
                    const mp = dateParts(m.startsAt);
                    const inner = (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.img} alt="" loading="lazy" />
                        <small>{mp ? `${mp.wd} ${mp.day} ${mp.mon}` : m.date}</small>
                        <b>{m.name}</b>
                      </>
                    );
                    return isPage || !onSelectEvent ? (
                      <a key={m.id} href={`/events/${m.id}`}>{inner}</a>
                    ) : (
                      <button key={m.id} onClick={() => onSelectEvent(m.id)}>{inner}</button>
                    );
                  })}
                </div>
              </Section>
            )}
          </div>
        </div>

        {/* STICKY BUY BAR */}
        <div className={s.bar}>
          <div className={s.price}>
            {range ? <strong>{range.replace("CNY ", "")}</strong> : <strong>Tickets</strong>}
            <small>{range ? "per person · CNY" : "on sale soon"}</small>
          </div>
          {ev.ticketUrl ? (
            <a className={s.buy} href={ev.ticketUrl} target="_blank" rel="noopener noreferrer">
              Buy tickets <Icon name="arrow" size={16} />
            </a>
          ) : (
            <button className={s.buy} disabled>Coming soon</button>
          )}
        </div>

        {menu === "cal" && (
          <Menu title="Add to calendar" onClose={() => setMenu(null)}>
            <button className={s.menuItem} onClick={() => { downloadIcs(ev); setMenu(null); }}>Apple / Outlook calendar</button>
            <a className={s.menuItem} href={googleCalUrl(ev)} target="_blank" rel="noopener noreferrer" onClick={() => setMenu(null)}>Google Calendar</a>
          </Menu>
        )}
        {menu === "table" && (
          <Menu title="Book a VIP table" onClose={() => setMenu(null)}>
            <a className={s.menuItem} href={`https://wa.me/${WHATSAPP_NUMBER}?text=${tableMsg}`} target="_blank" rel="noopener noreferrer" onClick={() => setMenu(null)}>WhatsApp</a>
            <button className={s.menuItem} onClick={() => { copy(WECHAT_ID, `WeChat ID copied: ${WECHAT_ID} — paste it in WeChat search`); setMenu(null); }}>
              WeChat <small>copies our ID: {WECHAT_ID}</small>
            </button>
          </Menu>
        )}
        {toast && <div className={s.toast}>{toast}</div>}
      </Wrap>

      {lightbox && <Lightbox images={lightbox.images} start={lightbox.start} onClose={() => setLightbox(null)} />}
    </>
  );
}
