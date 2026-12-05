// Static content ported from nova.html. In the next stage this comes from a DB;
// the shapes here are the props each component will accept.

export type Tier = {
  id?: string; // DB tier id (present when loaded from the database)
  n: string; // tier name
  d: string; // tier description
  p: number; // price (¥)
};

export type EventItem = {
  id: string;
  name: string;
  type: string;
  color: string; // mood color
  ink: string; // ink color paired with the mood color
  lineup: string;
  weekday: string;
  date: string;
  time: string;
  venue: string;
  area: string;
  address?: string;
  img: string;
  status: string;
  desc: string;
  ticketUrl?: string; // external ticketing provider link
  priceFrom?: number; // display price range in CNY (set in admin)
  priceTo?: number;
  highlights?: string[];
  descriptionHtml?: string; // sanitized rich text (admin editor)
  addressZh?: string;
  pastPhotos?: string[];
  pastLabel?: string;
  startsAt?: string; // real start datetime (ISO), when set
  tiers: Tier[];
};

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/**
 * Heading for the events section, picked from the event dates:
 * "This week" if every dated event starts within the next 7 days,
 * "This month" if they're all in the current month, otherwise "Coming up".
 * Event times are stored as Shanghai wall-clock in UTC, so "today" is
 * computed in Shanghai time (UTC+8) to match.
 */
export function eventsHeading(events: EventItem[], now: Date = new Date()): string {
  const DAY = 86400000;
  const sh = new Date(now.getTime() + 8 * 3600000); // Shanghai wall-clock
  const today = Date.UTC(sh.getUTCFullYear(), sh.getUTCMonth(), sh.getUTCDate());
  const days = events
    .map((e) => (e.startsAt ? new Date(e.startsAt) : null))
    .filter((d): d is Date => !!d && !Number.isNaN(d.getTime()))
    .map((d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    .filter((t) => t >= today);
  if (!days.length) return "Coming up";
  if (days.every((t) => t < today + 7 * DAY)) return "This week";
  const ym = (t: number) => {
    const d = new Date(t);
    return d.getUTCFullYear() * 12 + d.getUTCMonth();
  };
  if (days.every((t) => ym(t) === ym(today))) return "This month";
  return "Coming up";
}

/**
 * Header text next to "Upcoming Events", built from the events themselves:
 * "3 events · 14–24 Jul", "1 event · 25 Jul", "2 events · 28 Jul – 3 Aug".
 * Dates are read in UTC, the same way the cards show DD.MM.
 */
export function eventsMeta(events: EventItem[]): string {
  if (events.length === 0) return "No upcoming events";
  const count = `${events.length} ${events.length === 1 ? "event" : "events"}`;
  const times = events
    .map((e) => (e.startsAt ? new Date(e.startsAt).getTime() : NaN))
    .filter((t) => Number.isFinite(t));
  if (times.length === 0) return count;
  const first = new Date(Math.min(...times));
  const last = new Date(Math.max(...times));
  const d1 = first.getUTCDate();
  const d2 = last.getUTCDate();
  const m1 = MONTHS[first.getUTCMonth()];
  const m2 = MONTHS[last.getUTCMonth()];
  let range: string;
  if (m1 === m2 && first.getUTCFullYear() === last.getUTCFullYear()) {
    range = d1 === d2 ? `${d1} ${m1}` : `${d1}–${d2} ${m1}`;
  } else {
    range = `${d1} ${m1} – ${d2} ${m2}`;
  }
  return `${count} · ${range}`;
}

/**
 * Price text from the admin's "Price from / Price to" fields:
 * both → "CNY ¥588 – ¥888", only from → "From CNY ¥588",
 * only to (or equal) → "CNY ¥888", neither → null (hidden).
 */
export function priceRange(
  ev: Pick<EventItem, "priceFrom" | "priceTo">
): string | null {
  const { priceFrom: lo, priceTo: hi } = ev;
  if (lo == null && hi == null) return null;
  if (lo != null && hi != null) return lo === hi ? `CNY ¥${lo}` : `CNY ¥${lo} – ¥${hi}`;
  if (lo != null) return `From CNY ¥${lo}`;
  return `CNY ¥${hi}`;
}

export const EVENTS: EventItem[] = [
  {
    id: "blacklist",
    name: "Blacklist",
    type: "Rooftop",
    color: "#E0A03C",
    ink: "#0A0A0C",
    lineup: "RAIN / UACA",
    weekday: "FRI",
    date: "17.07",
    time: "20:00–02:00",
    venue: "Skyline Dome",
    area: "The Bund",
    img: "/images/event-blacklist.jpg",
    status: "Selling fast",
    desc: "A Tokyo-inspired night above the Bund. Deep house, handcrafted cocktails and Shanghai's most stylish crowd, with panoramic skyline views. One drink included.",
    tiers: [
      { n: "Early bird", d: "Incl. 1 drink", p: 118 },
      { n: "Regular", d: "Incl. 1 drink", p: 148 },
      { n: "Door", d: "On the night", p: 188 },
    ],
  },
  {
    id: "mass",
    name: "Mass × Sevenn",
    type: "Upcoming",
    color: "#864bff",
    ink: "#ffffff",
    lineup: "SEVENN — Afterlife (USA)",
    weekday: "SAT",
    date: "18.07",
    time: "23:00–late",
    venue: "Mass Club",
    area: "138 Middle Huaihai Rd",
    img: "/images/event-mass.jpg",
    status: "Few left",
    desc: "Afterlife artist Sevenn takes over Mass for the weekend. Progressive and tech-house, world-class sound, LED visuals and immersive lighting. Two drinks included.",
    tiers: [
      { n: "Early bird", d: "早鸟票 · 2 drinks", p: 98 },
      { n: "Regular", d: "预售票 · 2 drinks", p: 128 },
      { n: "Door", d: "现场票", p: 158 },
    ],
  },
  {
    id: "pool",
    name: "Sunset Pool",
    type: "Pool",
    color: "#FF4D8D",
    ink: "#0A0A0C",
    lineup: "NOVA Residents",
    weekday: "SUN",
    date: "20.07",
    time: "14:00–21:00",
    venue: "Rooftop Pool",
    area: "Jing'an",
    img: "/images/event-pool.jpg",
    status: "On sale",
    desc: "Sun, water and deep house. Nova's Sunday pool session runs from afternoon into golden hour. Bring your crew, we bring the soundtrack. Swimwear encouraged.",
    tiers: [
      { n: "Early bird", d: "Before 15:00", p: 100 },
      { n: "General", d: "Standard entry", p: 140 },
      { n: "Cabana", d: "Daybed + bottle", p: 600 },
    ],
  },
  {
    id: "warehouse",
    name: "Warehouse 04",
    type: "Upcoming",
    color: "#37b6ff",
    ink: "#0A0A0C",
    lineup: "NOVA Residents / Guests",
    weekday: "THU",
    date: "24.07",
    time: "22:00–late",
    venue: "Mass Club",
    area: "Huaihai Rd",
    img: "/images/event-warehouse.jpg",
    status: "On sale",
    desc: "Peak-time techno in the main room. Heads-down, lights-low, soundsystem-first. For the ones who came to dance.",
    tiers: [
      { n: "Early bird", d: "Limited", p: 80 },
      { n: "General", d: "Standard entry", p: 120 },
      { n: "VIP", d: "Table area", p: 350 },
    ],
  },
];

export const FEATURED_ID = "mass";

export const WEEK_META = `${EVENTS.length} events · 14–24 Jul`;

// ---- Gallery ----
export const GALLERY_IMAGES: string[] = [
  "/images/gallery-1.jpg",
  "/images/gallery-2.jpg",
  "/images/gallery-3.jpg",
  "/images/gallery-4.jpg",
  "/images/gallery-5.jpg",
  "/images/gallery-6.jpg",
  "/images/gallery-7.jpg",
  "/images/gallery-8.jpg",
];

// ---- Track record ----
export type ResultItem = {
  venue: string;
  quote: string;
  metrics: { n: string; k: string }[];
};

export const RESULTS: ResultItem[] = [
  {
    venue: "Park Hyatt · Level 91",
    quote: "A 3-year legacy: Golden Hour, the city's definitive NYE tradition",
    metrics: [
      { n: "550+", k: "Guests / activation" },
      { n: "100%", k: "Sell-out, 3 yrs" },
    ],
  },
  {
    venue: "Flair · Rooftop Series",
    quote: "The city's most viral rooftop series, a record-breaking activation",
    metrics: [
      { n: "1,200", k: "Peak guests" },
      { n: "100%", k: "Season consistency" },
    ],
  },
  {
    venue: "Grand Hyatt · 87F",
    quote: 'Skyline Vintage: a "new classic" for high-net-worth Shanghai',
    metrics: [
      { n: "1,200+", k: "Guests / 2 nights" },
      { n: "100%", k: "Sold out" },
    ],
  },
  {
    venue: "Bellagio · The Terrace",
    quote: "Epic Oasis: positioning the terrace as the elite's premier oasis",
    metrics: [
      { n: "3,500+", k: "Yearly guests" },
      { n: "700+", k: "Avg / event" },
    ],
  },
];

// ---- News ----
export type NewsItem = {
  href: string;
  tag: string;
  title: string;
  body: string;
};

export const NEWS: NewsItem[] = [
  {
    href: "/media",
    tag: "Pool Party",
    title: "Summer Splash Pool Party",
    body: "Nova Events takes over the pool with an epic summer splash event, featuring top DJs and signature cocktails.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Bellagio Rooftop Season Opening",
    body: "Kicking off the summer rooftop season at the luxurious Bellagio Shanghai with breathtaking views and elite vibes.",
  },
  {
    href: "/media",
    tag: "NYE",
    title: "Golden NYE at Bellagio",
    body: "Nova's New Year countdown inside the Bellagio ballroom — a giant LED countdown, five DJs and free-flow drinks into 2026.",
  },
  {
    href: "/media",
    tag: "Festival",
    title: "Rang Barse: Festival of Colors",
    body: "Celebrating Holi on the Bund with vibrant colors, Bollywood beats, and an unforgettable cultural experience.",
  },
  {
    href: "/media",
    tag: "Beach Club",
    title: "Ke De Ta Sessions",
    body: "A rooftop beach club party bringing the tropical vibes of Bali straight to the heart of Shanghai.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Blacklist Rooftop Party",
    body: "An exclusive night at Skyline Dome Sushi Rooftop Lounge on the Bund with premium house and techno.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Tribeat at Vue Bar",
    body: "A rooftop party on the 33rd floor of Hyatt on the Bund with four international headliners — sunset into moonlight, nine hours of music.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Sunset Sessions at Flair",
    body: "Golden hour vibes at Flair Rooftop, pairing the iconic Pearl Tower view with smooth beats and crafted drinks.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Epic Oasis Bellagio Rooftop",
    body: "Transforming the Bellagio Terrace into a lush oasis for an unforgettable night of music and luxury.",
  },
  {
    href: "/media",
    tag: "NYE",
    title: "Golden Hour NYE at Park Hyatt",
    body: "Ringing in the New Year high above the clouds at Park Hyatt with a premium crowd and unmatched energy.",
  },
  {
    href: "/media",
    tag: "Racing",
    title: "Pole Position Racing Weekend",
    body: "Revving up the excitement for race weekend with high-octane entertainment and exclusive VIP hospitality.",
  },
  {
    href: "/media",
    tag: "Rooftop",
    title: "Urban Oasis Season Opening",
    body: "A spectacular season opening event creating an urban sanctuary above the bustling streets of Shanghai.",
  },
  {
    href: "/media",
    tag: "NYE",
    title: "The Timeless Vue NYE",
    body: "A classic New Year's Eve countdown overlooking the historic Bund skyline at the legendary Vue Bar.",
  }
];

// ---- Services ----
export type ServiceItem = {
  n: string;
  title: string;
  items: string[];
};

export const SERVICES: ServiceItem[] = [
  {
    n: "01",
    title: "Luxury Event Planning",
    items: [
      "Immersive theme concepting for corporate events",
      "Curation of international & local talent in Shanghai",
      "Atmospheric lighting & sound architecture",
      "High-engagement photo/video moments",
    ],
  },
  {
    n: "02",
    title: "Strategic Event Marketing",
    items: [
      "Targeted promotion to 30,000+ verified VIP guests",
      "Influencer & KOL integration (RED/IG)",
      "Pre-event hype & post-event recap campaigns",
      "Database management for premium brands",
    ],
  },
  {
    n: "03",
    title: "Corporate Event Management",
    items: [
      "End-to-end project management in Greater China",
      "On-site operations & guest flow control",
      "Luxury venue & 5-star hotel liaison",
      "Commercial ROI tracking and reporting",
    ],
  },
  {
    n: "04",
    title: "Nightlife & Artist Management",
    items: [
      "Global & local DJs, performers, musicians",
      "Vibe curation & tailored soundscapes",
      "End-to-end booking & talent hospitality",
    ],
  },
  {
    n: "05",
    title: "Production & Stage Design",
    items: [
      "Custom stage, lighting & LED setups",
      "Bespoke VJ sets & motion graphics",
      "On-site technical management & rigging",
    ],
  },
  {
    n: "06",
    title: "Visual & Editorial Curation",
    items: [
      "Concept development & recurring event IP",
      "Premium posters & motion teasers",
      "WeChat & RED copywriting / layout for Chinese market",
    ],
  },
];

// ---- Stats (about) ----
export const STATS: { n: string; k: string }[] = [
  { n: "150+", k: "Events / yr" },
  { n: "1000+", k: "Avg guests / event" },
  { n: "70K+", k: "WeChat followers" },
  { n: "15K", k: "Insta followers" },
];

// ---- Socials ----
export const WHATSAPP_NUMBER = "917532099689";
export const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
export const INSTAGRAM_HANDLE = "novaeventsshanghai";
export const INSTAGRAM_LINK = "https://www.instagram.com/novaeventsshanghai";
export const WECHAT_ID = "Novaevents";

export type SocialKey = "wa" | "ig" | "wc";

// ---- Music queue ----
export type Track = { title: string; ytId: string };

export const QUEUE: Track[] = [
  { title: "Anyma & Chris Avantgarde - Eternity", ytId: "UqbF1-hbjzs" },
  { title: "ARTBAT, Argy, Zafrir - Tibet", ytId: "hghqd1eBTYQ" },
  { title: "Tale Of Us - Time", ytId: "si6Ox8IuZeU" },
];
