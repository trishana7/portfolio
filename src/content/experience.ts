import type { Education, Job } from "./types";

// Newest first.
export const jobs: Job[] = [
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
      "Built and maintained backend services with Java and Spring.",
      "Developed the REST APIs that connect the frontend to the backend.",
      "Worked on frontend features to improve the interface.",
      "Debugged production issues with logs and AWS CloudWatch, and optimized performance bottlenecks.",
      "Used AWS to deploy and scale applications.",
      "Worked in Agile teams, with code reviews and stakeholder communication.",
    ],
    stack: ["Vue.js", "Java", "Spring", "REST APIs", "EC2", "Lambda", "RDS", "Elastic Beanstalk"],
  },
  {
    company: "Globaly Hub",
    location: "Lalitpur, Nepal",
    role: "Associate Software Engineer",
    start: "2022-08",
    end: "2023-06",
    summary:
      "Backend work on Agentcis, a CRM for education and migration consultants worldwide.",
    highlights: [
      "Developed backend features for the CRM in Java.",
      "Wrote and optimized SQL queries and joins.",
      "Helped with frontend updates in JavaScript.",
      "Fixed defects found in development and testing, and supported QA.",
    ],
    stack: ["Java", "SQL", "JavaScript"],
  },
];

export const education: Education[] = [
  {
    degree: "Bachelor of Science in Computer Science and Information Technology",
    school: "National College of Computer Studies",
    location: "Kathmandu, Nepal",
    year: "2022",
  },
];
