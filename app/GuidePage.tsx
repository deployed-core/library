import { Brand, Footer } from "./Brand";
import type { Guide } from "../lib/guides";
import type { Entry } from "../lib/model";

export function GuidePage({ guide, items }: { guide: Guide; items: Entry[] }) {
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
          <a href="/healthcare">All posts →</a>
        </div>
      </header>
      <main className="guide wrap">
        <h1>{guide.title}</h1>
        <p className="lede">{guide.description}</p>
        {guide.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        <h2>{guide.sections.length ? "Related reading" : "All entries"}</h2>
        <ol>
          {items.map((item) => (
            <li key={item.slug}>
              <small>
                {item.kind === "original" ? "Deployed Labs" : item.source}
                {item.publishedAt && (
                  <>
                    {" "}
                    ·{" "}
                    <time dateTime={item.publishedAt}>
                      {new Date(item.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </time>
                  </>
                )}
              </small>
              <h3>
                <a href={"/healthcare/" + item.slug}>{item.title}</a>
              </h3>
              {guide.sections.length > 0 && <p>{item.summary}</p>}
            </li>
          ))}
        </ol>
        <Footer />
      </main>
    </>
  );
}
