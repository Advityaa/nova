// Sends people to the external ticketing provider for an event.
// When no link has been set in the admin yet, shows a disabled placeholder.
export default function BuyTicketsButton({
  url,
  className = "co",
}: {
  url?: string;
  className?: string;
}) {
  if (!url) {
    return (
      <button className={className} disabled>
        Tickets coming soon
      </button>
    );
  }
  return (
    <a
      className={`${className} buy-link`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      Buy tickets →
    </a>
  );
}
