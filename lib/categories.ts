export type Application = { id: string; name: string };
export type Category = {
  slug: string;
  title: string;
  description: string;
  illustration: string;
  applications: Application[];
  visible: boolean;
  updated: number;
};
export const defaultCategory = "healthcare";
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 68)
    .replace(/^-|-$/g, "");
}
export function applicationNames(
  category: Category | undefined,
  ids: string[],
) {
  return (
    category?.applications
      .filter((app) => ids.includes(app.id))
      .map((app) => app.name) ?? []
  );
}
