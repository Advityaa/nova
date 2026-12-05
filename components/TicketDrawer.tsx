"use client";

import { useEffect, useState } from "react";
import { type EventItem, priceRange } from "@/lib/data";
import { useSite } from "./SiteProvider";
import BuyTicketsButton from "./BuyTicketsButton";

export default function TicketDrawer() {
  const { drawerEvent, closeDrawer } = useSite();
  // Keep the last event mounted so the slide-out animation still shows content.
  const [shown, setShown] = useState<EventItem | null>(null);

  useEffect(() => {
    if (drawerEvent) setShown(drawerEvent);
  }, [drawerEvent]);

  const open = drawerEvent !== null;
  const ev = shown;
  const range = ev ? priceRange(ev.tiers) : null;

  return (
    <>
      <div
        className={`scrim${open ? " open" : ""}`}
        onClick={closeDrawer}
      ></div>
      <aside className={`drawer${open ? " open" : ""}`}>
        <button className="x" onClick={closeDrawer}>
          ×
        </button>
        <div className="dh">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="poster-bg" src={ev?.img || ""} alt="" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="poster" src={ev?.img || ""} alt={ev?.name || ""} />
        </div>
        <div className="db">
          <span className="dtype">{ev?.type}</span>
          <h3>{ev?.name}</h3>
          <dl className="dmeta">
            <dt>Date</dt>
            <dd>
              {ev?.weekday} {ev?.date}
            </dd>
            <dt>Doors</dt>
            <dd>{ev?.time}</dd>
            <dt>Venue</dt>
            <dd>{ev?.venue}</dd>
            <dt>Area</dt>
            <dd>{ev?.area}</dd>
          </dl>

          {ev?.id === "summer-splash-2026" && (
            <div className="w-full mt-5 mb-5 rounded-lg overflow-hidden border border-[var(--line)] shadow-lg">
              <video
                src="/video/venue-summer-splash.mp4"
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-auto object-cover block"
              />
            </div>
          )}

          <p className="ddesc">{ev?.desc}</p>
        </div>
        <div className="df">
          {range && (
            <div className="tot">
              <span className="tl">Price range</span>
              <span className="tv">{range}</span>
            </div>
          )}
          <BuyTicketsButton url={ev?.ticketUrl} />
          <div className="note">You&apos;ll complete your purchase on our ticketing partner&apos;s site</div>
        </div>
      </aside>
    </>
  );
}
