import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { seatingTimes } from "../src/reservation.js";
import { loadPage } from "./dom.js";

describe("restaurant page", () => {
  let window;
  let document;
  const $ = (s) => document.querySelector(s);

  // The next date (in Brasília) that has seatings, so the test works any day.
  const bookableDate = () => {
    for (let i = 1; i < 10; i++) {
      const d = new Date(Date.now() + i * 86_400_000 - 3 * 3_600_000).toISOString().slice(0, 10);
      if (seatingTimes(d, new Date()).length) return d;
    }
    throw new Error("no bookable date");
  };

  before(async () => {
    window = loadPage();
    document = window.document;
    window.URL.createObjectURL = () => "blob:test";
    window.URL.revokeObjectURL = () => {};
    globalThis.URL.createObjectURL = window.URL.createObjectURL;
    globalThis.URL.revokeObjectURL = window.URL.revokeObjectURL;
    await import("../src/main.js");
  });

  // Stops the page's status timer so the test process can exit.
  after(() => window.close());

  it("shows open or closed status", () => {
    assert.match($("#open-status").textContent, /^(Aberto|Fechado)/);
  });

  it("switches menu sections and filters", () => {
    assert.equal(document.querySelectorAll("#menu-list .dish").length, 4);
    $("#tab-sobremesas").click();
    assert.equal($("#tab-sobremesas").getAttribute("aria-selected"), "true");
    assert.equal($("#menu-panel").getAttribute("aria-labelledby"), "tab-sobremesas");
    const sg = $('#menu-filters input[value="sg"]');
    sg.checked = true;
    sg.dispatchEvent(new window.Event("change", { bubbles: true }));
    assert.equal(document.querySelectorAll("#menu-list .dish").length, 2);
  });

  it("validates the reservation and confirms with a calendar link", () => {
    const form = $("#reservation-form");
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    assert.ok($("#res-name-error").textContent);
    assert.equal(document.activeElement.id, "res-name");

    $("#res-name").value = "Bia";
    $("#res-email").value = "bia@example.com";
    $("#res-phone").value = "61988887777";
    $("#res-party").value = "3";
    const date = $("#res-date");
    date.value = bookableDate();
    date.dispatchEvent(new window.Event("change"));
    $("#res-time").value = $("#res-time").options[1].value;
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));

    assert.ok($("#confirm-dialog").open);
    assert.match($("#confirm-text").textContent, /^3 pessoas, /);
    assert.match($("#confirm-code").textContent, /^[A-Z2-9]{6}$/);
    assert.equal($("#ics-link").getAttribute("href"), "blob:test");
    assert.match($("#ics-link").download, /^reserva-casa-brasa-\d{4}-\d{2}-\d{2}\.ics$/);
  });
});
