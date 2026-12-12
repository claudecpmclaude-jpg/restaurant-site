// Reservation rules and the calendar (.ics) file. Pure functions.
import { SCHEDULE, TIME_ZONE, localParts } from "./hours.js";

export const MAX_PARTY_ONLINE = 8;
export const MAX_DAYS_AHEAD = 30;
const MIN_NOTICE_MINUTES = 120;
const LAST_SEATING_BEFORE_CLOSE = 90;
const STEP = 30;
const DAY = 86_400_000;

const dayNumber = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const back = new Date(t).toISOString().slice(0, 10);
  return back === iso ? t / DAY : null;
};

const pad = (n) => String(n).padStart(2, "0");
export const toTime = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** Seating times on a Brasília calendar date, given the current instant. */
export function seatingTimes(dateIso, now) {
  const day = dayNumber(dateIso);
  if (day === null) return [];
  const today = localParts(now);
  const ahead = day - dayNumber(today.date);
  if (ahead < 0 || ahead > MAX_DAYS_AHEAD) return [];
  const weekday = new Date(day * DAY).getUTCDay();
  const earliest = ahead === 0 ? today.minutes + MIN_NOTICE_MINUTES : 0;
  const times = [];
  for (const [open, close] of SCHEDULE[weekday]) {
    for (let t = open; t <= close - LAST_SEATING_BEFORE_CLOSE; t += STEP) {
      if (t >= earliest) times.push(toTime(t));
    }
  }
  return times;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateReservation(values, now) {
  const errors = {};
  const name = String(values.name ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (name.length < 2) errors.name = "Informe seu nome.";

  const email = String(values.email ?? "").trim();
  if (!EMAIL.test(email)) errors.email = "Informe um e-mail válido.";

  const phone = String(values.phone ?? "").replace(/\D/g, "");
  if (phone.length < 10 || phone.length > 13) errors.phone = "Informe um telefone com DDD.";

  const party = Number(values.party);
  if (!Number.isInteger(party) || party < 1) errors.party = "Escolha o número de pessoas.";
  else if (party > MAX_PARTY_ONLINE)
    errors.party = `Para mais de ${MAX_PARTY_ONLINE} pessoas, fale com a gente por telefone.`;

  const times = seatingTimes(values.date, now);
  if (dayNumber(values.date) === null) errors.date = "Escolha uma data.";
  else if (times.length === 0) errors.date = "Não há horários nesta data.";
  else if (!times.includes(values.time)) errors.time = "Escolha um horário da lista.";

  const notes = String(values.notes ?? "").trim();
  if (notes.length > 300) errors.notes = "Use no máximo 300 caracteres.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    reservation: { name, email, phone, party, date: values.date, time: values.time, notes },
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Six-character code without look-alike characters (no 0/O, 1/I). */
export function reservationCode(random = Math.random) {
  let code = "";
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return code;
}

/** Escape text for an iCalendar property value (RFC 5545 §3.3.11). */
export const icsEscape = (text) =>
  String(text)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/** Fold a content line at 75 octets, never splitting a UTF-8 character. */
export function foldLine(line) {
  const encoder = new TextEncoder();
  const out = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines start with a space
    if (size + bytes > limit) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** A calendar event for the reservation, in Brasília time, lasting two hours. */
export function reservationIcs({ reservation, code, restaurant, address, now }) {
  const [y, m, d] = reservation.date.split("-");
  const start = `${y}${m}${d}T${reservation.time.replace(":", "")}00`;
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casa Brasa demo//Reservas//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    `TZID:${TIME_ZONE}`,
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0300",
    "TZOFFSETTO:-0300",
    "TZNAME:-03",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${code}-${reservation.date}@casabrasa.example`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${TIME_ZONE}:${start}`,
    "DURATION:PT2H",
    `SUMMARY:${icsEscape(`Jantar no ${restaurant} (${reservation.party} pessoas)`)}`,
    `LOCATION:${icsEscape(address)}`,
    `DESCRIPTION:${icsEscape(`Reserva ${code} em nome de ${reservation.name}.${reservation.notes ? `\nObservações: ${reservation.notes}` : ""}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
