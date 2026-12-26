# How to run ClassTrack

Run all commands from the project root. You need Node.js and MongoDB (local or Atlas).

## First-time setup

1. Install both apps:

   ```bash
   npm install --prefix server
   npm install --prefix client
   ```

2. Create `server/.env`:

   ```env
   MONGO_URI=your-mongodb-connection-string
   JWT_SECRET=a-long-random-string
   PORT=5000
   ```

3. Load the sample data, **once, into an empty database**:

   ```bash
   npm run seed --prefix server -- --force
   ```

   > **Warning:** seeding deletes all users, student and teacher profiles, classes,
   > announcements, exams and grades. Never run it on a database you care about.

## Everyday start

1. If you use Atlas, check that the cluster is not paused.
2. Terminal 1: `npm start --prefix server`
3. Terminal 2: `npm run dev --prefix client`

Do not seed again. Your data is already there.

## Sample logins

| Role    | Email                  | Password    |
| ------- | ---------------------- | ----------- |
| Admin   | admin@classtrack.dev   | Admin123!   |
| Teacher | teacher@classtrack.dev | Teacher123! |
| Student | student@classtrack.dev | Student123! |
| Parent  | parent@classtrack.dev  | Parent123!  |

These are for local testing only.
