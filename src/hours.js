// Opening hours, always evaluated in Brasília time, whatever the visitor's own time zone.

export const TIME_ZONE = "America/Sao_Paulo";

// Weekday (0 = Sunday) -> list of [open, close] in minutes after midnight.
// Closing at 24:00 or later is written as minutes past midnight of the same day.
export const SCHEDULE = {
  0: [[12 * 60, 16 * 60]],
  1: [],
  2: [[19 * 60, 23 * 60]],
  3: [[19 * 60, 23 * 60]],
  4: [[19 * 60, 23 * 60]],
  5: [[19 * 60, 24 * 60]],
  6: [
    [12 * 60, 16 * 60],
    [19 * 60, 24 * 60],
  ],
};

export const DAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const parts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Weekday, minutes after midnight and the calendar date of an instant, in Brasília. */
export function localParts(instant) {
  const p = Object.fromEntries(parts.formatToParts(instant).map((x) => [x.type, x.value]));
  return {
    weekday: WEEKDAYS[p.weekday],
    minutes: Number(p.hour) * 60 + Number(p.minute),
    date: `${p.year}-${p.month}-${p.day}`,
  };
}

export const formatTime = (minutes) => {
  const m = minutes % (24 * 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${h}h${String(mm).padStart(2, "0")}` : `${h}h`;
};

/**
 * Open/closed status at an instant, and when the next change happens. Looks
 * up to a week ahead for the next opening.
 */
export function status(instant) {
  const { weekday, minutes } = localParts(instant);
  for (const [open, close] of SCHEDULE[weekday]) {
    if (minutes >= open && minutes < close) {
      return {
        open: true,
        label: `Aberto agora · fecha às ${formatTime(close)}`,
        closesInMinutes: close - minutes,
      };
    }
  }
  for (let ahead = 0; ahead < 7; ahead++) {
    const day = (weekday + ahead) % 7;
    const next = SCHEDULE[day].find(([open]) => ahead > 0 || open > minutes);
    if (next) {
      const when = ahead === 0 ? "hoje" : ahead === 1 ? "amanhã" : DAY_NAMES[day];
      return { open: false, label: `Fechado · abre ${when} às ${formatTime(next[0])}` };
    }
  }
  return { open: false, label: "Fechado" };
}
