"use client";
import { Bookmark, Globe, ArrowUpRight, Play } from "lucide-react";
import { type Category, applicationNames } from "../lib/categories";
import { cardSizes, mediaUrl, responsiveImage } from "../lib/media";
import { useEffect, useRef, useState } from "react";
import { readingTime, type Entry } from "../lib/model";

export function XLogo() {
  return (
    <svg
      width="16"
      height="16"
      fill="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M18.9 2H22l-7.1 8.1L23.3 22h-6.6l-5.2-7.2L5.2 22H2l8-9.1L1.8 2h6.8l4.7 6.5L18.9 2Zm-1.1 18h1.9L7.5 3.9H5.4L17.8 20Z" />
    </svg>
  );
}
export function LinkedIn() {
  return (
    <svg
      width="17"
      height="17"
      fill="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M3.5 1h17A2.5 2.5 0 0 1 23 3.5v17a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 1 20.5v-17A2.5 2.5 0 0 1 3.5 1Zm2.9 3.1a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM4.8 9.4h3.3V20H4.8zm5.3 0h3.2v1.45c.62-1 1.7-1.73 3.26-1.73 3.4 0 4.04 2.13 4.04 4.9V20h-3.33v-5.28c0-1.26-.02-2.87-1.79-2.87-1.81 0-2.08 1.37-2.08 2.78V20h-3.3Z"
      />
    </svg>
  );
}
export function Mark() {
  return (
    <img
      width="17"
      height="16"
      className="mark"
      alt=""
      src={mediaUrl("/assets/mark.png", 52)}
    />
  );
}
function useNearbyImage(defer: boolean) {
  // Native lazy loading can still fetch several screens of large publisher images.

  const ref = useRef<HTMLImageElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    const image = ref.current;
    if (!image || !defer || nearby) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearby(true);
          observer.disconnect();
        }
      },
      { rootMargin: "360px" },
    );
    observer.observe(image);
    return () => observer.disconnect();
  }, [defer, nearby]);
  return { ref, load: !defer || nearby };
}
export function Cover({
  src,
  card = false,
  priority = false,
}: {
  src: string;
  card?: boolean;
  priority?: boolean;
}) {
  const { ref, load } = useNearbyImage(card && !priority);
  const [error, setError] = useState("");
  return src && error !== src ? (
    <img
      className="cover"
      ref={ref}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      referrerPolicy="no-referrer"
      {...(!load
        ? {}
        : responsiveImage(
            src,
            card ? cardSizes : "(max-width: 735px) 89vw, 620px",
          ))}
      alt=""
      onError={() => setError(src)}
    />
  ) : null;
}
export function Source({ item }: { item: Entry }) {
  const { ref, load } = useNearbyImage(Boolean(item.avatar));
  const [error, setError] = useState("");
  const social = item.kind === "x" || item.kind === "linkedin";
  if (social)
    return (
      <div className="source social-source">
        {item.avatar && item.avatar !== error ? (
          <img
            ref={ref}
            src={load ? item.avatar : undefined}
            loading="lazy"
            alt=""
            onError={() => setError(item.avatar)}
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="avatar">{item.source.slice(0, 1)}</span>
        )}
        <div>
          <strong>{item.source}</strong>
          <small>{item.detail || (item.kind === "x" ? "X" : "LinkedIn")}</small>
        </div>
        <span className={"network " + item.kind}>
          {item.kind === "x" ? <XLogo /> : <LinkedIn />}
        </span>
      </div>
    );
  return (
    <div className="source">
      {item.kind === "original" || item.source === "Deployed" ? (
        <Mark />
      ) : item.source === "AWS" ? (
        <span className="aws">aws</span>
      ) : (
        <Globe size={15} />
      )}
      <strong>{item.source}</strong>
      {item.kind === "original" ? (
        <>
          <span>·</span>
          {readingTime(item)}
        </>
      ) : (
        <ArrowUpRight size={14} />
      )}
    </div>
  );
}
export function Save({ saved, save }: { saved: boolean; save: () => void }) {
  return (
    <button
      className="icon save"
      title={saved ? "Remove from saved" : "Save to library"}
      aria-pressed={saved}
      onClick={save}
    >
      <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Card({
  item,
  category,
  priority = false,
  saved = false,
  save,
  open,
}: {
  item: Entry;
  category?: Category;
  priority?: boolean;
  saved?: boolean;
  save?: () => void;
  open?: () => void;
}) {
  const social = item.kind === "x" || item.kind === "linkedin";
  return (
    <article className={"card " + (social ? "social" : "story")}>
      {!social && <Cover card priority={priority} src={item.cover} />}
      <div className="content">
        <Source item={item} />
        {social ? (
          <>
            <p>{item.summary || item.title}</p>
            {item.cover && (
              <div className="social-cover">
                <Cover card priority={priority} src={item.cover} />
                {item.cover.includes("videocover") && (
                  <Play size={28} fill="white" />
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <h2>{item.title || "Untitled article"}</h2>
            {(item.kind === "original" || !item.cover) && <p>{item.summary}</p>}
          </>
        )}
        <div className="bottom">
          <div className="tags">
            {[
              ...new Set([
                ...applicationNames(category, item.applications),
                ...item.tags,
              ]),
            ]
              .slice(0, 2)
              .map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
          </div>
          {save && <Save saved={saved} save={save} />}
        </div>
        {open && (
          <a
            className="hit"
            href={"/" + item.category + "/" + item.slug}
            aria-label={item.title}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              open();
            }}
          />
        )}
      </div>
    </article>
  );
}
