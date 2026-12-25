import type { Entry } from "./model";

export const healthcareTitle = "Healthcare AI Updates, Research & Use Cases";
export const guides = [
  {
    slug: "clinic-owners",
    label: "Clinic owners",
    title: "AI for clinic owners",
    description:
      "Explore AI for appointment scheduling, claims and clinical notes. Compare the work a tool saves with the review time it adds for your team.",
    sections: [
      [
        "Where does the queue start?",
        "Follow one delayed appointment from the first call to the completed visit. If the wait starts with rescheduling, look at slot matching. If the visit is over and the chart is still open, start with documentation.",
      ],
      [
        "What would a pilot measure?",
        "Pick one workflow and count staff minutes per completed task before a trial. Include corrections and handoffs. For claims, track how often a draft comes back to the billing team. For scheduling, track how many offered slots patients actually use.",
      ],
    ],
    applications: ["operations", "claims", "revenue", "documentation"],
  },
  {
    slug: "doctors",
    label: "Doctors",
    title: "AI for doctors in clinical practice",
    description:
      "Follow clinical AI research on ambient scribes, imaging and decision support. See what researchers measured and where clinicians still review the work.",
    sections: [
      [
        "What changed during the visit?",
        "An ambient scribe can change when a doctor writes a note and how much time goes into checking it. Read the consultation example alongside the study of after-hours documentation. Look for which parts of the work each account includes.",
      ],
      [
        "Which outcome did the study measure?",
        "For an imaging study, separate the number of reads from the number of patients screened and the number of findings. For a clinical assistant, check who evaluated the answers and whether the questions reflect your specialty.",
      ],
    ],
    applications: ["documentation", "diagnostics", "decisions", "engagement"],
  },
  {
    slug: "research",
    label: "Research & technology",
    title: "Healthcare AI research and technology updates",
    description:
      "Track healthcare AI models, data tools and clinical studies. Compare early demonstrations with evaluations in real healthcare workflows.",
    sections: [
      [
        "What did the model see?",
        "Start with the input. A system that searches hospital records, one that interprets images and one that matches trial criteria face different tests. Look for the source of the data, the comparison group and how missing information was handled.",
      ],
      [
        "How far has the work progressed?",
        "Use launch posts to find new tools. Follow the original sources to distinguish a demo from a retrospective evaluation or a prospective trial. When comparing results, record who used the system and which decisions remained with the team.",
      ],
    ],
    applications: ["research", "diagnostics", "decisions", "operations"],
  },
  {
    slug: "archive",
    label: "All updates",
    title: "Healthcare AI archive",
    description:
      "Browse every article, study and source in the Deployed Library by original publication date. Undated sources appear last.",
    sections: [],
    applications: [],
  },
];

export type Guide = (typeof guides)[number];
export function guideEntries(guide: Guide, items: Entry[]) {
  return items.filter(
    (item) =>
      !guide.applications.length ||
      item.applications.some((id) => guide.applications.includes(id)),
  );
}
export function guidePath(slug: string) {
  return "/healthcare/guides/" + slug;
}
