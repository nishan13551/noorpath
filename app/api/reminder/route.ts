/**
 * A calendar file with a daily reading reminder. Phones add it to their own
 * calendar (iPhone and Android), which then alerts at that time every day,
 * with no account or push server needed.
 */
const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** Calendar lines may be at most 75 bytes; longer ones continue on a line starting with a space. */
function fold(line: string) {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    if (encoder.encode(current + char).length > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = char;
    } else current += char;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function GET(req: Request) {
  const url = new URL(req.url);
  const [, hour, minute] = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(url.searchParams.get("time") || "") ?? ["", "07", "00"];
  const english = url.searchParams.get("lang") === "en";
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const day = stamp.slice(0, 8);
  const title = english ? "Noorpath: today's Quran reading" : "নূরপাঠ: আজকের কুরআন পাঠ";
  const body = english
    ? `Read or listen to a few ayahs today: ${url.origin}/`
    : `আজ কয়েকটি আয়াত পড়ুন বা শুনুন: ${url.origin}/`;
  // No time zone: the time stays the same local time wherever the phone is.
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Noorpath//Daily reminder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:noorpath-daily-${hour}${minute}-${stamp}@${url.host}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T${hour}${minute}00`,
    "DURATION:PT15M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(body)}`,
    `URL:${url.origin}/`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="noorpath-reminder.ics"',
      "Cache-Control": "no-store",
    },
  });
}
