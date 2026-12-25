import { guides } from "../../../lib/guides";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { categories, entries, findEntry } from "../../../lib/store";
import { libraryOrigin } from "../../../lib/origin";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...categories(),
    ...entries(),
    ...guides.map((g) => ({ slug: "guide-" + g.slug })),
  ].map(({ slug }) => ({
    slug: slug + ".png",
  }));
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug: file } = await params;
  if (!file.endsWith(".png")) return new Response(null, { status: 404 });
  const slug = file.slice(0, -4);
  const entry = findEntry(slug);
  const guide = guides.find((g) => "guide-" + g.slug === slug);
  const category = categories().find(
    (c) => c.slug === (guide ? "healthcare" : (entry?.category ?? slug)),
  );
  if (!category) return new Response("Not found", { status: 404 });
  const title = guide?.title || entry?.title || category.title;
  const cover = [entry?.cover, category.illustration].find(
    (src) => src && /^\/assets\/[\w-]+\.(webp|png|jpg)$/.test(src),
  );
  const [serif, sans, logo, art] = await Promise.all([
    readFile(
      join(
        process.cwd(),
        "node_modules/@fontsource/newsreader/files/newsreader-latin-400-normal.woff",
      ),
    ),
    readFile(
      join(
        process.cwd(),
        "node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff",
      ),
    ),
    sharp("public/assets/logo.png").resize(530).png().toBuffer(),
    (cover
      ? sharp("public" + cover).resize(480, 630, {
          position: cover.endsWith("hospital.webp") ? "east" : "centre",
        })
      : sharp("public/assets/skyline.webp")
          .resize(510)
          .linear([0.976, 0.965, 0.953], [1, 1, 1])
    )
      .jpeg()
      .toBuffer()
      .catch(() => null),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f9f6f3",
        color: "#001033",
        fontFamily: "Instrument",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 58,
          width: cover ? 720 : 1200,
        }}
      >
        <img
          width={220}
          height={48}
          src={"data:image/png;base64," + logo.toString("base64")}
        />
        <div
          style={{
            display: "flex",
            fontFamily: "Newsreader",
            letterSpacing: "-0.035em",
            fontSize:
              title.length > 140
                ? 36
                : title.length > 105
                  ? 42
                  : title.length > 65
                    ? 54
                    : 72,
            lineHeight: 1.07,
            wordBreak: "break-word",
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 24 }}>
          {entry?.source && entry.source !== "Deployed"
            ? entry.source.slice(0, 22) + "  ·  "
            : ""}
          {libraryOrigin.host}
        </div>
      </div>
      {art && (
        <img
          width={cover ? 480 : 510}
          height={cover ? 630 : 170}
          style={cover ? {} : { position: "absolute", right: 20, bottom: 0 }}
          src={"data:image/jpeg;base64," + art.toString("base64")}
        />
      )}
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "no-cache" },
      fonts: [
        { name: "Newsreader", data: serif, weight: 400 },
        { name: "Instrument", data: sans, weight: 500 },
      ],
    },
  );
}
