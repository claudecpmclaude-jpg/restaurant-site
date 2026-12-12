import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localParts, status } from "../src/hours.js";
import { MENU, menuItems } from "../src/menu.js";
import {
  foldLine,
  icsEscape,
  reservationCode,
  reservationIcs,
  seatingTimes,
  validateReservation,
} from "../src/reservation.js";

// Instants are given in UTC; Brasília is UTC-3 all year.
const at = (iso) => new Date(iso);

describe("opening hours in Brasília time", () => {
  it("converts an instant to Brasília weekday, time and date", () => {
    // 01:30 UTC on Saturday is 22:30 on Friday in Brasília.
    assert.deepEqual(localParts(at("2026-06-13T01:30:00Z")), {
      weekday: 5,
      minutes: 22 * 60 + 30,
      date: "2026-06-12",
    });
  });

  it("is open during service and says when it closes", () => {
    const s = status(at("2026-06-12T23:00:00Z")); // Friday 20:00
    assert.equal(s.open, true);
    assert.equal(s.label, "Aberto agora · fecha às 0h");
  });

  it("names the next opening: later today, tomorrow or a weekday", () => {
    assert.equal(status(at("2026-06-13T17:00:00Z")).label, "Aberto agora · fecha às 16h"); // Sat 14:00
    assert.equal(status(at("2026-06-13T20:00:00Z")).label, "Fechado · abre hoje às 19h"); // Sat 17:00
    assert.equal(status(at("2026-06-14T21:00:00Z")).label, "Fechado · abre terça às 19h"); // Sun 18:00
    assert.equal(status(at("2026-06-15T23:00:00Z")).label, "Fechado · abre amanhã às 19h"); // Mon 20:00
  });

  it("does not depend on the machine's own time zone", () => {
    const original = process.env.TZ;
    process.env.TZ = "Asia/Tokyo";
    try {
      assert.equal(status(at("2026-06-12T23:00:00Z")).open, true);
    } finally {
      process.env.TZ = original;
    }
  });
});

describe("menu", () => {
  it("filters a section by every selected tag", () => {
    assert.equal(menuItems("principais").length, 5);
    assert.deepEqual(
      menuItems("principais", ["veg", "picante"]).map((i) => i.name),
      ["Moqueca de banana-da-terra"],
    );
    assert.ok(MENU.every((i) => Number.isInteger(i.price) && i.price > 0));
  });
});

describe("reservations", () => {
  const NOW = at("2026-06-12T20:00:00Z"); // Friday 17:00 in Brasília
  const valid = {
    name: "Bia",
    email: "bia@example.com",
    phone: "(61) 98888-7777",
    party: "2",
    date: "2026-06-13",
    time: "20:00",
    notes: "",
  };

  it("offers seatings until 90 minutes before closing", () => {
    assert.deepEqual(seatingTimes("2026-06-14", NOW), [
      "12:00",
      "12:30",
      "13:00",
      "13:30",
      "14:00",
      "14:30",
    ]);
    const saturday = seatingTimes("2026-06-13", NOW);
    assert.ok(
      saturday.includes("14:30") && saturday.includes("19:00") && saturday.includes("22:30"),
    );
    assert.ok(!saturday.includes("15:00") && !saturday.includes("23:00"));
  });

  it("needs two hours' notice today and nothing on Mondays, in the past or past 30 days", () => {
    assert.equal(seatingTimes("2026-06-12", NOW)[0], "19:00");
    assert.deepEqual(seatingTimes("2026-06-12", at("2026-06-12T22:00:00Z")).slice(0, 1), ["21:00"]);
    assert.deepEqual(seatingTimes("2026-06-15", NOW), []);
    assert.deepEqual(seatingTimes("2026-06-11", NOW), []);
    assert.deepEqual(seatingTimes("2026-07-13", NOW), []);
    assert.deepEqual(seatingTimes("2026-02-30", NOW), []);
  });

  it("accepts a valid reservation and sends big groups to the phone", () => {
    assert.ok(validateReservation(valid, NOW).ok);
    assert.match(validateReservation({ ...valid, party: "9" }, NOW).errors.party, /telefone/);
  });

  it("reports each problem", () => {
    const { errors } = validateReservation(
      { ...valid, name: " ", email: "x@y", phone: "123", date: "2026-06-15" },
      NOW,
    );
    assert.deepEqual(Object.keys(errors).sort(), ["date", "email", "name", "phone"]);
    assert.ok(validateReservation({ ...valid, time: "16:00" }, NOW).errors.time);
  });

  it("makes codes without look-alike characters", () => {
    let seed = 0;
    const code = reservationCode(() => (seed = (seed + 0.37) % 1));
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  });
});

describe("calendar file", () => {
  it("escapes text and folds long lines without splitting characters", () => {
    assert.equal(icsEscape("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
    const folded = foldLine(`DESCRIPTION:${"ção".repeat(40)}`);
    for (const line of folded.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75);
    assert.equal(folded.replace(/\r\n /g, ""), `DESCRIPTION:${"ção".repeat(40)}`);
  });

  it("writes a valid event in Brasília time", () => {
    const { reservation } = validateReservation(
      {
        name: "Bia, Rui",
        email: "bia@example.com",
        phone: "61988887777",
        party: "4",
        date: "2026-06-13",
        time: "20:30",
        notes: "Aniversário",
      },
      at("2026-06-12T20:00:00Z"),
    );
    const ics = reservationIcs({
      reservation,
      code: "ABC234",
      restaurant: "Casa Brasa",
      address: "Asa Norte, Brasília",
      now: at("2026-06-12T20:00:05.123Z"),
    });
    assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
    assert.match(ics, /\r\nDTSTART;TZID=America\/Sao_Paulo:20260613T203000\r\n/);
    assert.match(ics, /\r\nDTSTAMP:20260612T200005Z\r\n/);
    assert.match(ics, /SUMMARY:Jantar no Casa Brasa \(4 pessoas\)/);
    const unfolded = ics.replace(/\r\n /g, "");
    assert.match(unfolded, /em nome de Bia\\, Rui/);
    assert.match(unfolded, /\\nObservações: Aniversário/);
    assert.ok(!/[^\r]\n/.test(ics), "every line ends with CRLF");
  });
});
