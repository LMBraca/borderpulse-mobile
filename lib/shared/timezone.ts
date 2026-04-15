export const BORDER_TIMEZONES = [
  { value: "America/Tijuana", label: "Pacific (Tijuana)" },
  { value: "America/Los_Angeles", label: "Pacific (US)" },
  { value: "America/Phoenix", label: "Arizona (no DST)" },
  { value: "America/Denver", label: "Mountain" },
  { value: "America/Chicago", label: "Central" },
  { value: "America/Mexico_City", label: "Central (Mexico)" },
] as const;

export function formatHourInTimezone(utcHour: number, tz: string): string {
  const d = new Date();
  d.setUTCHours(utcHour, 0, 0, 0);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: true,
      timeZone: tz,
    }).formatToParts(d);
    const hourPart = parts.find((p) => p.type === "hour")?.value ?? "";
    const period =
      parts.find((p) => p.type === "dayPeriod")?.value?.toUpperCase() ?? "";
    return `${hourPart} ${period}`;
  } catch {
    const h = utcHour % 12 || 12;
    return utcHour < 12 ? `${h} AM` : `${h} PM`;
  }
}

export function getCurrentHourInTimezone(tz: string): number {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: tz,
    }).formatToParts(now);
    const hourStr = parts.find((p) => p.type === "hour")?.value;
    return hourStr ? parseInt(hourStr, 10) : new Date().getHours();
  } catch {
    return new Date().getHours();
  }
}
