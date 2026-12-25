import { categories, entries } from "../../../../lib/store";
import { batchSize } from "../../../../lib/model";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return categories().flatMap(({ slug: category }) =>
    Array.from(
      { length: Math.max(1, Math.ceil(entries(category).length / batchSize)) },
      (_, index) => ({
        category,
        file: index + 1 + ".json",
      }),
    ),
  );
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ category: string; file: string }> },
) {
  const { category, file } = await params;
  const start = (Number(file.split(".")[0]) - 1) * batchSize;
  return Response.json(entries(category).slice(start, start + batchSize));
}
