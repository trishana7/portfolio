import type { Education, Job, Training } from "./types";

// Newest first.
export const jobs: Job[] = [
  {
    company: "Ureka Systems",
    location: "Kathmandu, Nepal",
    role: "Mid-Level Frontend Developer",
    start: "2026-07",
    summary: "Frontend work on a micro-frontend Core Banking System (CBS).",
    highlights: [
      "Built the KYC and risk-grade setup screens.",
      "Connected screens to the backend APIs with React Query, Zustand and forms validated by Zod.",
      "Added MSW mocks and tests to check features before the backend was ready.",
      "Localized screens with i18next and followed the shared UI component library.",
      "Completed the full frontend integration of the SIEM product page on the company website.",
    ],
    stack: ["React", "TypeScript", "Vite", "Module Federation", "React Query", "Zustand", "Zod", "Tailwind CSS", "Vitest", "MSW"],
  },
  {
    company: "ConvergeStack",
    location: "Kathmandu, Nepal",
    role: "Application Developer II",
    start: "2023-07",
    end: "2026-05",
    summary:
      "Full stack work from design to production support, including the Attorney Management System, a CRM for legal services.",
    highlights: [
      "Built the Attorney Management System in Vue.js from the start, then handled its testing.",
      "Deployed both its backend and its frontend to production.",
      "Built and maintained backend services with Java and Spring Boot.",
      "Developed the REST APIs that connect the frontend to the backend.",
      "Built reusable frontend components, so the interface is consistent across applications.",
      "Implemented secure sign-in with the Microsoft Authentication Library (MSAL).",
      "Used AWS to deploy and scale applications.",
      "Debugged production issues with logs and AWS CloudWatch, and resolved performance bottlenecks.",
      "Worked with clients and product teams in an Agile environment, and took part in code reviews.",
    ],
    stack: ["Java", "Spring Boot", "Vue.js", "Tailwind CSS", "REST APIs", "PostgreSQL", "MSAL", "EC2", "Lambda", "RDS", "S3", "Elastic Beanstalk"],
  },
  {
    company: "Globaly Hub",
    location: "Lalitpur, Nepal",
    role: "Associate Software Engineer",
    start: "2022-08",
    end: "2023-06",
    summary:
      "Full stack work on Agentcis, a CRM for education and migration consultants worldwide.",
    highlights: [
      "Developed CRM modules and backend features with Java, JavaScript and Vue.js.",
      "Built responsive interface components with HTML and CSS.",
      "Wrote SQL queries and joins, and helped to optimize them.",
      "Fixed defects found in testing and production, and supported QA.",
      "Worked with other teams in an Agile process to deliver stable releases.",
    ],
    stack: ["Java", "JavaScript", "Vue.js", "SQL", "Semantic UI", "Headless UI", "Docker", "Git"],
  },
  {
    company: "Globaly Hub",
    location: "Lalitpur, Nepal",
    role: "Software Engineer Intern",
    start: "2022-05",
    end: "2022-07",
    summary: "Interface work on an Employee Record Management System.",
    highlights: [
      "Developed responsive screens with Vue.js and Tailwind CSS.",
      "Turned UI/UX designs into reusable components for employee profiles and records.",
      "Worked with backend developers to connect the APIs for employee data and real-time updates.",
      "Fixed interface bugs and made sure it worked across modern browsers.",
    ],
    stack: ["Vue.js", "Tailwind CSS", "HTML", "JavaScript", "Docker"],
  },
];

// Newest first.
export const education: Education[] = [
  {
    degree: "Bachelor of Science in Computer Science and Information Technology",
    school: "National College of Computer Studies",
    location: "Kathmandu, Nepal",
    start: "2017",
    end: "2022",
  },
  {
    degree: "+2 in Biology",
    school: "Prime College",
    start: "2015",
    end: "2017",
  },
];

// Newest first.
export const training: Training[] = [
  { title: "UI/UX Designing Workshop", provider: "Evolve IT Hub", date: "2024-07" },
  { title: "AWS Cloud Practitioner Essentials", provider: "Simplilearn", date: "2024-06" },
  { title: "Responsive Web Design", provider: "freeCodeCamp", date: "2024-06" },
  { title: "React JS Tutorial", provider: "Great Learning", date: "2024-06" },
  { title: "Introduction to Front End Development", provider: "Simplilearn", date: "2024-06" },
];
