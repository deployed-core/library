# Contributing to Deployed Library

## Publishing Healthcare content

The editorial team can send Astra a public link or an original article with a preferred application, summary and cover. Review the card, reader and share preview before merging. All files committed to this repository are public.

- [Healthcare settings](content/healthcare/category.json) define the application IDs and labels.
- [Original articles](content/healthcare/articles) use Markdown with JSON metadata between two lines containing `---`. Copy an existing file, change the slug and metadata, and write the article below the closing delimiter.
- [References](content/healthcare/references) use one JSON file per URL. X and LinkedIn posts use their platform embeds. The reader always includes a source link because publishers can restrict framing, require login or change their policies.
- Put public images in `public/assets/`. Reference them as `/assets/file.webp`. Each page has a 1200 × 630 PNG in `/preview/<slug>.png`. The build combines the title and source with local artwork, using the category illustration for remote covers.
- Slugs must match filenames and be unique across the library. Keep them stable so bookmarks and shared links work. Use Unix milliseconds for `added` and `updated`. Update the latter when editing a post to refresh its share image URL.

### Publication dates

The feed displays 24 cards at a time. Latest and Oldest use the source’s original publication date in `publishedAt`. Use an ISO date such as `2026-01-07` or a timestamp with an explicit time zone. Keep this value unchanged when correcting or updating a post. Original articles require a publication date.

The importer checks publication metadata and can recover timestamps from X and LinkedIn IDs. Verify the result against the source and use `--date=2026-01-07` to supply or correct a date. For undated references, keep `publishedAt` set to `null`. These appear after all dated entries in both directions.

### Import a link locally

```sh
npm run add -- 'https://example.org/article' --application=diagnostics
```

The importer reads public page metadata and creates a private draft in `data/drafts/`. Review the title, summary, image, source, embed permissions and application IDs before adding it to the site. Use `--slug=short-name` to choose the URL or repeat `--application` for multiple applications. If the publisher blocks metadata retrieval, prepare the JSON from an existing reference and verify the source manually.

```sh
npm run add -- --from-draft=short-name --publish
```

Replace `short-name` with the draft filename without its extension. For an already reviewed link, `--publish` can also be supplied with the URL. It writes a local content file and never pushes or deploys. A duplicate URL or existing file stops the import. To edit an existing published reference, edit its file directly.

Only visible categories and published entries are exported. Keep private drafts and legacy databases under the Git-ignored `data/` directory. Files in `content/` are part of Git history even if hidden. Everything in `public/` is served. Saved posts live in each reader's browser.

## Reviewing changes

Follow the [local setup instructions](README.md#quick-start). Run the same checks as GitHub Actions before submitting a change.

```sh
npm run verify
npx playwright install chromium
npm run test:browser
```

The browser tests start a local Cloudflare Pages server and block external requests. They check redirects, mobile layouts, filters, saved posts, direct links, iframe destinations and share images. For a new reference, also open the source manually to verify attribution and whether it permits embedding.

When changing content, keep the application IDs in sync with the category settings. Use public information and remove personal health information from examples and screenshots. Include the affected URLs and any relevant screenshots in the pull request.
