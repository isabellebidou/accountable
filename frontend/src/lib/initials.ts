/** Up to two initials from the part of an email before the @: "jane.doe@x.com" gives "JD". */
export function initials(email: string): string {
  const parts = email
    .split("@")[0]
    .split(/[._\-+]+/)
    .filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => part[0]);
  return letters.join("").toUpperCase() || "?";
}
