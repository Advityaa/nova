"use client";

import { useRef, useState, type CSSProperties } from "react";
import { type EventItem, priceRange } from "@/lib/data";
import { useSite } from "./SiteProvider";

function EventCard({ event }: { event: EventItem }) {
  const { openDrawer } = useSite();
  const range = priceRange(event.tiers);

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
}: {
  events: EventItem[];
  weekMeta: string;
}) {
  // Phones: the cards row is a swipeable carousel (pure CSS scroll-snap);
  // this only tracks which card is in front, for the dots.
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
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
          <h2>This week</h2>
        </div>
        <div className="r" id="weekMeta">
          {weekMeta}
        </div>
      </div>
      <div
        className={`cards${events.length === 1 ? " single" : ""}`}
        id="cards"
        ref={trackRef}
        onScroll={onScroll}
      >
        {events.map((e) => (
          <EventCard key={e.id} event={e} />
        ))}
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
