import { initials } from "./initials";

test.each([
  ["jane.doe@example.com", "JD"],
  ["sam@example.com", "S"],
  ["jane_doe@example.com", "JD"],
  ["jane-doe@example.com", "JD"],
  ["jane+work@example.com", "JW"],
  ["anna.maria.lopez@example.com", "AM"],
  [".leading..dots.@example.com", "LD"],
  ["@example.com", "?"],
])("%s gives %s", (email, expected) => {
  expect(initials(email)).toBe(expected);
});
