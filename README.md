# salu_project

A web app for tracking job applications: capture, organize, and manage your job search in one place.

## Current status

The project is at an early stage. Right now it contains only a landing page with a headline, a short description, and a "Start for free" button. The button isn't connected to anything yet, and the tracking features haven't been built.

## Tech stack

| Library | Version | Used for |
| --- | --- | --- |
| [Next.js](https://nextjs.org) (App Router) | 16.5 | Framework, routing, and builds |
| [React](https://react.dev) | 19.3 | User interface |
| [TypeScript](https://www.typescriptlang.org) | 5.9 | Type checking |
| [Tailwind CSS](https://tailwindcss.com) | 4.3 | Styling |
| [shadcn/ui](https://ui.shadcn.com) | 4.24 | UI components, copied into `components/ui` |
| [ESLint](https://eslint.org) | 10 | Linting, with the Next.js rules |

These packages support the shadcn/ui components:

| Library | Used for |
| --- | --- |
| [Base UI](https://base-ui.com) (`@base-ui/react`) | The unstyled, accessible button that the shadcn/ui button is built on |
| [class-variance-authority](https://cva.style) | Button variants and sizes |
| [cn](https://github.com/shadcn-ui/cn) | Merging Tailwind class names |
| [tw-animate-css](https://github.com/Wombosvideo/tw-animate-css) | Animation classes for Tailwind |
| [Lucide](https://lucide.dev) (`lucide-react`) | Icons (installed, not used yet) |

## Getting started

You need npm and [Node.js](https://nodejs.org) 22 (22.13 or later) or 24 and newer.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). The page updates as you edit the code.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run start` | Runs the production build (run `npm run build` first) |
| `npm run lint` | Checks the code with ESLint |

## Project structure

```
app/
  layout.tsx        Root layout, fonts, and page metadata
  page.tsx          Landing page
  globals.css       Tailwind setup and color theme (light and dark)
components/ui/
  button.tsx        shadcn/ui button
lib/
  utils.ts          Exports the cn() helper
public/             Static images
components.json     shadcn/ui settings
next.config.ts      Next.js settings
```

## Adding UI components

Add more shadcn/ui components with its command-line tool. For example, to add a card:

```bash
npx shadcn@latest add card
```

The component is saved in `components/ui`, where you can edit it. To change the colors, edit the variables in `app/globals.css`.
