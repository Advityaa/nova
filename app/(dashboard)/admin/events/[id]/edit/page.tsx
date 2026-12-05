import Link from "next/link";
import { notFound } from "next/navigation";
import EventForm from "@/components/admin/EventForm";
import EventPhotos from "@/components/admin/EventPhotos";
import { getEventByIdAdmin, getGalleryImages, listEventPhotosAdmin } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditEventPage({
  params,
}: {
  params: { id: string };
}) {
  const data = await getEventByIdAdmin(params.id);
  if (!data) notFound();
  const { event } = data;
  const [photos, gallery] = await Promise.all([
    listEventPhotosAdmin(event.id),
    getGalleryImages().catch(() => [] as string[]),
  ]);

  return (
    <div>
      <header className="admin-head">
        <div>
          <span className="admin-eyebrow">
            Events · <Link href="/admin/events">all</Link>
          </span>
          <h1>Edit: {event.name}</h1>
        </div>
        <Link href={`/events/${event.slug}`} target="_blank" className="admin-btn-ghost">
          View live ↗
        </Link>
      </header>

      <div className="admin-card">
        <EventForm event={event} />
      </div>

      <div className="admin-card" style={{ marginTop: 18 }}>
        <EventPhotos eventId={event.id} photos={photos} gallery={gallery} />
      </div>
    </div>
  );
}
