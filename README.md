# Student of the Year

A full-stack student awards voting platform built with Next.js, React, PostgreSQL, and Drizzle ORM.

## Features

- Personal voter access codes; code values are stored as keyed hashes.
- Three voting categories: Boy, Girl, and Student of the Year.
- A completed ballot per voter, with server-side and database-level validation.
- Admin interface for managing nominees, voters, access codes, settings, results, and audit records.
- CSV export of administrative voting data.
- Candidate photo support.
- Animated, multi-stage voting experience.

## Technology

- **Frontend:** Next.js 16, React 19, TypeScript
- **Styling and motion:** Tailwind CSS 4, Framer Motion
- **Database:** PostgreSQL
- **Database access:** Drizzle ORM and Drizzle Kit

## Requirements

- Node.js compatible with the installed Next.js version
- npm
- PostgreSQL

## Run locally

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR-USERNAME/student-of-the-year.git
   cd student-of-the-year
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Edit `.env` and set:
   - `DATABASE_URL` to your PostgreSQL connection string.
   - `ADMIN_PASSWORD` to a strong, unique admin password.
   - `SESSION_SECRET` to a long, randomly generated secret.

   Generate a secret with:

   ```bash
   openssl rand -hex 32
   ```

5. Create the database named in `DATABASE_URL`, then apply the Drizzle schema:

   ```bash
   npm run db:push
   ```

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open `http://localhost:3000`. The admin interface is available at `http://localhost:3000/admin`.

The application initializes required database constraints and triggers on its first request and seeds placeholder records. Review the seeded records and configure the election before allowing anyone to vote.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript type checker |
| `npm run db:push` | Apply the Drizzle schema to the configured database |

## Project structure

```text
.
├── src/
│   ├── app/
│   │   ├── admin/             # Admin page
│   │   └── api/               # API route handlers
│   ├── components/            # Voting, intro, and admin UI
│   ├── db/                    # Database connection and schema
│   └── lib/                   # Shared server and client utilities
├── .env.example               # Environment variable template
├── drizzle.config.ts          # Drizzle configuration
├── package.json
└── README.md
```

## Security and privacy notes

This project is a student project and should not be treated as a certified election system.

- Voting is **not anonymous**: administrative ballot exports can associate voters with their selections.
- Voter names and nominee photos are publicly accessible through the application.
- Repeated incorrect access-code attempts can temporarily lock a voter account.
- The admin login throttle is in-memory and per application process; it is not a distributed rate limiter.
- The application uses one shared admin password and does not provide two-factor authentication.
- Automated tests are not currently included.

Do not use this application for a real election or collect real student information until its security, privacy, access-control, and data-retention design has been reviewed and approved by the responsible school or organization.

## Environment variables

See `.env.example`. Never commit `.env`, production credentials, real voter records, access codes, database backups, or private exports.

## Contributing

Issues and pull requests are welcome. Before submitting a change:

1. Explain the problem or improvement.
2. Keep changes focused and include relevant context.
3. Run `npm run lint` and `npm run typecheck`.
4. Do not include secrets or real personal data in commits, screenshots, test fixtures, or issue reports.

## License

No license has been applied yet. Unless a license is added by the copyright holder, others do not automatically receive permission to reuse, modify, or distribute this project's code.
