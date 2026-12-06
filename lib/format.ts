const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Formats an ISO YYYY-MM-DD date string deterministically without browser-timezone drift.
 */
export function formatIsoDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "No date set";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = SHORT_WEEKDAYS[utc.getUTCDay()];
  const monthLabel = SHORT_MONTHS[month - 1];
  return `${weekday}, ${day} ${monthLabel}`;
}

export function addDaysIso(isoDate: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const utc = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays),
  );
  return utc.toISOString().slice(0, 10);
}

export function formatConfidence(value: number | null | undefined): string {
  if (value == null) return "Unrated";
  switch (value) {
    case 1:
      return "Very shaky (1/5)";
    case 2:
      return "Shaky (2/5)";
    case 3:
      return "Developing (3/5)";
    case 4:
      return "Steady (4/5)";
    case 5:
      return "Exam-ready (5/5)";
    default:
      return `${value}/5`;
  }
}

export function extractHttpUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = /https?:\/\/[^\s)]+/i.exec(text);
  return match ? match[0] : null;
}
