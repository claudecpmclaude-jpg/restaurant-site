import { localParts, status } from "./hours.js";
import { SECTIONS, TAGS, formatPrice, menuItems } from "./menu.js";
import {
  MAX_DAYS_AHEAD,
  reservationCode,
  reservationIcs,
  seatingTimes,
  validateReservation,
} from "./reservation.js";

const RESTAURANT = "Casa Brasa";
const ADDRESS = "Asa Norte, Brasília, DF (endereço fictício)";
const $ = (selector) => document.querySelector(selector);

// ---- Open / closed ------------------------------------------------------

function renderStatus() {
  const s = status(new Date());
  const badge = $("#open-status");
  badge.textContent = s.label;
  badge.dataset.open = String(s.open);
}
renderStatus();
window.setInterval(renderStatus, 60_000);

// ---- Header -------------------------------------------------------------

const header = $(".site-header");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---- Menu ---------------------------------------------------------------

let section = "entradas";
const activeTags = new Set();

function renderMenu() {
  const list = $("#menu-list");
  const items = menuItems(section, [...activeTags]);
  list.replaceChildren(
    ...items.map((item) => {
      const li = document.createElement("li");
      li.className = "dish";
      const head = document.createElement("div");
      head.className = "dish-head";
      const name = document.createElement("h3");
      name.textContent = item.name;
      const dots = document.createElement("span");
      dots.className = "dots";
      dots.setAttribute("aria-hidden", "true");
      const price = document.createElement("span");
      price.className = "dish-price";
      price.textContent = formatPrice(item.price);
      head.append(name, dots, price);
      const description = document.createElement("p");
      description.textContent = item.description;
      li.append(head, description);
      if (item.tags.length) {
        const tags = document.createElement("p");
        tags.className = "dish-tags";
        tags.textContent = item.tags.map((t) => TAGS[t]).join(" · ");
        li.append(tags);
      }
      return li;
    }),
  );
  $("#menu-empty").hidden = items.length > 0;
  $("#menu-panel").setAttribute("aria-labelledby", `tab-${section}`);
}

const tabs = [...document.querySelectorAll("#menu-tabs [role=tab]")];
function selectTab(tab) {
  for (const t of tabs) {
    const selected = t === tab;
    t.setAttribute("aria-selected", String(selected));
    t.tabIndex = selected ? 0 : -1;
  }
  section = tab.dataset.section;
  renderMenu();
}
for (const tab of tabs) tab.addEventListener("click", () => selectTab(tab));
$("#menu-tabs").addEventListener("keydown", (event) => {
  const at = tabs.indexOf(document.activeElement);
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (at < 0 || !step) return;
  event.preventDefault();
  const next = tabs[(at + step + tabs.length) % tabs.length];
  next.focus();
  selectTab(next);
});
$("#menu-filters").addEventListener("change", (event) => {
  if (event.target.checked) activeTags.add(event.target.value);
  else activeTags.delete(event.target.value);
  renderMenu();
});
if (Object.keys(SECTIONS).length !== tabs.length) throw new Error("Menu tabs out of sync");
renderMenu();

// ---- Reservation --------------------------------------------------------

const form = $("#reservation-form");
const dateInput = $("#res-date");
const timeSelect = $("#res-time");

function setDateBounds() {
  const today = localParts(new Date()).date;
  dateInput.min = today;
  const max = new Date(`${today}T12:00:00Z`);
  max.setUTCDate(max.getUTCDate() + MAX_DAYS_AHEAD);
  dateInput.max = max.toISOString().slice(0, 10);
}
setDateBounds();

function refreshTimes() {
  const previous = timeSelect.value;
  const times = seatingTimes(dateInput.value, new Date());
  timeSelect.replaceChildren(
    new Option(
      dateInput.value ? (times.length ? "Escolha" : "Fechado nesta data") : "Escolha a data",
      "",
    ),
    ...times.map((t) => new Option(t, t)),
  );
  timeSelect.disabled = times.length === 0;
  if (times.includes(previous)) timeSelect.value = previous;
}
dateInput.addEventListener("change", refreshTimes);
refreshTimes();

const FIELDS = {
  name: "res-name",
  email: "res-email",
  phone: "res-phone",
  party: "res-party",
  date: "res-date",
  time: "res-time",
  notes: "res-notes",
};

let icsUrl = null;

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const now = new Date();
  const values = Object.fromEntries(
    Object.entries(FIELDS).map(([key, id]) => [key, document.getElementById(id).value]),
  );
  const result = validateReservation(values, now);
  const errors = result.ok ? {} : result.errors;
  for (const [key, id] of Object.entries(FIELDS)) {
    const message = document.getElementById(`${id}-error`);
    if (message) message.textContent = errors[key] ?? "";
    document.getElementById(id).setAttribute("aria-invalid", errors[key] ? "true" : "false");
  }
  if (!result.ok) {
    document.getElementById(FIELDS[Object.keys(errors)[0]]).focus();
    return;
  }

  const { reservation } = result;
  const code = reservationCode();
  const [y, m, d] = reservation.date.split("-");
  $("#confirm-code").textContent = code;
  $("#confirm-text").textContent =
    `${reservation.party} ${reservation.party === 1 ? "pessoa" : "pessoas"}, ${d}/${m}/${y} às ${reservation.time}, em nome de ${reservation.name}.`;

  if (icsUrl) URL.revokeObjectURL(icsUrl);
  const ics = reservationIcs({ reservation, code, restaurant: RESTAURANT, address: ADDRESS, now });
  icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = $("#ics-link");
  link.href = icsUrl;
  link.download = `reserva-casa-brasa-${reservation.date}.ics`;

  $("#confirm-dialog").showModal();
  form.reset();
  refreshTimes();
});
$("#confirm-close").addEventListener("click", () => $("#confirm-dialog").close());

$("#year").textContent = String(new Date().getFullYear());
