import type { SketchName } from "@/content/types";

export type Json = string | boolean | Json[] | { [key: string]: Json };
export type Item = { [key: string]: Json };

type Base = { key: string; label: string; hint?: string; optional?: boolean };

export type TextField = Base & {
  kind: "text";
  long?: boolean;
  format?: "email" | "phone" | "url" | "month" | "year" | "slug";
  /** The key of an earlier date, which this one cannot come before. */
  after?: string;
  /** Left empty, it is made from the field with this key. */
  from?: string;
};

export type ListField = Base & {
  kind: "list";
  /** What one item is called. */
  one: string;
  fields: Field[];
  /** The fields that name an item. */
  title: string[];
  /** No two items may have the same value here. */
  unique?: string[];
  min?: number;
  /** Sorted by the date with this key, newest first. */
  newest?: string;
  /** Short items are always open. */
  flat?: boolean;
};

export type GroupField = Base & { kind: "group"; fields: Field[] };

export type Field =
  | TextField
  | ListField
  | GroupField
  | (Base & { kind: "choice"; options: string[] })
  | (Base & { kind: "yes" })
  /** Texts with a comma between them. */
  | (Base & { kind: "words" })
  /** Texts on their own lines. */
  | (Base & { kind: "lines" })
  | (Base & { kind: "cover" })
  | (Base & { kind: "cv" });

export const sketchNames: SketchName[] = [
  "banking",
  "security",
  "timesheet",
  "candidates",
  "cases",
  "clients",
  "employees",
];

export const sectionIds = [
  "profile",
  "projects",
  "jobs",
  "education",
  "training",
  "services",
  "skills",
] as const;

export type SectionId = (typeof sectionIds)[number];

export type Section = {
  title: string;
  /** Where to see it on the site. */
  page: string;
  note?: string;
  field: GroupField | ListField;
};

const names = (one: string, rest: Omit<ListField, "key" | "label" | "kind" | "one">): ListField => ({
  key: "",
  label: "",
  kind: "list",
  one,
  ...rest,
});

/** Everything that the admin page can change. Each section is a file in src/content/data. */
export const sections: Record<SectionId, Section> = {
  profile: {
    title: "Profile",
    page: "/",
    field: {
      key: "",
      label: "",
      kind: "group",
      fields: [
        { key: "isPlaceholder", label: "Hide the site from search engines", kind: "yes" },
        { key: "siteUrl", label: "Address of the site", kind: "text", format: "url" },
        { key: "name", label: "Name", kind: "text" },
        { key: "role", label: "Role", kind: "text" },
        { key: "headline", label: "Headline", hint: "The large text on the home page", kind: "text" },
        { key: "intro", label: "Intro", hint: "Under the headline, and in search results", kind: "text", long: true },
        { key: "about", label: "About you", hint: "Start a new line for each paragraph", kind: "lines" },
        { key: "location", label: "Location", kind: "text" },
        { key: "email", label: "Email", kind: "text", format: "email" },
        { key: "phone", label: "Phone", kind: "text", format: "phone", optional: true },
        { key: "contactNote", label: "Text on the Contact page", kind: "text", long: true },
        { key: "cvUrl", label: "CV", kind: "cv", optional: true },
        {
          key: "social",
          label: "Links",
          kind: "list",
          one: "link",
          title: ["label"],
          unique: ["label"],
          optional: true,
          flat: true,
          fields: [
            { key: "label", label: "Name", kind: "text" },
            { key: "url", label: "Address", kind: "text", format: "url" },
          ],
        },
      ],
    },
  },
  projects: {
    title: "Projects",
    page: "/projects",
    note: "The first two are on the home page.",
    field: names("project", {
      title: ["title"],
      unique: ["title", "slug"],
      min: 2,
      fields: [
        { key: "title", label: "Title", kind: "text" },
        {
          key: "slug",
          label: "Page address",
          hint: "What comes after /projects/. Leave it empty to use the title",
          kind: "text",
          format: "slug",
          from: "title",
        },
        { key: "summary", label: "Summary", hint: "One sentence", kind: "text", long: true },
        { key: "kind", label: "Type", kind: "choice", options: ["Professional", "Personal project"] },
        { key: "role", label: "Your role", kind: "text", optional: true },
        { key: "years", label: "Year", hint: "Such as 2024 to 2026", kind: "text", optional: true },
        { key: "stack", label: "Built with", hint: "Put a comma between them", kind: "words", optional: true },
        { key: "cover", label: "Picture", kind: "cover" },
        { key: "overview", label: "Overview", kind: "text", long: true },
        {
          key: "sections",
          label: "Parts of the page",
          kind: "list",
          one: "part",
          title: ["title"],
          unique: ["title"],
          optional: true,
          fields: [
            { key: "title", label: "Title", kind: "text" },
            { key: "body", label: "Text", kind: "text", long: true, optional: true },
            {
              key: "points",
              label: "Points",
              kind: "list",
              one: "point",
              title: ["title"],
              unique: ["title"],
              optional: true,
              flat: true,
              fields: [
                { key: "title", label: "Title", kind: "text" },
                { key: "body", label: "Text", kind: "text", long: true },
              ],
            },
          ],
        },
        { key: "liveUrl", label: "Address of the live site", kind: "text", format: "url", optional: true },
        { key: "sourceUrl", label: "Address of the source code", kind: "text", format: "url", optional: true },
      ],
    }),
  },
  jobs: {
    title: "Jobs",
    page: "/experience",
    note: "Sorted for you, newest first.",
    field: names("job", {
      title: ["role", "company"],
      min: 1,
      newest: "start",
      fields: [
        { key: "company", label: "Company", kind: "text" },
        { key: "location", label: "Location", kind: "text" },
        { key: "role", label: "Role", kind: "text" },
        { key: "start", label: "From", kind: "text", format: "month" },
        {
          key: "end",
          label: "Until",
          hint: "Leave it empty if you still work there",
          kind: "text",
          format: "month",
          after: "start",
          optional: true,
        },
        { key: "summary", label: "Summary", kind: "text", long: true },
        { key: "highlights", label: "What you did", hint: "Start a new line for each", kind: "lines" },
        { key: "stack", label: "Worked with", hint: "Put a comma between them", kind: "words" },
      ],
    }),
  },
  education: {
    title: "Education",
    page: "/experience",
    note: "Sorted for you, newest first.",
    field: names("school", {
      title: ["degree"],
      unique: ["degree"],
      min: 1,
      newest: "start",
      fields: [
        { key: "degree", label: "Degree", kind: "text" },
        { key: "school", label: "School", kind: "text" },
        { key: "location", label: "Location", kind: "text", optional: true },
        { key: "start", label: "From", kind: "text", format: "year" },
        { key: "end", label: "Until", kind: "text", format: "year", after: "start" },
      ],
    }),
  },
  training: {
    title: "Training",
    page: "/experience",
    note: "Sorted for you, newest first.",
    field: names("course", {
      title: ["title"],
      unique: ["title"],
      min: 1,
      newest: "date",
      fields: [
        { key: "title", label: "Title", kind: "text" },
        { key: "provider", label: "Given by", kind: "text" },
        { key: "date", label: "Date", kind: "text", format: "month" },
      ],
    }),
  },
  services: {
    title: "Services",
    page: "/about",
    field: names("service", {
      title: ["title"],
      unique: ["title"],
      min: 1,
      fields: [
        { key: "title", label: "Title", kind: "text" },
        { key: "body", label: "Text", kind: "text", long: true },
      ],
    }),
  },
  skills: {
    title: "Skills",
    page: "/about",
    note: "Moth Light uses these too.",
    field: names("group", {
      title: ["title"],
      unique: ["title"],
      min: 1,
      fields: [
        { key: "title", label: "Title", kind: "text" },
        {
          key: "skills",
          label: "Skills",
          kind: "list",
          one: "skill",
          title: ["name"],
          unique: ["name"],
          min: 1,
          flat: true,
          fields: [
            { key: "name", label: "Name", kind: "text" },
            { key: "note", label: "Note", kind: "text" },
          ],
        },
      ],
    }),
  },
};
