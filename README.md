# Deployed Library

[![Library checks](https://github.com/deployed-core/library/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/deployed-core/library/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A curated directory of enterprise AI use cases from [Deployed](https://deployed.md). The first collection, **AI in Healthcare**, brings together original articles, research, and posts from X and LinkedIn.

The library opens directly at `/healthcare`. Readers can search the collection, filter by clinical or operational application, and save entries in their browser. Each entry opens in an overlay with a dedicated URL and a custom 1200 × 630 share image.

## Quick start

Use npm and the Node.js version in [`.node-version`](.node-version).

```sh
git clone https://github.com/deployed-core/library.git
cd library
npm ci
npm run dev
```

Open [the local Healthcare feed](http://127.0.0.1:3000/healthcare). The site builds from files in Git and requires no database, API keys or editor login.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run add -- '<url>'` | Import a public link as a local draft |
| `npm run verify` | Check types, run unit tests and build the static export |
| `npm start` | Preview the built site with Cloudflare Wrangler |
| `npm run test:browser` | Test the built site in Chromium after running `npx playwright install chromium` |

## Repository guide

| Path | Contents |
| --- | --- |
| [app/](app/) | Next.js routes, feed, reader and share images |
| [content/healthcare/](content/healthcare/) | Category settings, Markdown articles and JSON references |
| [lib/](lib/) | Content validation, loading and metadata extraction |
| [scripts/](scripts/) | Local publishing tools |
| [public/](public/) | Artwork, redirects and response headers |
| [tests/](tests/) | Content, import and browser checks |

See [Contributing](CONTRIBUTING.md) for the editorial workflow, draft handling and review checklist.

## Search and subscriptions

The [search and publishing plan](docs/search.md) covers audience guides, editorial priorities and how to measure discovery. Each build refreshes the complete archive, sitemap and RSS feed.

## Deployment

Next.js exports static HTML, assets and a sitemap to `out/`. The target domain is `library.deployed.md`. Once connected to GitHub, Cloudflare Pages builds `main` with `npm run build`. The [deployment guide](docs/deployment.md) covers the initial connection and DNS setup.

## License

[MIT](LICENSE) © 2026 Deployed Labs. Linked publications and social posts belong to their respective owners.
