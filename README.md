# ClassTrack

A school management system with separate access for admins, teachers, students and parents. Built during a one-month web development internship at GD Edutech in August 2025.

## What it does

| Module | Admin | Teacher | Student and parent |
| --- | --- | --- | --- |
| Attendance | Manage | Record and edit | View |
| Assignments | Manage | Create and edit | View (students can submit) |
| Exams and grades | Manage | Create and edit | View |
| Timetable | Manage | View | View |
| Announcements | Manage | Post | View |
| Student profiles | Manage | Create and edit | Own profile page |
| Teacher profiles and user accounts | Manage | View teachers | No access |

Each role has its own overview: the office sees the whole school, a teacher sees the week and their class register, a student sees their own day, and a parent switches between their children. The marks page is a gradebook with one column per subject.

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

### Showcase school

For a fuller demo, seed a separate database with four classes, 28 students, six teachers, full timetables, three weeks of registers, marks, homework and announcements:

```bash
MONGO_URI=mongodb://127.0.0.1:27017/classtrack_showcase npm run seed:showcase --prefix server
```

It only runs on a database whose name ends in `showcase`, never deletes anything, and can be run again to bring the dates up to today. Start the server on the same database, and build the client with `VITE_DEMO_LOGINS=true` to show one-click demo sign-in on the login page. Leave that setting off for a real school.

### Basic sample data

The seed script creates one admin, one teacher, one student and one parent for local testing, plus a sample exam and grade. Their logins are at the top of `server/src/seed/demo.js`. To add only what is missing, without deleting anything, run `npm run seed:demo --prefix server`. New accounts are created by an admin. Students see only their own profile, grades, submissions and attendance. A parent sees the same for students who list the parent's email under `guardians`.

Run the server tests with `npm test --prefix server`. They use a temporary in-memory MongoDB, which is downloaded on the first run.

## Project layout

```
client/src/pages        one file per screen
client/src/components   layout, dashboards and shared views
client/src/lib          data loading, dates, marks and attendance maths
client/src/ui.jsx       buttons, fields, drawers, tables
client/src/context      signed-in user state
server/src/routes       API routes and role rules
server/src/middleware   JWT and role checks, error handling
server/src/models       Mongoose schemas
server/src/seed         sample data
```

## Author

Shameem Muhammed: [GitHub](https://github.com/shameemxy) | [LinkedIn](https://linkedin.com/in/shameemxy) | [Portfolio](https://shameemxy.vercel.app)
