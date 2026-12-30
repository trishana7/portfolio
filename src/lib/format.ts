const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Turns "2025-02" into "Feb 2025". */
export function formatMonth(value: string) {
  return monthYear.format(new Date(`${value}-01T00:00:00Z`));
}
