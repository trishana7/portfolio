import data from "./data/projects.json";
import type { Project } from "./types";

// The order here is the order on the site. The first two are on the home page.
export const projects = data as Project[];
