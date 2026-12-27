# ClassTrack

A school management system with separate access for admins, teachers, students and parents. Built during a one-month web development internship at GD Edutech in August 2025.

## What it does

| Module | Admin | Teacher | Student and parent |
| --- | --- | --- | --- |
| Attendance | Manage | Record and edit | View |
| Assignments | Manage | Create and edit | View (students can submit) |
| Exams and grades | Manage | Create and edit | View |
| Timetable | Manage | View | View |
| Announcements | Manage | Post and edit | View |
| Student profiles | Manage | Create and edit | Own profile page |
| Teacher profiles and user accounts | Manage | View teachers | No access |

Grades are available through the API and don't have their own page yet.

## Stack

- **Client:** React, React Router, Vite, Tailwind CSS, Axios
- **Server:** Node.js, Express, MongoDB with Mongoose
- **Auth:** JWT sessions, bcrypt password hashing, role checks on each API route

## How a request flows

```
React page -> Axios (Bearer token) -> Express route
                                        |-- authenticate: verify the JWT, load the user
                                        |-- authorize: is this role allowed?
                                        '-- controller -> Mongoose -> MongoDB
```

## Run it locally

You need Node.js and a MongoDB database, either local or on Atlas.

1. Clone the repo and install both apps:

   ```bash
   git clone https://github.com/shameemxy/classtrack.git
   cd classtrack
   npm install --prefix server
   npm install --prefix client
   ```

2. Create `server/.env`:

   ```env
   MONGO_URI=your-mongodb-connection-string
   JWT_SECRET=a-long-random-string
   PORT=5000
   ```

   The client uses `http://localhost:5000/api` by default. To change it, set `VITE_API_URL` in `client/.env`.

3. Add sample data to an **empty** database:

   ```bash
   npm run seed --prefix server -- --force
   ```

   **Warning:** this first deletes every existing user, student and teacher profile, class, announcement, exam and grade. Run it once on a new database, never on real data. The script refuses to run without `--force`, or when `NODE_ENV` is `production`.

4. Start each app in its own terminal:

   ```bash
   npm start --prefix server
   npm run dev --prefix client
   ```

The seed script creates one admin, one teacher, one student and one parent for local testing, plus a sample exam and grade. Their logins are at the top of `server/src/seed/demo.js`. To add only what is missing, without deleting anything, run `npm run seed:demo --prefix server`. New accounts are created by an admin. Students see only their own profile, grades, submissions and attendance. A parent sees the same for students who list the parent's email under `guardians`.

Run the server tests with `npm test --prefix server`. They use a temporary in-memory MongoDB, which is downloaded on the first run.

## Project layout

```
client/src/pages        one file per screen
client/src/context      signed-in user state
server/src/routes       API routes and role rules
server/src/middleware   JWT and role checks, error handling
server/src/models       Mongoose schemas
server/src/seed         sample data
```

## Author

Shameem Muhammed: [GitHub](https://github.com/shameemxy) | [LinkedIn](https://linkedin.com/in/shameemxy) | [Portfolio](https://shameemxy.vercel.app)
