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
import Markdown from "react-markdown";
import { type Entry, kinds, labels, frameFor } from "../lib/model";
import { Card, Cover, LinkedIn, Mark, Save, Source, XLogo } from "./Card";

import { applicationNames, type Category } from "../lib/categories";
import { Brand, CorporateLink, Footer } from "./Brand";
import { ApplicationIcon } from "./Applications";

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
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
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
            className="icon"
            title="Copy link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                setCopy("Copied");
              } catch {
                setCopy("Select the URL above");
              }
              setTimeout(() => setCopy(""), 2200);
            }}
          >
            {copy === "Copied" ? <Check size={18} /> : <Link2 size={19} />}
            <small role="status">{copy}</small>
          </button>
          <Save save={save} saved={saved} />
        </div>
        <div className="page">
          <h1 id="reader-title">{item.title}</h1>
          <p className="lede">{item.summary}</p>
          <div className="byline">
            <Source item={item} />
            <time title="Added to the library">
              {new Date(item.added).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}
            </time>
          </div>
          {!frame && <Cover src={item.cover} />}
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
        </div>
      </div>
    </dialog>
  );
}

export default function Library({
  items,
  initial = "",
  category,
  directory,
}: {
  items: Entry[];
  initial?: string;
  category: Category;
  directory: Category[];
}) {
  const [selected, select] = useState(initial);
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
  const current = items.find((item) => item.slug === selected);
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
      : category.title + " — Deployed Library";
  }, [current, category.title]);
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
  if (order === 1) matches.reverse();
  if (order === 2) matches.sort((a, b) => a.title.localeCompare(b.title));
  const grid = useMasonry(matches);
  const allTopics = [...new Set(items.flatMap((x) => x.tags))].sort();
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
            <h1>{onlySaved ? "Saved in " + category.title : category.title}</h1>
            <p>
              {onlySaved
                ? "Your collection on this device."
                : category.description}
            </p>
          </div>
          {category.illustration && (
            <img
              src={category.illustration}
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
          {matches.map((item) => (
            <Card
              key={item.slug}
              category={category}
              item={item}
              save={() => toggle(item.slug)}
              saved={saved.includes(item.slug)}
              open={() => open(item.slug)}
            />
          ))}
        </div>
        {!matches.length && (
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
