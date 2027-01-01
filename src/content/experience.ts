import jobList from "./data/jobs.json";
import educationList from "./data/education.json";
import trainingList from "./data/training.json";
import type { Education, Job, Training } from "./types";

// All newest first.
export const jobs: Job[] = jobList;
export const education: Education[] = educationList;
export const training: Training[] = trainingList;
