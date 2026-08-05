const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * "2026-07-29" -> "29 Jul 2026".
 *
 * Formatted by hand rather than with toLocaleDateString so the output is
 * identical everywhere and can't differ between the server and the browser.
 */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  const monthName = MONTHS[Number(month) - 1];
  if (!monthName) return isoDate; // unexpected format — show it as-is
  return `${Number(day)} ${monthName} ${year}`;
}
