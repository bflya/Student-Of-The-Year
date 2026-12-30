# Student of the Year

A full-stack voting platform for a Student of the Year award. The application provides a multi-stage voting experience, voter access codes, candidate management, and an administrative dashboard.

## Features

- Personal voter access codes; code values are stored as keyed hashes.
- Three voting categories: **Boy**, **Girl**, and **Student of the Year**.
- A completed ballot per voter, with server-side and database-level validation.
- Admin interface for managing nominees, voter access codes, settings, results, and audit records.
- CSV export of administrative voting data.
- Candidate photo support.
- Animated, multi-stage voting experience.

## Technology stack

- **Frontend:** Next.js 16, React 19, TypeScript
- **Styling and motion:** Tailwind CSS 4, Framer Motion
- **Database:** PostgreSQL
- **Database access:** Drizzle ORM and Drizzle Kit
- **Runtime and package manager:** Node.js and npm

## Requirements

Before running the project, install:

- A Node.js version compatible with the installed Next.js version
- npm (included with Node.js)
- PostgreSQL, running locally or on a reachable database server

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/bflya/Student-Of-The-Year.git
cd Student-Of-The-Year
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your local environment file

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux:

```bash
cp .env.example .env
```

### 4. Configure environment variables

Open `.env` and set the following values:

```env
DATABASE_URL="your_postgresql_connection_string"
ADMIN_PASSWORD="your_strong_admin_password"
SESSION_SECRET="your_long_random_secret"
```

Generate a session secret with:

```bash
openssl rand -hex 32
```

Use your own PostgreSQL connection string for `DATABASE_URL`. Do not commit your `.env` file or share these secret values.

### 5. Create the database schema

Make sure PostgreSQL is running and the database in `DATABASE_URL` exists. Then run:

```bash
npm run db:push
```

### 6. Start the development server

```bash
npm run dev
```

Open the application at:

- **Voting application:** http://localhost:3000
- **Admin page:** http://localhost:3000/admin

The application may initialize required database constraints and seed records on its first run, depending on the current project configuration.

## Project structure

```text
student-of-the-year/
├── src/
│   ├── app/
│   │   ├── admin/          # Admin page
│   │   └── api/            # API route handlers
│   ├── components/         # Voting and admin components
│   └── lib/                # Shared server and client utilities
├── .env.example            # Environment variable template
├── drizzle.config.ts       # Drizzle configuration
├── package.json
└── README.md
```

The exact folder structure may change as the project develops.

## Security and privacy notes

This project is a student project and has not been independently audited or certified as an election system.

- Voting is not anonymous. Administrative ballot exports may associate voters with their selections.
- Voter names and nominee photos may be publicly accessible through the application.
- Repeated incorrect access-code attempts can temporarily lock a voter account.
- The admin login throttle is in-memory and per application process; it is not a distributed rate limiter.
- The application uses one shared admin password and does not currently provide two-factor authentication.
- Automated tests are not currently included.

Do not use this application for a real election or collect real student information until its security, privacy, access-control, and data-retention design has been reviewed and approved by the responsible school or organization.

Never commit `.env`, production credentials, real voter records, access codes, database backups, or private exports.

## Contributing

Contributions, bug reports, and suggestions are welcome.

When submitting a change:

1. Explain the problem or improvement.
2. Describe the changes you made.
3. Test the affected functionality.
4. Open a pull request with a clear summary.

## License

No license has been specified yet. Unless a license is added to this repository, do not assume that the code is available for reuse, modification, or redistribution.
