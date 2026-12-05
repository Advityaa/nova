"use client";

// The event drawer for pages wrapped in <SiteProvider> (homepage, /events).
import EventSheet from "./event-sheet/EventSheet";
import { useSite } from "./SiteProvider";

export default function SiteEventSheet() {
  const { drawerEvent, closeDrawer, openDrawer, events } = useSite();
  return (
    <EventSheet
      event={drawerEvent}
      open={drawerEvent !== null}
      onClose={closeDrawer}
      moreEvents={events}
      onSelectEvent={openDrawer}
    />
  );
}
