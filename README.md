# Crowdfunding / Static HTML

[Leia em português](./README.pt-BR.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

A crowdfunding platform with both of its sides, built with plain HTML, vanilla JavaScript and Tailwind CSS v4: the site where people back a project and the desk where the creator runs it. Backers get discovery by category, a campaign page with the story in content blocks, a goal bar, rewards with real stock, and a pledge flow that checks the minimum, allows a free amount above it and only asks for an address when the reward is physical. Creators get a block editor, reward CRUD, backers exportable to CSV, updates with an audience and scheduling, and an accountability page by budget line. Raised, backer count and percentage of goal are derived from confirmed pledges, so a refund changes the numbers immediately, and the outcome respects the funding model — all-or-nothing or flexible. Eight campaigns and a hundred and eighty pledges ship as seed data, persisted to `localStorage`, so nothing needs a backend.

Live preview: https://template.dev.br/preview/crowdfunding-html/

## Pages included

15 screens, covering the public site and the authenticated area:

- Home: featured campaign with its goal bar, trending campaigns, categories, almost-there projects, latest updates and how it works
- Discover: grid with filters by category, status and deadline, and sorting by trending, almost there, newest or ending soon
- Campaign: cover, story in content blocks, goal bar with amount, backers and days left, rewards with stock, updates, questions and recent backers
- Back this project: choose a reward, set a free amount above the minimum, delivery details when the reward is physical, and a summary
- Category: the campaigns in it and what the category has raised so far
- How it works: all-or-nothing versus flexible funding, fees, deadlines and an FAQ accordion
- Login and Register: standalone auth screens
- Dashboard: raised, backers, percentage of goal, days left, a raised-per-day chart, most chosen rewards and the latest pledges
- Campaigns: list by status — draft, in review, live, finished — with progress
- Campaign editor: four tabs — story, goal and deadline, rewards and publishing
- Backers: table with amount, reward, payment status and delivery address, exportable to CSV
- Updates: posts for backers, with audience and scheduling
- Accountability: where the money went, by budget line, with percentages
- Settings: profile, creator, payouts, theme and language
- Not found: 404 page

## Tech stack

- Static HTML pages — one file per screen, no framework
- Tailwind CSS v4 compiled by the Tailwind CLI into `assets/css/tailwind.css`
- Vanilla JavaScript in `assets/js/`, loaded as classic scripts — no bundler at runtime
- State kept in `localStorage`, mirroring the store shape of the other stacks
- Client-side i18n from `assets/i18n/*.json` (en, es, pt-BR)
- ApexCharts 3.49 from a CDN
- Web app manifest and service worker for the installable PWA

## Requirements

- Node.js 18 or newer
- npm

## Getting started

```bash
npm install
npm run build
npm run dev
```

`npm run build` compiles the stylesheet; `npm run dev` serves the folder. Any static file server works — the pages have no build-time templating. Demo credentials:

- `criador@vaquinha.com` / `demo123`

Any non-empty email and password logs in; the pair above is the account suggested on the login screen and the one the seed data belongs to.

## Build for production

```bash
npm run build
```

Recompiles `assets/css/tailwind.css`. Deploy the folder as-is to any static host.

## Project structure

```
.
├── *.html             one file per screen
└── assets/
    ├── css/           app.css (source) and tailwind.css (built)
    ├── i18n/          en.json, es.json, pt-BR.json
    └── js/            data.js, query.js, state.js, i18n.js, format.js, icons.js, layout.js, cf.js
```

## Theming and customization

Tailwind CSS v4 is configured in CSS, not in a JavaScript config file. The stylesheet imports Tailwind, declares the dark variant and defines the design tokens inside `@theme`: the Outfit font family, extra breakpoints and the brand color ramp (`--color-brand-25` through `--color-brand-950`). Semantic surface tokens use the `--tx-` prefix. Dark mode is a class on the root element, toggled at runtime and persisted. Category colours and icons are data, so adding a category is a data change rather than a template change.

## Internationalization

Three locales ship with the template: English, Spanish and Brazilian Portuguese. The browser language is detected on first load and the header switcher persists the choice. Plurals use the CLDR rules of the active language, so counts read correctly in all three. Dates, currency and durations are formatted per locale.

## The same system in other stacks

The same system exists in five stacks, all sharing the screens and the visual identity, and all of them are free:

- React 19: https://github.com/danilo62x/crowdfunding-react
- Vue 3.5: https://github.com/danilo62x/crowdfunding-vue3
- Angular 19: https://github.com/danilo62x/crowdfunding-angular
- Laravel 11 + Blade: https://github.com/danilo62x/crowdfunding-laravel

The full catalog of free and paid templates is at https://template.dev.br

## Support this project

This template is free and MIT licensed. If it saves you time, you can support the work with a donation at https://template.dev.br/doar?template=crowdfunding-html

## License

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
