# Secret Santa

A Secret Santa app for our family. It handles the draw, private reveals, wishlists and anonymous questions between a Secret Santa and their person. Available in Lithuanian and English.

## How it works

1. **The organizer creates a group**: name, date, budget, currency, family members, and optional rules (keep couples apart, don't repeat last year's pairs).
2. **Everyone opens the invite link** and picks their own name. That device then holds their personal key.
3. **The organizer draws names** when everyone is ready. The draw happens on the server; not even the organizer can see who got whom.
4. **Each person opens their gift** to reveal their match, browses their wishlist, asks anonymous questions and tracks their gift privately.

## Tech stack

| Part     | Choice                                                                           |
| -------- | -------------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite, MUI (heavily themed), TanStack Query, React Router   |
| Backend  | One Netlify Function (`netlify/functions/api.ts`) with Netlify Blobs for storage |
| Shared   | Zod schemas, types and the draw algorithm in `shared/`, used by browser and API  |
| Tests    | Vitest: draw algorithm, every API rule, translation completeness                 |
| Tooling  | Yarn 4, ESLint, Prettier (same settings as mmabis-next)                          |

```
shared/        Validation, types, limits and the draw: used by both sides
server/        Framework-free API (handleApi), storage adapters, security helpers
netlify/       The Netlify Function that wires the API to Netlify Blobs
src/
  theme/       Design tokens (colours, type, spacing, motion) and the MUI theme
  i18n/        en.ts is the source of truth; lt.ts is type-checked against it
  illustrations/  Hand-built SVG miniatures: village, figurines, gift box, snow globe
  components/  Reusable UI: shell, avatars, states, dialogs, setup editors, cards
  pages/       One file per screen; each loads on demand
```

## Develop

Requires Node 22+ and Corepack (`corepack enable`), which picks up Yarn 4 from `package.json`.

```sh
yarn install
yarn dev          # app + API on http://localhost:5173 (API data lives in memory)
yarn test         # unit and API tests
yarn lint
yarn typecheck
```

`yarn dev` serves the API from Vite with an in-memory store, so no Netlify account is needed. Data resets when the dev server restarts. To run against the real Netlify runtime and Blobs, use `npx netlify dev`.

## Tests

```sh
yarn test         # unit and API tests (Vitest): draw, API rules, validation, formatting, translations
yarn test:e2e     # end-to-end (Playwright): the whole app in a real browser, desktop and phone sizes
yarn test:e2e:ui  # the same, in Playwright's interactive runner
```

The end-to-end tests start their own dev server and use the installed Google Chrome. Without Chrome, run `yarn playwright install chromium` and then `PW_CHANNEL=chromium yarn test:e2e`.

They play the family: several people join from separate browsers, write wishlists with photos, the organizer draws names, everyone opens their gift, and Santas and recipients exchange anonymous messages. Organizer tools (edit, reset a link, reset the draw, delete) are covered too, and every screen is checked for accessibility problems (axe, WCAG 2.1 AA). Netlify runs `yarn test` before every deploy; run `yarn test:e2e` yourself before pushing bigger changes.

## Deploy to Netlify

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Netlify: **Add new site → Import an existing project**, then pick the repository. Everything else comes from `netlify.toml`:
    - build command `yarn ci` (lint, tests, then build; a failing test stops the deploy)
    - publish directory `dist`, functions in `netlify/functions`, Node 22
3. Deploy. Netlify Blobs is enabled automatically, so there are no environment variables or secrets to set.

## Security and privacy

- **The draw is server-side** and uses `crypto.randomInt`. Every valid assignment is equally likely.
- **Assignments are never sent to the organizer.** A person's match is returned only to them, and only once they open it. A Santa's identity never appears in messages to their recipient: no names, ids or other metadata. The tests check this.
- **Keys, not passwords.** Each person gets a 256-bit key when they pick their name, and the organizer gets one when creating the group. The server stores only SHA-256 hashes and compares them in constant time. Keys travel in the link's `#fragment`, which browsers never send to a server; the app moves them into local storage and removes them from the address bar.
- **Atomic writes** stop two people from claiming the same name and stop a double-tap from drawing twice.
- **Strict input validation** (Zod) with size limits on every request. Wishlist links must be `http(s)`, and uploads are checked by their actual bytes (JPEG, PNG or WebP only). Photos are resized and re-encoded in the browser, which also strips location data.
- **Headers:** a strict Content-Security-Policy (no third-party scripts, fonts or trackers; fonts are self-hosted), HSTS, `frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, `noindex`, and `no-store` on all API responses.
- **Data retention:** a scheduled function deletes each group 45 days after its exchange date, and the organizer can delete it at any time.

**Trade-off:** there are no accounts or passwords, so a personal link is the key. Anyone who has someone's personal link can see that person's match. The app says so where the link is shown. If a link is lost or claimed by mistake, the organizer can reset it, and the person picks their name again; their match stays the same.

## Music

The quiet background music is “Christmas” by Leberch, from [Pixabay](https://pixabay.com/music/) (Pixabay Content License, free to use in apps). It is `public/music/christmas.mp3`: replace that file to change the music. It starts on the first tap (browsers block sound before that) and the music button in the header switches it off; the choice is remembered on each device.

## Customising

- **Colours, type, spacing, motion:** `src/theme/tokens.ts`. They are also exposed as CSS variables, e.g. `var(--color-terracotta)`.
- **Text:** `src/i18n/en.ts` and `src/i18n/lt.ts`. A test fails if a key or placeholder is missing in either language.
- **Illustrations:** `src/illustrations/`. Each is a React component, so a scene can be swapped for a photographed or rendered image (`<img>` from `public/`) without touching the screens.
