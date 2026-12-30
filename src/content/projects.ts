import type { Project } from "./types";

// The order here is the order on the site. The first two are on the home page.
export const projects: Project[] = [
  {
    slug: "core-banking-system",
    title: "Core Banking System",
    summary: "The web app for a core banking system, made of separate frontends that work as one.",
    kind: "Professional",
    role: "Mid-Level Frontend Developer at Ureka Systems",
    years: "2026",
    stack: ["React", "TypeScript", "Vite", "Module Federation", "React Query", "Zod"],
    cover: { kind: "sketch", name: "banking" },
    overview:
      "The Core Banking System (CBS) at Ureka Systems is built from micro-frontends. One main application hosts several smaller ones, each for its own part of the bank, and they all share the same libraries. I work on both the screens and the shared code.",
    sections: [
      {
        title: "My work at Ureka Systems",
        points: [
          {
            title: "More than 30 setup screens",
            body: "They cover areas such as KYC (know your customer), risk grades, security, addresses, banks and branches. I built them across six applications, with tests.",
          },
          {
            title: "A table for every application",
            body: "I rebuilt the shared data table, with filters, sorting, a fullscreen view and columns that can be moved or hidden. I also added a tree view for data with levels.",
          },
          {
            title: "Connected to the backend",
            body: "I connected setup screens to the backend APIs, including the steps to submit a change and have it approved. Mock APIs let me build and test before the real ones were ready.",
          },
          {
            title: "Lists that work the same way",
            body: "I made paging, sorting and search consistent on 15 screens, and moved the code they have in common into shared hooks.",
          },
        ],
      },
    ],
  },
  {
    slug: "siem-product-page",
    title: "SIEM Product Page",
    summary: "The page that introduces µSIEM, a security platform, on the Ureka Systems website.",
    kind: "Professional",
    role: "Mid-Level Frontend Developer at Ureka Systems",
    years: "2026",
    stack: ["Next.js", "Tailwind CSS"],
    cover: { kind: "sketch", name: "security" },
    overview:
      "µSIEM is a security platform from Ureka Systems that gathers logs, alerts and incidents in one place. This page explains it to the banks, companies and public offices that might use it.",
    sections: [
      {
        title: "My work at Ureka Systems",
        body: "I did the full frontend integration of the page with Next.js.",
      },
      {
        title: "What is on the page",
        points: [
          {
            title: "A first look",
            body: "The page opens with a dashboard of security events, the latest threats and a risk score.",
          },
          {
            title: "How it fits together",
            body: "A diagram shows servers, networks and cloud platforms going into µSIEM, and alerts and reports coming out.",
          },
          {
            title: "The details",
            body: "Cards cover what it does, how it helps and which industries it suits. Common questions open when they are pressed.",
          },
          {
            title: "A way to get in touch",
            body: "Visitors can ask for a demo with a short form.",
          },
        ],
      },
    ],
    liveUrl: "https://urekasystems.com/products/siem",
  },
  {
    slug: "clickbooks",
    title: "ClickBooks",
    summary: "Sends the time a team tracks in ClickUp straight into QuickBooks, ready to invoice.",
    kind: "Professional",
    years: "2024 to 2026",
    stack: ["Next.js"],
    cover: { kind: "sketch", name: "timesheet" },
    overview:
      "Teams that track time in ClickUp but invoice from QuickBooks usually type every hour in twice. ClickBooks copies each entry across as billable time for the right customer, which helps agencies and service businesses cut manual billing work.",
    sections: [
      {
        title: "My work",
        body: "I built the ClickBooks dashboard with Next.js.",
      },
      {
        title: "How it works",
        points: [
          {
            title: "One workflow for each customer",
            body: "A workflow links a ClickUp list to a QuickBooks customer. Each person is matched to an employee and an hourly rate, so 3.5 hours at $85 arrives as $297.50 of billable time.",
          },
          {
            title: "New time arrives by itself",
            body: "An entry usually reaches QuickBooks within a minute or two, as its own line or as part of a daily, weekly or monthly total.",
          },
          {
            title: "Older time can be sent too",
            body: "Pick the days, and a preview shows what will be sent. Time that is already in QuickBooks is not sent twice.",
          },
        ],
      },
      {
        title: "Keeping the books right",
        points: [
          {
            title: "Changes follow, up to a point",
            body: "If someone edits or deletes an entry in ClickUp, QuickBooks is updated as well. Once the time is on an invoice, it stays as it is.",
          },
          {
            title: "Nothing fails quietly",
            body: "Every entry has a log that says what was sent, what failed and why. Failed entries can be sent again one at a time, or up to 500 at once.",
          },
          {
            title: "Passwords stay private",
            body: "People sign in on ClickUp’s and QuickBooks’ own pages, so ClickBooks never sees their passwords.",
          },
        ],
      },
    ],
    liveUrl: "https://clickbooks.app/",
  },
  {
    slug: "candidate-dashboard",
    title: "Candidate Dashboard",
    summary: "A recruitment dashboard for filtering, reviewing and scoring candidates.",
    kind: "Personal project",
    years: "2026",
    stack: ["React", "TypeScript", "FastAPI", "SQLite", "Docker Compose"],
    cover: { kind: "sketch", name: "candidates" },
    overview:
      "A production-style, full stack dashboard for recruitment teams. Reviewers work through applications and score each candidate, and administrators keep the internal notes and manage the list.",
    sections: [
      {
        title: "What it does",
        points: [
          {
            title: "Finds the right applications",
            body: "The list can be filtered by status, role or skill, and searched by keyword. The server sends one page at a time, so the list stays quick as it grows.",
          },
          {
            title: "Scores in four categories",
            body: "Reviewers give 1 to 5 for technical, behavioral, cultural and experience, with a note for each. The first score moves a new candidate to reviewed.",
          },
          {
            title: "Shows each role what it needs",
            body: "Reviewers see only the scores they gave. Administrators see every score and the internal notes.",
          },
        ],
      },
      {
        title: "Decisions",
        points: [
          {
            title: "FastAPI for the backend",
            body: "It is asynchronous from the start, writes its own API documentation, and its dependency injection keeps routes easy to manage.",
          },
          {
            title: "Permissions checked on the server",
            body: "Internal notes are removed before anything is sent to a reviewer, and nobody can become an administrator by adding a role when they sign up. The Pytest suite covers both.",
          },
          {
            title: "SQLite to begin with",
            body: "It needs no database server, so the whole project starts with one Docker command. The code goes through SQLAlchemy, which leaves the way open to PostgreSQL.",
          },
          {
            title: "Deleting is reversible",
            body: "Removing a candidate hides the record instead of erasing it, so their scores are not lost.",
          },
        ],
      },
      {
        title: "What I would add next",
        body: "New scores pushed to everyone’s screen as they are given, a real AI model behind the summary panel, PostgreSQL for many users at once, and end-to-end tests for the frontend.",
      },
    ],
    sourceUrl: "https://github.com/trishana7/candidate-dashboard",
  },
  {
    slug: "attorney-management-system",
    title: "Attorney Management System",
    summary: "Customer management software for legal services, from divorce to immigration and injury cases.",
    kind: "Professional",
    role: "Application Developer II at ConvergeStack",
    stack: ["Vue.js", "Java", "Spring Boot", "AWS"],
    cover: { kind: "sketch", name: "cases" },
    overview:
      "Customer resource management software tailored for legal services. It covers case types such as divorce, immigration and injury. I worked on it from the very start through to production.",
    sections: [
      {
        title: "My work at ConvergeStack",
        points: [
          {
            title: "Built from the start",
            body: "I built the application in Vue.js from the beginning, wrote the code and deployed it.",
          },
          {
            title: "Testing and production",
            body: "Later I handled the testing, and deployed both the backend and the frontend to production.",
          },
          {
            title: "Backend services and APIs",
            body: "I built and maintained services with Java and Spring Boot, and the REST APIs that connect them to the frontend.",
          },
          {
            title: "Running on AWS",
            body: "I used EC2, Lambda, RDS, S3 and Elastic Beanstalk to deploy and scale applications.",
          },
          {
            title: "Support after release",
            body: "I monitored live systems, traced production issues through logs and CloudWatch, and delivered fixes and performance improvements.",
          },
        ],
      },
    ],
  },
  {
    slug: "agentcis",
    title: "Agentcis",
    summary: "A CRM that helps education and migration consultants worldwide run their business.",
    kind: "Professional",
    role: "Associate Software Engineer at Globaly Hub",
    stack: ["Java", "Vue.js", "JavaScript", "SQL"],
    cover: { kind: "sketch", name: "clients" },
    overview:
      "Agentcis is a CRM for education and migration consultants, the people who help students and families apply to study or live abroad. Its makers say more than 3,000 agents use it worldwide. I developed CRM modules and backend features for it.",
    sections: [
      {
        title: "What it does",
        points: [
          {
            title: "Follows every application",
            body: "Each service has its own workflow of up to 20 stages, with a record of what has happened at each one.",
          },
          {
            title: "Keeps clients informed",
            body: "Clients can get an email when their application moves to a new stage, and check on it in their own portal.",
          },
          {
            title: "Stops things being missed",
            body: "A stage can require certain documents or notes, and the queue shows how many days an application has been waiting.",
          },
          {
            title: "Runs the rest of the office",
            body: "Leads, quotations, invoices, tasks and reports live in the same place.",
          },
        ],
      },
      {
        title: "My work at Globaly Hub",
        points: [
          {
            title: "CRM modules",
            body: "I developed modules and backend features with Java, JavaScript and Vue.js, and worked on the SQL queries and joins behind them.",
          },
          {
            title: "Responsive interface",
            body: "I built interface components that adapt to the screen with HTML and CSS.",
          },
          {
            title: "Stable releases",
            body: "I debugged issues in testing and production, supported QA and fixed the defects they reported.",
          },
        ],
      },
    ],
    liveUrl: "https://agentcis.com/",
  },
  {
    slug: "employee-record-management",
    title: "Employee Record Management",
    summary: "A responsive interface for managing employee profiles and records.",
    kind: "Professional",
    role: "Software Engineer Intern at Globaly Hub",
    years: "2022",
    stack: ["Vue.js", "Tailwind CSS", "JavaScript", "Docker"],
    cover: { kind: "sketch", name: "employees" },
    overview:
      "A web interface for managing employee profiles and records. I worked on it during my internship at Globaly Hub, where I then became an Associate Software Engineer.",
    sections: [
      {
        title: "My work at Globaly Hub",
        points: [
          {
            title: "From design to components",
            body: "I turned UI/UX designs into reusable components for employee profiles and records, with Vue.js and Tailwind CSS.",
          },
          {
            title: "Real employee data",
            body: "I worked with the backend developers to connect the APIs for employee data and real-time updates.",
          },
          {
            title: "Every modern browser",
            body: "I fixed interface bugs and made sure it worked across modern browsers.",
          },
        ],
      },
    ],
  },
];
