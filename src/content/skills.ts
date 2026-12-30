import type { SkillGroup } from "./types";

export const skillGroups: SkillGroup[] = [
  {
    title: "Frontend",
    skills: [
      { name: "React", note: "The interface of my Candidate Dashboard" },
      { name: "Next.js", note: "The ClickBooks dashboard, and this site" },
      { name: "Vue.js", note: "The Attorney Management System, from the start" },
      { name: "JavaScript and TypeScript", note: "The languages behind my frontend work" },
      { name: "Tailwind CSS", note: "Styling, on this site too" },
    ],
  },
  {
    title: "Backend",
    skills: [
      { name: "Java", note: "Backend features for CRM and legal software" },
      { name: "Spring Boot", note: "Services and microservices" },
      { name: "REST APIs", note: "Connecting the frontend to the backend" },
      { name: "SQL", note: "Queries, joins and optimization" },
    ],
  },
  {
    title: "Cloud and tools",
    skills: [
      { name: "AWS", note: "EC2, Lambda, RDS, CloudWatch and Elastic Beanstalk" },
      { name: "CI/CD", note: "Pipelines that deploy to AWS" },
      { name: "Git and Maven", note: "Version control and builds" },
      { name: "DBeaver", note: "Working with databases" },
      { name: "Unit testing", note: "Such as the Candidate Dashboard API tests" },
    ],
  },
];
