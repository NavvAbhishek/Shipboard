# Branch Tracker

A small local web app for tracking Bitbucket branches across repositories by
hand. It runs only on this Mac and does not connect to Bitbucket.

## Run it

You need [Go](https://go.dev) and [Node.js](https://nodejs.org).

The first time, install everything (this can take a few minutes):

```bash
npm run setup
```

Then, every time you want to use the app:

```bash
npm run dev
```

Open <http://localhost:5173>. Press `Ctrl+C` in the terminal to stop.

Run both commands from this folder, not from `web/`. Running `npm run dev`
inside `web/` starts only the page, without the API.

## The two pages

- **Branches** (<http://localhost:5173>): add, edit, move and delete.
- **Overview** (<http://localhost:5173/#overview>): a view-only board with a
  column for Developing and one for Production, and a card for each branch.
  You can search by repository name or pick one from the dropdown.

A repository can have a nickname, such as Devicehub. The app shows it instead of
the full name. Set it when you add a repository, or with the pencil button.

Both pages can filter by last updated date: this week (from Monday), this month,
or a date range. Editing a branch or changing its stage updates that date.

## Your data

Everything is stored in one file, created the first time you run the app:

```
server/data/branch-tracker.db
```

**To back it up**, stop the app and copy that file somewhere safe.

**To restore it**, stop the app and put your copy back in the same place with
the same name.

The file is listed in `.gitignore`, so git will not back it up for you.

## Stages

| Stage      | Meaning                         |
| ---------- | ------------------------------- |
| Developing | Still working on it, not merged |
| Production | Merged into production          |

## Where things are

- `server/`: the API, written in Go with Gin and SQLite
  - `main.go`: starts the server and lists every API address
  - `db.go`: opens the database and creates the tables
  - `repositories.go`, `branches.go`: what each API address does
  - `api_test.go`: the API tests
- `web/src/`: the page, written in React and TypeScript
  - `App.tsx`: shows the right page
  - `pages/`: the Branches and Overview pages
  - `components/`: the cards, filters, table and dialogs
  - `components/ui/`: ready-made parts from shadcn/ui
  - `lib/`: API calls, data loading and small helpers

## Run the tests

```bash
npm test
```

## If something goes wrong

- **"Can't reach the API server"**: check the terminal where `npm run dev` is
  running. If it stopped, start it again.
- **"address already in use" or "Found another Vite dev process"**: the app is
  already running in another terminal. Use that one, or stop it first.
