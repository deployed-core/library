import sharp from "sharp";
import { categories, entries } from "../../../lib/store";
import { coverWidths, mediaUrl } from "../../../lib/media";

export const dynamic = "force-static";
export const dynamicParams = false;

function variants() {
  const sources = new Set([
    ...categories().map((c) => c.illustration),
    ...entries().map((item) => item.cover),
  ]);
  const files = new Map<string, { source: string; width: number }>();
  function add(source: string, width: number) {
    files.set(mediaUrl(source, width).split("/").pop()!, { source, width });
  }
  for (const source of sources) {
    if (source.startsWith("/assets/"))
      for (const width of coverWidths) add(source, width);
  }
  add("/assets/logo.png", 364);
  add("/assets/mark.png", 52);
  return files;
}

export function generateStaticParams() {
  return Array.from(variants().keys(), (file) => ({ file }));
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const variant = variants().get(file);
  if (!variant) return new Response(null, { status: 404 });
  const { source, width } = variant;
  const data = await sharp("public" + source)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: width < 400 ? 95 : 80 })
    .toBuffer();
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "image/webp" },
  });
}
