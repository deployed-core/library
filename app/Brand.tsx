import { mediaUrl } from "../lib/media";
import { guides, guidePath } from "../lib/guides";
import { ArrowUpRight } from "lucide-react";
export function Brand() {
  return (
    <a className="brand" href="/healthcare" aria-label="AI in Healthcare">
      <img
        width={121}
        height={26}
        src={mediaUrl("/assets/logo.png", 364)}
        alt="Deployed"
      />
      <span>Library</span>
    </a>
  );
}
export function CorporateLink() {
  return (
    <a
      className="corporate"
      href="https://deployed.md"
      target="_blank"
      rel="noreferrer"
    >
      Deployed Labs <ArrowUpRight size={15} />
    </a>
  );
}
export function Footer() {
  return (
    <>
      <div
        className="reading-links"
        role="navigation"
        aria-label="Healthcare AI reading guides"
      >
        {guides.map((guide) => (
          <a key={guide.slug} href={guidePath(guide.slug)}>
            {guide.label}
          </a>
        ))}
        <a href="/healthcare.xml">RSS feed</a>
      </div>
      <footer>
        <a href="https://deployed.md">© Deployed Labs</a>
        <a href="/credits.txt" target="_blank" rel="noreferrer">
          Image credits
        </a>
      </footer>
    </>
  );
}
