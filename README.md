# Casa Brasa (demo site)

**Live demo:** <https://claudecpmclaude-jpg.github.io/restaurant-site/>

A website for a **fictional** restaurant in Brasília, in Brazilian Portuguese,
with an editorial, dark-and-ember look. It shows a menu, tells visitors whether
the restaurant is open right now, and takes table reservations.

Plain HTML, CSS and JavaScript modules, no framework and no build step.

## Features

- **"Open now" status in Brasília time.** Opening hours are evaluated in
  `America/Sao_Paulo` with `Intl.DateTimeFormat`, so a visitor in Lisbon or
  Tokyo sees the same answer as one in Brasília. When closed, it says when it
  opens next ("abre hoje às 19h", "amanhã", "terça").
- **Menu** with accessible tabs (arrow-key navigation, `aria-selected`,
  `tabpanel`) and vegetarian / gluten-free filters.
- **Reservations** with real rules: lunch and dinner services, last seating 90
  minutes before closing, two hours' notice, up to 30 days ahead, closed on
  Mondays, and groups over 8 sent to the phone.
- **Calendar file.** The confirmation offers an `.ics` download that follows
  RFC 5545: CRLF line endings, escaped text, lines folded at 75 bytes without
  splitting UTF-8 characters, and a `VTIMEZONE` for Brasília.
- **Confirmation codes** without look-alike characters (no `0/O`, `1/I`).

## Structure

```
src/hours.js         Schedule and open/closed status in Brasília time
src/reservation.js   Seating times, validation, codes, .ics generation
src/menu.js          Menu data and filters
src/main.js          Page wiring
test/                Unit tests and jsdom page tests
```

## Run it

```bash
npx serve .
npm install
npm test        # 16 tests, including one that runs with the machine set to Tokyo time
npm run lint    # html-validate and prettier
```

CI runs lint and tests, and deploys to GitHub Pages from `main`.

## Notes

- The restaurant, dishes, prices and address are made up, and the page says so.
- Nothing is sent anywhere; the reservation ends at the confirmation.
- Tested in jsdom; not yet checked visually across real browsers and devices.

## License

MIT
