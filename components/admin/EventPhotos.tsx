"use client";

// "The experience" photos for one event: upload new ones or pick from the
// Gallery, remove, reorder. Kept separate from the main Gallery page.

import { useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import {
  addEventPhotos,
  removeEventPhoto,
  reorderEventPhotos,
} from "@/app/(dashboard)/admin/actions";
import { toDirectImageUrl } from "@/lib/imageUrl";
import type { AdminEventPhoto } from "@/lib/db";

export default function EventPhotos({
  eventId,
  photos,
  gallery,
}: {
  eventId: string;
  photos: AdminEventPhoto[];
  gallery: string[];
}) {
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = pending || !!uploading;

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError("");
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      setUploading(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const safe = files[i].name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const blob = await upload(`event-photos/${safe}`, files[i], {
          access: "public",
          handleUploadUrl: "/api/upload",
          contentType: files[i].type,
        });
        urls.push(blob.url);
      } catch (err) {
        setError(`Couldn't upload ${files[i].name}: ${err instanceof Error ? err.message : "unknown error"}`);
      }
    }
    setUploading("");
    if (fileRef.current) fileRef.current.value = "";
    if (urls.length) start(() => addEventPhotos(eventId, urls));
  }

  function move(index: number, dir: -1 | 1) {
    const ids = photos.map((p) => p.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    start(() => reorderEventPhotos(eventId, ids));
  }

  const existing = new Set(photos.map((p) => toDirectImageUrl(p.url)));

  return (
    <div>
      <div className="admin-subhead">
        <h2>Past experience photos</h2>
        <span>
          Shown as “The experience” in the event drawer · {photos.length} photo{photos.length === 1 ? "" : "s"} ·
          not added to the main Gallery
        </span>
      </div>

      <div className="ephotos-actions">
        <input type="file" accept="image/*" multiple ref={fileRef} onChange={onFiles} hidden />
        <button type="button" className="admin-btn-ghost" disabled={busy} onClick={() => fileRef.current?.click()}>
          {uploading || "Upload photos"}
        </button>
        <button type="button" className="admin-btn-ghost" disabled={busy || !gallery.length} onClick={() => { setPicked([]); setPicking(true); }}>
          Pick from Gallery
        </button>
        {pending && <span className="ephotos-status">Saving…</span>}
      </div>
      {error && <div className="admin-error" style={{ marginTop: 10 }}>{error}</div>}

      {photos.length === 0 ? (
        <p className="ephotos-empty">No photos yet. Add a few from the last edition of this event.</p>
      ) : (
        <div className="ephotos-grid">
          {photos.map((p, i) => (
            <div className="ephoto" key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={toDirectImageUrl(p.url)} alt="" />
              <div className="ephoto-bar">
                <button type="button" className="admin-mini" disabled={busy || i === 0} onClick={() => move(i, -1)} title="Move earlier">←</button>
                <button type="button" className="admin-mini" disabled={busy || i === photos.length - 1} onClick={() => move(i, 1)} title="Move later">→</button>
                <button
                  type="button"
                  className="admin-mini danger"
                  disabled={busy}
                  onClick={() => { if (confirm("Remove this photo from the event?")) start(() => removeEventPhoto(eventId, p.id)); }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {picking && (
        <div className="epick-wrap" onClick={() => setPicking(false)}>
          <div className="epick" onClick={(e) => e.stopPropagation()}>
            <div className="admin-subhead">
              <h2>Pick from Gallery</h2>
              <span>{picked.length} selected</span>
            </div>
            <div className="epick-grid">
              {gallery.map((url) => {
                const u = toDirectImageUrl(url);
                const added = existing.has(u);
                const on = picked.includes(url);
                return (
                  <button
                    type="button"
                    key={url}
                    disabled={added}
                    className={`epick-item${on ? " on" : ""}${added ? " added" : ""}`}
                    onClick={() => setPicked((cur) => (on ? cur.filter((x) => x !== url) : [...cur, url]))}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="" />
                    {added && <span>Added</span>}
                    {on && <span>✓</span>}
                  </button>
                );
              })}
            </div>
            <div className="afg-actions" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="admin-btn"
                disabled={!picked.length}
                onClick={() => { setPicking(false); start(() => addEventPhotos(eventId, picked)); }}
              >
                Add {picked.length || ""} photo{picked.length === 1 ? "" : "s"}
              </button>
              <button type="button" className="admin-btn-ghost" onClick={() => setPicking(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
