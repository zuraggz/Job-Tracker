# Job Tracker

A web app for tracking job applications: capture, organize, and manage your job search in one place.

## Features

- Sign up and sign in with email and password
- A personal board with five columns: Wish List, Applied, Interviewing, Offer, and Rejected
- Add, edit, and delete job applications, with tags, salary, notes, and a link to the posting
- Drag jobs between columns, or move them from the job's menu

The "Delete Column" menu item is a placeholder and is disabled.

## Tech stack

| Library | Version | Used for |
| --- | --- | --- |
| [Next.js](https://nextjs.org) (App Router) | 16.5 | Framework, routing, and builds |
| [React](https://react.dev) | 19.3 | User interface |
| [TypeScript](https://www.typescriptlang.org) | 5.9 | Type checking |
| [Tailwind CSS](https://tailwindcss.com) | 4.3 | Styling |
| [shadcn/ui](https://ui.shadcn.com) | 4.24 | UI components, copied into `components/ui` |
| [MongoDB](https://www.mongodb.com) with [Mongoose](https://mongoosejs.com) | 9.13 (Mongoose) | Database |
| [Better Auth](https://www.better-auth.com) | 1.7 | Accounts and sessions |
| [dnd kit](https://dndkit.com) | 6.3 | Drag and drop |
| [ESLint](https://eslint.org) | 10 | Linting, with the Next.js rules |

These packages support the shadcn/ui components:

| Library | Used for |
| --- | --- |
| [Base UI](https://base-ui.com) (`@base-ui/react`) | The unstyled, accessible components that shadcn/ui is built on |
| [class-variance-authority](https://cva.style) | Button variants and sizes |
| [cn](https://github.com/shadcn-ui/cn) | Merging Tailwind class names |
| [tw-animate-css](https://github.com/Wombosvideo/tw-animate-css) | Animation classes for Tailwind |
| [Lucide](https://lucide.dev) (`lucide-react`) | Icons |

## Getting started

You need npm and [Node.js](https://nodejs.org) 22 (22.13 or later) or 24 and newer.

You also need a MongoDB database, such as a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. Install the packages:

   ```bash
   npm install
   ```

2. Create a file named `.env.local` in the project folder:

   ```env
   MONGODB_URI=your-connection-string/job-board
   BETTER_AUTH_SECRET=a-long-random-string
   BETTER_AUTH_URL=http://localhost:3000
   NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
   ```

   Keep this file private. Git ignores it.

3. Start the app:

   ```bash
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
| `npm test` | Runs the unit tests |
| `npm run test:coverage` | Runs the unit tests and fails if a covered file is below 90% |
| `npm run seed:jobs -- you@example.com` | Adds 15 sample jobs to that account's board, if it's empty |

## Project structure

```
app/
  page.tsx            Landing page
  sign-in/, sign-up/  Account pages
  dashboard/          The job board
  api/auth/           Better Auth endpoints
components/           Navbar, board, job cards, and dialogs
  ui/                 shadcn/ui components
lib/
  actions/            Server actions that add, edit, move, and delete jobs
  auth/               Better Auth setup
  hooks/              Board state in the browser
  models/             Mongoose models
  db.ts               Database connection
  init-user-board.ts  Creates a new account's board
scripts/seed.ts       Adds sample jobs
tests/                Unit tests
proxy.ts              Redirects based on whether you're signed in
```

## Adding UI components

Add more shadcn/ui components with its command-line tool. For example, to add a card:

```bash
npx shadcn@latest add card
```

The component is saved in `components/ui`, where you can edit it. To change the colors, edit the variables in `app/globals.css`.
