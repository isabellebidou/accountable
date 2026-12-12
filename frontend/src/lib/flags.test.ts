import { isLate, needsContact } from "./flags";

test("late follows the API flag", () => {
  expect(isLate({ late: true })).toBe(true);
  expect(isLate({ late: false })).toBe(false);
});

test("needs contact follows the API flag", () => {
  expect(needsContact({ needs_contact: true })).toBe(true);
  expect(needsContact({ needs_contact: false })).toBe(false);
});
