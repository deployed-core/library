"use client";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import {
  ArrowUpRight,
  Layers3,
  Bookmark,
  Check,
  ChevronDown,
  LayoutGrid,
  Link2,
  Newspaper,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { guides, guidePath, healthcareTitle } from "../lib/guides";
import dynamic from "next/dynamic";
import { responsiveImage } from "../lib/media";
import {
  type Entry,
  batchSize,
  byPublication,
  kinds,
  labels,
  frameFor,
} from "../lib/model";
import { Card, Cover, LinkedIn, Mark, Save, Source, XLogo } from "./Card";

import { applicationNames, type Category } from "../lib/categories";
import { Brand, CorporateLink, Footer } from "./Brand";
import { ApplicationIcon } from "./Applications";

const Markdown = dynamic(() => import("react-markdown"));
const filters = ["all", ...kinds] as const;
const icons = {
  all: <LayoutGrid size={16} />,
  original: <Mark />,
  article: <Newspaper size={16} />,
  x: <XLogo />,
  linkedin: <LinkedIn />,
};
const orders = ["Latest", "Oldest", "Title A–Z"];
const savedKey = "deployed-library-saved";

function useMasonry(items: Entry[]) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!element) return;
    const cards = Array.from(element.children) as HTMLElement[];
    function arrange() {
      if (!element) return;
      const style = getComputedStyle(element);
      const columns = Number(style.getPropertyValue("--columns"));
      // The phone layout is a single column and can use normal document flow.
      if (columns === 1) {
        element.style.height = "";
        element.classList.add("arranged");
        return;
      }
      const gap = parseFloat(style.columnGap);
      const width = (element.clientWidth - gap * (columns - 1)) / columns;
      const heights = new Array<number>(columns).fill(0);
      const sizes = cards.map((card) => card.getBoundingClientRect().height);
      cards.forEach((card, i) => {
        const index = heights.indexOf(Math.min(...heights));
        card.style.left = index * (width + gap) + "px";
        card.style.top = heights[index] + "px";
        heights[index] += sizes[i] + gap;
      });
      element.style.height = Math.max(gap, ...heights) - gap + "px";
      element.classList.add("arranged");
    }
    const observer = new ResizeObserver(arrange);
    cards.forEach((card) => observer.observe(card));
    observer.observe(element);
    arrange();
    return () => observer.disconnect();
  }, [items]);
  return grid;
}

function Reader({
  item,
  category,
  close,
  save,
  saved,
}: {
  item: Entry;
  category: Category;
  close: () => void;
  save: () => void;
  saved: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copy, setCopy] = useState("");
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(copyTimer.current);
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  const frame = frameFor(item);
  return (
    <dialog
      ref={ref}
      aria-labelledby="reader-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="tools">
          <button className="icon" title="Close" onClick={close}>
            <X size={21} />
          </button>
          <span>{category.title}</span>
          <button
            className="icon copy-link"
            aria-label="Copy link"
            title="Copy link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                setCopy("Copied");
              } catch {
                setCopy("Select the URL above");
              }
              window.clearTimeout(copyTimer.current);
              copyTimer.current = window.setTimeout(() => setCopy(""), 2200);
            }}
          >
            {copy === "Copied" ? <Check size={18} /> : <Link2 size={19} />}
          </button>
          <small
            role="status"
            className="copy-status"
            data-success={copy === "Copied"}
          >
            {copy}
          </small>
          <Save save={save} saved={saved} />
        </div>
        <article className="page">
          <noscript>
            <style>{`main.wrap, .tools, header .search, header .links {display:none} dialog:not([open]) {display:block; position:static; max-height:none; margin:24px auto}`}</style>
            <a href={"/" + category.slug}>← {category.title}</a>
          </noscript>
          <h1 id="reader-title">{item.title}</h1>
          <p className="lede">{item.summary}</p>
          <div className="byline">
            <Source item={item} />
            {item.publishedAt && (
              <time title="Published" dateTime={item.publishedAt}>
                {new Date(item.publishedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </time>
            )}
          </div>
          {!frame && <Cover priority src={item.cover} />}
          {item.body && (
            <div className="prose">
              <Markdown
                components={{
                  a: (props) => (
                    <a {...props} target="_blank" rel="noreferrer" />
                  ),
                }}
              >
                {item.body}
              </Markdown>
            </div>
          )}
          {item.url && (
            <div className="original-link">
              <span>
                {frame
                  ? item.kind === "article"
                    ? "Original article"
                    : "Original post"
                  : "Full text available on the publisher’s site"}
              </span>
              <a href={item.url} target="_blank" rel="noreferrer">
                Open source <ArrowUpRight size={16} />
              </a>
            </div>
          )}
          {frame && (
            <iframe
              title={item.source + " original"}
              src={frame}
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
              allowFullScreen
            />
          )}
          <div className="tags">
            {[
              ...new Set([
                ...applicationNames(category, item.applications),
                ...item.tags,
              ]),
            ].map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          {category.slug === "healthcare" && (
            <div
              className="reading-links"
              role="navigation"
              aria-label="Related reading"
            >
              {guides
                .filter((g) =>
                  item.applications.some((id) => g.applications.includes(id)),
                )
                .map((g) => (
                  <a key={g.slug} href={guidePath(g.slug)}>
                    {g.title} →
                  </a>
                ))}
              <a href="/healthcare">All healthcare AI updates →</a>
            </div>
          )}
        </article>
      </div>
    </dialog>
  );
}

export default function Library({
  firstPage,
  pageHeads,
  allTopics,
  initial,
  category,
  directory,
}: {
  firstPage: Entry[];
  pageHeads: string[];
  allTopics: string[];
  initial?: Entry;
  category: Category;
  directory: Category[];
}) {
  const [selected, select] = useState(initial?.slug ?? "");
  const [items, setItems] = useState(firstPage);
  const [query, search] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [menu, setMenu] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [order, sort] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, showSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [application, setApplication] = useState("");
  const path = "/" + category.slug;
  const activeApplication = category.applications.find(
    (app) => app.id === application,
  );
  const savedHere = items.some((item) => saved.includes(item.slug));
  const input = useRef<HTMLInputElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const Heading = selected ? "h2" : "h1";
  const current =
    items.find((item) => item.slug === selected) ??
    (initial?.slug === selected ? initial : undefined);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(savedKey) || "[]");
      if (Array.isArray(stored)) setSaved(stored);
    } catch {}
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        setMenu("");
        input.current?.blur();
      }
      if (
        (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key === "k")) &&
        document.activeElement !== input.current
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    }
    function outside(e: Event) {
      if (!actions.current?.contains(e.target as Node)) setMenu("");
    }
    function sync() {
      select(location.pathname.split("/")[2] || "");
      if (location.pathname === path) {
        const query = new URLSearchParams(location.search);
        const app = query.get("application");
        setApplication(
          category.applications.find((a) => a.id === app)?.id || "",
        );
        showSaved(query.get("saved") === "1");
      }
    }
    sync();
    setReady(true);
    window.addEventListener("popstate", sync);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("popstate", sync);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [category, path]);
  useEffect(() => {
    if (ready && !selected) {
      const params = new URLSearchParams();
      if (application) params.set("application", application);
      if (onlySaved) params.set("saved", "1");
      const target = path + (params.size ? "?" + params : "");
      if (
        location.pathname === path &&
        location.pathname + location.search !== target
      )
        history.replaceState(null, "", target);
    }
  }, [ready, application, onlySaved, selected, path]);
  useEffect(() => {
    document.title = current
      ? current.title + " — Deployed Library"
      : (category.slug === "healthcare" ? healthcareTitle : category.title) +
        " — Deployed Library";
  }, [current, category.title, category.slug]);
  function toggle(slug: string) {
    const next = saved.includes(slug)
      ? saved.filter((x) => x !== slug)
      : [...saved, slug];
    setSaved(next);
    try {
      localStorage.setItem(savedKey, JSON.stringify(next));
    } catch {}
  }
  function open(slug: string) {
    history.pushState({ library: true }, "", path + "/" + slug);
    select(slug);
    setMenu("");
  }
  function close() {
    if (history.state?.library) history.back();
    else {
      history.replaceState(null, "", path);
      select("");
    }
  }
  function reset() {
    showSaved(false);
    setFilter("all");
    setApplication("");
    setTopics([]);
    search("");
    sort(0);
    setMenu("");
  }
  const criteria = JSON.stringify([
    query,
    filter,
    application,
    topics,
    onlySaved,
    order,
  ]);
  const [windowSize, setWindowSize] = useState({ criteria, limit: batchSize });
  const limit = windowSize.criteria === criteria ? windowSize.limit : batchSize;
  useEffect(() => {
    setWindowSize({ criteria, limit: batchSize });
  }, [criteria]);

  const matches = items.filter((item) => {
    if (
      (onlySaved && !saved.includes(item.slug)) ||
      (application && !item.applications.includes(application)) ||
      (filter !== "all" &&
        item.kind !== filter &&
        !(filter === "original" && item.source === "Deployed")) ||
      (topics.length && !topics.some((t) => item.tags.includes(t)))
    )
      return false;
    if (!query.trim()) return true;
    const text = [
      item.title,
      item.source,
      item.detail,
      item.summary,
      item.body,
      ...item.tags,
      ...applicationNames(category, item.applications),
    ]
      .join(" ")
      .toLowerCase();
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((term) => text.includes(term));
  });
  if (order === 1) matches.sort(byPublication(true));
  if (order === 2) matches.sort((a, b) => a.title.localeCompare(b.title));
  const visible = matches.slice(0, limit);
  const grid = useMasonry(visible);
  const sentinel = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState(false);
  const pageIndex = Math.ceil(items.length / batchSize);
  const hasMore = pageIndex < pageHeads.length;
  // Read until the current window is full. Alternate sorts and topic counts need the entire archive.
  const needsArchive = order !== 0 || menu === "topics";
  const shouldFetch = hasMore && (needsArchive || matches.length < limit);
  useEffect(() => {
    if (!shouldFetch || loadError) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const response = await fetch(
        "/feeds/" + category.slug + "/" + (pageIndex + 1) + ".json",
        { signal },
      );
      if (!response.ok) throw Error("Feed unavailable");
      const page: Entry[] = await response.json();
      if (page[0]?.slug !== pageHeads[pageIndex]) throw Error("Feed changed");
      if (!signal.aborted) setItems((previous) => previous.concat(page));
    }
    load().catch(() => {
      if (!signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [shouldFetch, loadError, category.slug, pageIndex, pageHeads]);

  const canExpand =
    matches.length > limit || (hasMore && !needsArchive && !shouldFetch);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !canExpand || selected || loadError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setWindowSize({ criteria, limit: limit + batchSize });
        }
      },
      { rootMargin: "0px 0px 420px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [criteria, limit, canExpand, selected, loadError]);

  function topic(t: string) {
    setTopics(
      topics.includes(t) ? topics.filter((x) => x !== t) : [...topics, t],
    );
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Search library"
              placeholder={"Search " + category.title + "…"}
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              ref={input}
            />
            {query ? (
              <button
                className="icon"
                title="Clear search"
                onClick={() => search("")}
              >
                <X size={16} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          <div className="links">
            <button
              aria-pressed={onlySaved}
              onClick={() => {
                reset();
                showSaved(!onlySaved);
              }}
            >
              <Bookmark size={17} fill={onlySaved ? "currentColor" : "none"} />
              Saved
            </button>
            <CorporateLink />
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="intro">
          <div>
            {directory.length > 1 && (
              <div className="collection-nav">
                <select
                  aria-label="Switch collection"
                  value={category.slug}
                  onChange={(e) => location.assign("/" + e.target.value)}
                >
                  {directory.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Heading>
              {onlySaved ? "Saved in " + category.title : category.title}
            </Heading>
            <p>
              {onlySaved
                ? "Your collection on this device."
                : category.description}
            </p>
          </div>
          {category.illustration && (
            <img
              loading="lazy"
              {...responsiveImage(
                category.illustration,
                "(max-width: 1150px) 42vw, 495px",
              )}
              alt=""
              referrerPolicy="no-referrer"
            />
          )}
        </section>
        <nav aria-label="Browse library">
          <div className="kinds">
            {filters.map((k) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {icons[k]}
                {k === "all" ? "All" : labels[k]}
              </button>
            ))}
          </div>
          <div className="actions" ref={actions}>
            {!!category.applications.length && (
              <button
                className={
                  "application-picker" + (activeApplication ? " active" : "")
                }
                aria-label="Filter by application"
                aria-expanded={menu === "apps"}
                onClick={() => setMenu(menu === "apps" ? "" : "apps")}
              >
                <Layers3 size={15} /> Applications <ChevronDown size={14} />
              </button>
            )}
            {menu === "apps" && (
              <div className="popup sort application-menu">
                <button
                  onClick={() => {
                    setApplication("");
                    setMenu("");
                  }}
                >
                  All applications {!application && <Check size={15} />}
                </button>
                {category.applications.map((app) => (
                  <button
                    key={app.id}
                    aria-pressed={app.id === application}
                    onClick={() => {
                      setApplication(app.id);
                      setMenu("");
                    }}
                  >
                    <ApplicationIcon id={app.id} size={16} />
                    {app.name}
                    {app.id === application && <Check size={15} />}
                  </button>
                ))}
              </div>
            )}
            {!!allTopics.length && (
              <button
                aria-label="Filters"
                aria-expanded={menu === "topics"}
                className={topics.length ? "active" : ""}
                onClick={() => setMenu(menu === "topics" ? "" : "topics")}
              >
                <SlidersHorizontal size={16} />
                <span>Filters</span>
                {topics.length || null}
              </button>
            )}
            <button
              aria-label="Sort"
              aria-expanded={menu === "sort"}
              onClick={() => setMenu(menu === "sort" ? "" : "sort")}
            >
              {orders[order]}
              <ChevronDown size={15} />
            </button>
            {menu === "topics" && (
              <div className="popup topics">
                <div>
                  <strong>Filter by topic</strong>
                  <button onClick={() => setTopics([])}>Clear</button>
                </div>
                <div className="choices">
                  {allTopics.map((t) => (
                    <button
                      key={t}
                      aria-pressed={topics.includes(t)}
                      onClick={() => topic(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button className="primary" onClick={() => setMenu("")}>
                  Show {matches.length}{" "}
                  {matches.length === 1 ? "result" : "results"}
                </button>
              </div>
            )}
            {menu === "sort" && (
              <div className="popup sort">
                {orders.map((o, i) => (
                  <button
                    key={o}
                    onClick={() => {
                      sort(i);
                      setMenu("");
                    }}
                  >
                    {o}
                    {i === order && <Check size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>
        {(activeApplication || topics.length > 0) && (
          <div className="chosen">
            {activeApplication && (
              <button onClick={() => setApplication("")}>
                {activeApplication.name}
                <X size={14} />
              </button>
            )}
            {topics.map((t) => (
              <button key={t} onClick={() => topic(t)}>
                {t} <X size={14} />
              </button>
            ))}
          </div>
        )}
        <div className="grid" ref={grid}>
          {visible.map((item, index) => (
            <Card
              priority={index === 0 && !current}
              key={item.slug}
              category={category}
              item={item}
              save={() => toggle(item.slug)}
              saved={saved.includes(item.slug)}
              open={() => open(item.slug)}
            />
          ))}
        </div>
        {canExpand && <div aria-hidden="true" ref={sentinel} />}
        {loadError && (
          <button className="primary" onClick={() => setLoadError(false)}>
            Retry loading posts
          </button>
        )}
        {!matches.length && !shouldFetch && !loadError && (
          <div className="empty">
            <h2>
              {onlySaved && !savedHere
                ? "No saved posts yet"
                : "No matching posts"}
            </h2>
            <p>
              {onlySaved && !savedHere
                ? "Select the bookmark on any card to save it here."
                : "Try a different keyword or clear the filters."}
            </p>
            <button className="primary" onClick={reset}>
              Browse all
            </button>
          </div>
        )}
        <Footer />
      </main>
      {current && (
        <Reader
          item={current}
          category={category}
          key={current.slug}
          close={close}
          save={() => toggle(selected)}
          saved={saved.includes(selected)}
        />
      )}
    </>
  );
}
