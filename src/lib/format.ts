const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Turns "2025-02" into "Feb 2025". */
export function formatMonth(value: string) {
  return monthYear.format(new Date(`${value}-01T00:00:00Z`));
}

const numbers = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Turns 6 into "six". Numbers above twelve stay as they are. */
export function inWords(value: number) {
  return numbers[value] ?? String(value);
}
