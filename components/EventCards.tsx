"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { type EventItem, priceRange } from "@/lib/data";
import { useSite } from "./SiteProvider";

function EventCard({ event }: { event: EventItem }) {
  const { openDrawer } = useSite();
  const range = priceRange(event);

  return (
    <div
      className="card rev"
      style={{ ["--cardc" as string]: event.color } as CSSProperties}
      onClick={() => openDrawer(event.id)}
    >
      {/* Flyer sits in its own area — nothing is layered on top of it. */}
      <div className="cimg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="poster-bg" src={event.img} alt="" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="poster" src={event.img} alt={event.name} />
      </div>
      <div className="cbody">
        <div className="ctop">
          <span className="type">{event.type}</span>
          {event.status && <span className="status">{event.status}</span>}
        </div>
        <div className="cdate">
          {event.weekday} {event.date}
          {event.time && <span className="ctime"> · {event.time}</span>}
          {event.status && <span className="cstat"> · {event.status}</span>}
        </div>
        <h3>{event.name}</h3>
        <div className="cline">{event.lineup}</div>
        <div className="cvenue">
          {event.venue}, {event.area}
        </div>
        <div className="cfoot">
          <div className="cprice">{range}</div>
          <button
            className="cbtn"
            onClick={(e) => {
              e.stopPropagation();
              openDrawer(event.id);
            }}
          >
            Tickets →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EventCards({
  events,
  weekMeta,
  heading = "Coming up",
}: {
  events: EventItem[];
  weekMeta: string;
  heading?: string;
}) {
  // The cards row scrolls sideways (CSS scroll-snap) on phones and desktop.
  // This tracks which card is in front (phone dots) and whether the desktop
  // arrows can move.
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ prev: false, next: false });

  function updateEdges() {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      prev: el.scrollLeft > 2,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
    });
  }

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [events.length]);

  function step(dir: -1 | 1) {
    const el = trackRef.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: "smooth" });
  }

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    updateEdges();
    const cards = Array.from(el.children) as HTMLElement[];
    // Scrolled to the end: the last card can't reach the left edge.
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) {
      setActive(cards.length - 1);
      return;
    }
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const x = el.scrollLeft + pad;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
  }

  function goTo(i: number) {
    const el = trackRef.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    el.scrollTo({ left: card.offsetLeft - pad, behavior: "smooth" });
  }

  return (
    <section className="sec" id="events">
      <div className="sec-head">
        <div className="l">
          <span className="eyebrow">Upcoming Events</span>
          <h2>{heading}</h2>
        </div>
        <div className="r" id="weekMeta">
          {weekMeta}
        </div>
      </div>
      <div className="cards-wrap">
        <div
          className={`cards${events.length === 1 ? " single" : ""}${events.length <= 2 ? " few" : ""}`}
          id="cards"
          ref={trackRef}
          onScroll={onScroll}
        >
          {events.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
        <button
          type="button"
          className={`cnav cnav-prev${edges.prev ? " on" : ""}`}
          aria-label="Previous events"
          tabIndex={edges.prev ? 0 : -1}
          onClick={() => step(-1)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button
          type="button"
          className={`cnav cnav-next${edges.next ? " on" : ""}`}
          aria-label="More events"
          tabIndex={edges.next ? 0 : -1}
          onClick={() => step(1)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      {events.length > 1 && (
        <div className="cdots" role="tablist" aria-label="Events">
          {events.map((e, i) => (
            <button
              key={e.id}
              role="tab"
              aria-selected={i === active}
              aria-label={`Show ${e.name}`}
              className={i === active ? "on" : ""}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
