// Link-preview image for an event: its flyer + name, date, venue and price,
// generated automatically (no design work needed per event).
import { ImageResponse } from "next/og";
import { getEventBySlug } from "@/lib/db";
import { priceRange } from "@/lib/data";
import { OG_SIZE, imageAsDataUri, loadDisplayFont, logoDataUri } from "@/lib/ogImage";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "NOVA Events — event flyer";

const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const WD = ["SUN","MON","TUE","WED","THU","FRI","SAT"];

export default async function Image({ params }: { params: { slug: string } }) {
  const ev = await getEventBySlug(params.slug).catch(() => null);
  const [flyer, logo] = await Promise.all([
    ev ? imageAsDataUri(ev.img) : Promise.resolve(null),
    logoDataUri(),
  ]);

  const name = ev?.name ?? "NOVA Events";
  let when = "";
  if (ev?.startsAt) {
    const d = new Date(ev.startsAt);
    when = `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
  }
  const dateLine = [when, ev?.time].filter(Boolean).join("  ·  ");
  const venue = ev?.venue ?? "";
  const range = ev ? priceRange(ev) : null;
  const accent = ev?.color ?? "#864bff";
  const ink = ev?.ink ?? "#ffffff";
  const font = await loadDisplayFont(`${name}${dateLine}${venue}${range ?? ""}NOVA EVENTS · SHANGHAI`);
  const titleSize = name.length > 30 ? 56 : name.length > 18 ? 66 : 80;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b0b0d", fontFamily: font ? "Archivo" : undefined }}>
        {flyer && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={flyer} width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, objectFit: "cover", opacity: 0.3 }} />
        )}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", background: "linear-gradient(90deg, rgba(11,11,13,0.45) 0%, rgba(11,11,13,0.94) 42%, rgba(11,11,13,0.97) 100%)" }} />

        {flyer && (
          <div style={{ display: "flex", padding: "45px 0 45px 64px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={flyer} width={304} height={540} style={{ objectFit: "contain", borderRadius: 18 }} />
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "0 64px 0 56px" }}>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            <img src={logo} width={150} height={43} style={{ marginBottom: 34 }} />
          )}
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1, color: "#ede9e3", textTransform: "uppercase", letterSpacing: -1 }}>
            {name}
          </div>
          {dateLine && (
            <div style={{ display: "flex", marginTop: 30, fontSize: 32, color: "#ede9e3" }}>{dateLine}</div>
          )}
          {venue && (
            <div style={{ display: "flex", marginTop: 10, fontSize: 26, color: "#8b8880", textTransform: "uppercase" }}>{venue}</div>
          )}
          {range && (
            <div style={{ display: "flex", marginTop: 34 }}>
              <div style={{ display: "flex", background: accent, color: ink, padding: "12px 22px", borderRadius: 14, fontSize: 28, fontWeight: 800 }}>
                {range}
              </div>
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Archivo", data: font, weight: 800, style: "normal" }] : undefined,
    }
  );
}
