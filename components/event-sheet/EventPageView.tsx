"use client";

// Full-page version of the event drawer, used by /events/[slug].
import EventSheet, { type SheetEvent } from "./EventSheet";

export default function EventPageView({
  event,
  moreEvents,
}: {
  event: SheetEvent;
  moreEvents: SheetEvent[];
}) {
  return <EventSheet mode="page" event={event} open onClose={() => {}} moreEvents={moreEvents} />;
}
