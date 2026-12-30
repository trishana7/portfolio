export type SocialLink = { label: string; url: string };

export type Profile = {
  /** While true, search engines are told not to index the site. */
  isPlaceholder: boolean;
  siteUrl: string;
  name: string;
  role: string;
  headline: string;
  intro: string;
  about: string[];
  location: string;
  email: string;
  phone?: string;
  contactNote: string;
  /** Put the file in /public and set this to e.g. "/cv.pdf" to show the link. */
  cvUrl?: string;
  social: SocialLink[];
};

export type SkillGroup = {
  title: string;
  skills: { name: string; note: string }[];
};

export type Service = { title: string; body: string };

export type Education = {
  degree: string;
  school: string;
  location?: string;
  /** "YYYY" */
  start: string;
  /** "YYYY" */
  end: string;
};

export type Training = {
  title: string;
  provider: string;
  /** "YYYY-MM" */
  date: string;
};

export type Job = {
  company: string;
  location: string;
  role: string;
  /** "YYYY-MM" */
  start: string;
  /** "YYYY-MM", or leave out for the current job */
  end?: string;
  summary: string;
  highlights: string[];
  stack: string[];
};

export type SketchName = "banking" | "security" | "timesheet" | "candidates" | "cases" | "clients" | "employees";

export type ProjectCover =
  | { kind: "sketch"; name: SketchName }
  | { kind: "image"; src: string; alt: string };

export type ProjectSection = {
  title: string;
  body?: string;
  points?: { title: string; body: string }[];
};

export type Project = {
  slug: string;
  title: string;
  summary: string;
  kind: "Professional" | "Personal project";
  role?: string;
  years?: string;
  stack: string[];
  cover: ProjectCover;
  overview: string;
  sections: ProjectSection[];
  liveUrl?: string;
  sourceUrl?: string;
};
