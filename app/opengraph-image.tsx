// Default link-preview image for the site (homepage and pages without their
// own), instead of the browser icon.
import { ImageResponse } from "next/og";
import { OG_SIZE, loadDisplayFont, logoDataUri } from "@/lib/ogImage";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "NOVA Events — Shanghai's premier luxury events";

export default async function Image() {
  const tagline = "SHANGHAI'S PREMIER LUXURY EVENTS";
  const sub = "Rooftops · NYE · Nightlife · Brand activations";
  const [logo, font] = await Promise.all([logoDataUri(), loadDisplayFont(tagline + sub + "novaeventsgroup.com")]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 35%, #2a1a4d 0%, #0b0b0d 62%)",
          fontFamily: font ? "Archivo" : undefined,
        }}
      >
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={logo} width={520} height={148} />
        )}
        <div style={{ display: "flex", marginTop: 46, fontSize: 40, fontWeight: 800, color: "#ede9e3", letterSpacing: 2 }}>{tagline}</div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 26, color: "#8b8880" }}>{sub}</div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 24, color: "#864bff" }}>novaeventsgroup.com</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Archivo", data: font, weight: 800, style: "normal" }] : undefined }
  );
}
