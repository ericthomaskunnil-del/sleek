# Sleek Dating App (Node.js, Express, EJS)

A minimal, modern, youth-centric dating app scaffold using Node.js, Express and EJS. Runs in Docker.

Features:
- Sign up / log in (bcrypt + sessions)
- Simple profile page
- Basic "matches" feed (demo)

Quick start (Docker):

1. Build and run with Docker Compose:

```bash
docker-compose up --build
```

2. Open http://localhost:3001

Demo account
-----------
Use the built-in demo account to explore the dashboard and saved matches:

- Email: demo@demo
- Password: demo123

Log in at /login and visit /dashboard to see saved matches.

Run locally (dev):

```bash
npm install
npm run dev
```

Notes:
- This project uses a simple JSON file for storage (data/users.json) for demo purposes.
- For production, replace with a real DB and a session store.
