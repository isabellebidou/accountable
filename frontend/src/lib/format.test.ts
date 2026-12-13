import {
  compactMoney,
  daysBetween,
  formatDate,
  formatLongDate,
  formatMoney,
  formatShortDate,
  plural,
} from "./format";

test("full money carries USD", () => {
  expect(formatMoney(48000)).toBe("$48,000 USD");
  expect(formatMoney(0)).toBe("$0 USD");
  expect(formatMoney(12_345_678)).toBe("$12,345,678 USD");
});

test("compact money", () => {
  expect(compactMoney(48000)).toBe("$48k");
  expect(compactMoney(36700)).toBe("$36.7k");
  expect(compactMoney(0)).toBe("$0");
  expect(compactMoney(950)).toBe("$950");
  expect(compactMoney(1_200_000)).toBe("$1.2M");
});

test("dates read the same in every time zone", () => {
  expect(formatDate("2027-01-31")).toBe("31 Jan 2027");
  expect(formatDate("2026-12-01")).toBe("1 Dec 2026");
  expect(formatDate(null)).toBe("");
  expect(formatShortDate("2027-01-31")).toBe("31 Jan");
});

test("plural", () => {
  expect(plural(1, "deal")).toBe("1 deal");
  expect(plural(2, "deal")).toBe("2 deals");
  expect(plural(0, "activity", "activities")).toBe("0 activities");
});

test("days between two dates", () => {
  expect(daysBetween("2027-01-12", "2027-01-15")).toBe(3);
  expect(daysBetween("2027-01-15", "2027-01-12")).toBe(-3);
  expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  expect(daysBetween("2027-01-15", "2027-01-15")).toBe(0);
});

test("long date", () => {
  expect(formatLongDate("2026-12-11")).toBe("Friday 11 December 2026");
  expect(formatLongDate("2027-01-15")).toBe("Friday 15 January 2027");
});
