import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import EventPageView from "@/components/event-sheet/EventPageView";
import { getEventBySlug, getOnsaleEvents } from "@/lib/db";
import { priceRange, type EventItem } from "@/lib/data";

export const dynamic = "force-dynamic";

function shareDescription(e: EventItem): string {
  const when = [e.weekday, e.date].filter(Boolean).join(" ");
  const parts = [when, e.venue, priceRange(e)].filter(Boolean).join(" · ");
  const intro = (e.desc || "").replace(/\s+/g, " ").trim();
  const text = parts + (intro ? ` — ${intro}` : "");
  return text.length > 200 ? `${text.slice(0, 197)}…` : text;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const event = await getEventBySlug(params.slug);
  if (!event) return { title: "Event not found" };
  const description = shareDescription(event);
  // The share image itself comes from ./opengraph-image.tsx (flyer + details).
  return {
    title: event.name,
    description,
    alternates: { canonical: `/events/${event.id}` },
    openGraph: {
      title: `${event.name} | NOVA Events`,
      description,
      url: `/events/${event.id}`,
      siteName: "NOVA Events",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${event.name} | NOVA Events`,
      description,
    },
  };
}

export default async function EventPage({ params }: { params: { slug: string } }) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();

  let more: EventItem[] = [];
  try {
    more = await getOnsaleEvents();
  } catch (err) {
    console.error("More events load failed:", err);
  }

  // Scope the site accent (nav etc.) to this event's colour.
  const scope = {
    "--accent": event.color,
    "--accent-ink": event.ink,
  } as CSSProperties;

  return (
    <div style={scope}>
      <Nav />
      <EventPageView event={event} moreEvents={more} />
      <Footer />
    </div>
  );
}
