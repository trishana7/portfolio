import type { SkillGroup } from "./types";

export const skillGroups: SkillGroup[] = [
  {
    title: "Frontend",
    skills: [
      { name: "React", note: "Core Banking System screens, and my Candidate Dashboard" },
      { name: "Next.js", note: "The SIEM product page, the ClickBooks dashboard and this site" },
      { name: "Vue.js", note: "The Attorney Management System, from the start" },
      { name: "JavaScript and TypeScript", note: "The languages behind my frontend work" },
      { name: "Tailwind CSS", note: "Styling, on this site too" },
      { name: "Micro-frontends", note: "Module Federation, Vite and pnpm workspaces" },
      { name: "React Query and Zustand", note: "Data from the server, and state in the browser" },
      { name: "React Hook Form and Zod", note: "Forms that check what is typed in" },
    ],
  },
  {
    title: "Backend",
    skills: [
      { name: "Java", note: "Backend features for CRM and legal software" },
      { name: "Spring Boot", note: "Services and microservices" },
      { name: "REST APIs", note: "Connecting the frontend to the backend" },
      { name: "SQL", note: "Queries, joins and optimization" },
      { name: "PostgreSQL", note: "With DBeaver and Azure Data Studio" },
      { name: "MSAL", note: "Secure sign-in with Microsoft accounts" },
    ],
  },
  {
    title: "Cloud and tools",
    skills: [
      { name: "AWS", note: "EC2, Lambda, RDS, S3, CloudWatch and Elastic Beanstalk" },
      { name: "Docker and CI/CD", note: "Containers, and pipelines that deploy to AWS" },
      { name: "Git and Maven", note: "Version control and builds" },
      { name: "Vitest and MSW", note: "Tests that run before the backend is ready" },
      { name: "Unit testing", note: "Such as the Candidate Dashboard API tests" },
      { name: "Figma", note: "Turning designs into components" },
    ],
  },
];
