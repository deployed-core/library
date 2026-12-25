# How readers find the Healthcare AI library

Use the [Healthcare feed](https://library.deployed.md/healthcare) for the latest published work. The three reading guides answer different questions. Their reading lists update from the application IDs on each entry. Edit [the guide definitions](../lib/guides.ts) when the coverage changes.

| Reader | Question to answer | Destination |
| --- | --- | --- |
| Clinic owner | Which part of my practice could benefit, and what should I measure? | `/healthcare/guides/clinic-owners` |
| Doctor | What changed for clinicians, and what did the study measure? | `/healthcare/guides/doctors` |
| Healthcare AI practitioner | What data did the system use, and where has it been tested? | `/healthcare/guides/research` |

Every published entry has a direct HTML link from `/healthcare/guides/archive`. Readers can subscribe to `/healthcare.xml` for up to 50 recent entries. Keep filters for browsing. Only create another guide when it can answer a distinct question with several relevant sources.

## First four weeks

These are editorial hypotheses. Use search data to decide which to expand.

| Week | Question | What to publish | Existing material to connect |
| --- | --- | --- | --- |
| 1 | How do you measure whether an AI scribe saves time in a small clinic? | A worksheet covering editing minutes, after-hours time and cost per signed note. Label illustrative numbers and cite evidence for reported outcomes. | Consultation walkthrough, after-hours documentation study |
| 2 | Can AI scheduling reduce clinic wait times? | A worked example distinguishing time to appointment, waiting room delays and no-shows. Identify which metric the evidence supports. | Appointment scheduling reference, clinic owner guide |
| 3 | What does a lower reading workload mean for radiologists? | A visual explanation separating reading counts, screening volume and outcomes. Include the comparison group and limitations. | Mammography analysis, imaging models reference |
| 4 | Which healthcare AI launches have been tested in practice? | A dated roundup that follows each announcement to its underlying study or deployment record. Mark missing evidence explicitly. | Openpipe, TrialGPT and the research guide |

For every original article, identify the setting, link the primary source at the claim, explain limitations and attribute any real author or reviewer accurately. Keep the source publication date distinct from the date we edited the entry. Add links to related reading where the reader would naturally have a follow-up question. See [publishing instructions](../CONTRIBUTING.md).

## Measure after deployment

1. Verify the library in [Google Search Console](https://search.google.com/search-console). Use the existing domain property if it covers this subdomain. Submit [the sitemap](https://library.deployed.md/sitemap.xml).
2. Inspect the feed, three guide URLs and an original article. Check the selected canonical URL, rendered text and index status. Run an original article through the [Rich Results Test](https://search.google.com/test/rich-results).
3. Link to the most relevant guide from the main Deployed site and related reports. Share individual articles with the communities that contributed the source material.
4. Every 28 days compare non-brand clicks, impressions and click-through rate by landing page and query. Filter to this subdomain. Review queries containing terms like “clinic scheduling”, “AI scribe” and “healthcare AI research”. Record the baseline before setting targets.
5. For queries with impressions and few clicks, compare the search question with the title and opening paragraph. For pages without impressions, inspect indexing and internal links first. Track returning readers separately if site analytics are available.

## Reference points

[Curbside Stack](https://curbsidestack.com/) starts with practice owners’ buying questions. [The American College of Radiology](https://www.acr.org/Data-Science-and-Informatics/AI-in-Your-Practice/AI-Use-Cases) organizes its examples around concrete clinical tasks. The library combines those approaches with dated coverage and original analysis.

Google documents [crawlable lazy loading](https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading) and [article structured data](https://developers.google.com/search/docs/appearance/structured-data/article).
