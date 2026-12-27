process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';
process.env.JWT_SECRET = 'test-secret';

const { it } = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const seed = path.join(__dirname, '../src/seed/seed.js');
const demoSeed = path.join(__dirname, '../src/seed/demo.js');

// Runs outside the server folder, so server/.env is never loaded.
const runSeed = (args, env, script = seed) =>
  new Promise((resolve) => {
    const options = { cwd: os.tmpdir(), env: { ...process.env, ...env }, timeout: 30000 };
    execFile(process.execPath, [script, ...args], options, (error, stdout, stderr) =>
      resolve({ code: error ? error.code : 0, output: stdout + stderr })
    );
  });

it('refuses without --force and in production, without connecting', async () => {
  // A fake database that only counts connection attempts.
  let connections = 0;
  const fake = net.createServer((socket) => {
    connections += 1;
    socket.destroy();
  });
  await new Promise((resolve) => fake.listen(0, '127.0.0.1', resolve));
  const MONGO_URI = `mongodb://someuser:s3cretpass@127.0.0.1:${fake.address().port}/school`;

  const noForce = await runSeed([], { MONGO_URI, NODE_ENV: 'development' });
  const production = await runSeed(['--force'], { MONGO_URI, NODE_ENV: 'production' });
  fake.close();

  assert.equal(noForce.code, 1);
  assert.match(noForce.output, /127\.0\.0\.1:\d+", database "school"/);
  assert.match(noForce.output, /--force/);
  assert.doesNotMatch(noForce.output, /someuser|s3cretpass/);
  assert.equal(production.code, 1);
  assert.match(production.output, /production/);
  assert.equal(connections, 0);
});

it('with --force loads sample data the parent can read, and can be re-run', async () => {
  const mongod = await MongoMemoryServer.create();
  try {
    const env = { MONGO_URI: mongod.getUri('seedtest'), NODE_ENV: 'test' };
    for (let run = 0; run < 2; run += 1) {
      const result = await runSeed(['--force'], env);
      assert.equal(result.code, 0, result.output);
    }

    await mongoose.connect(env.MONGO_URI);
    const app = require('../src/index');
    const login = await request(app).post('/api/auth/login').send({ email: 'parent@classtrack.dev', password: 'Parent123!' });
    const res = await request(app).get('/api/grades').set('Authorization', `Bearer ${login.body.token}`);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].marks, 86);
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
});

it('demo seed adds only what is missing and keeps existing records', async () => {
  const mongod = await MongoMemoryServer.create();
  try {
    const env = { MONGO_URI: mongod.getUri('demotest'), NODE_ENV: 'test' };
    await mongoose.connect(env.MONGO_URI);
    const User = require('../src/models/User');
    await User.create({ name: 'Real Admin', email: 'admin@classtrack.dev', password: 'my-own-password', role: 'admin' });

    const first = await runSeed([], env, demoSeed);
    assert.equal(first.code, 0, first.output);
    const count = async () => {
      const collections = await mongoose.connection.db.listCollections().toArray();
      const sizes = await Promise.all(collections.map(({ name }) => mongoose.connection.db.collection(name).countDocuments()));
      return sizes.reduce((sum, size) => sum + size, 0);
    };
    const before = await count();
    const second = await runSeed([], env, demoSeed);
    assert.match(second.output, /0 record\(s\) added/);
    assert.equal(await count(), before);

    const app = require('../src/index');
    const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });
    assert.equal((await login('admin@classtrack.dev', 'my-own-password')).status, 200);

    // Five students in the class: the student and the parent each see one.
    for (const [email, password, seen] of [['student@classtrack.dev', 'Student123!', 1], ['parent@classtrack.dev', 'Parent123!', 1], ['teacher@classtrack.dev', 'Teacher123!', 5]]) {
      const { token } = (await login(email, password)).body;
      const get = (url) => request(app).get(url).set('Authorization', `Bearer ${token}`);
      const attendance = (await get('/api/attendance')).body;
      assert.equal(attendance.length, 20);
      assert.ok(attendance.every((day) => day.records.length === seen), email);
      const grades = (await get('/api/grades')).body;
      assert.equal(grades.length, seen * 3, email);
    }
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
});

it('showcase seed refuses other databases, repeats cleanly and keeps families apart', async () => {
  const showcase = path.join(__dirname, '../src/seed/showcase.js');
  const mongod = await MongoMemoryServer.create();
  try {
    const refused = await runSeed([], { MONGO_URI: mongod.getUri('school'), NODE_ENV: 'test' }, showcase);
    assert.equal(refused.code, 1);
    assert.match(refused.output, /Refusing to seed "school"/);

    const env = { MONGO_URI: mongod.getUri('school_showcase'), NODE_ENV: 'test' };
    const first = await runSeed([], env, showcase);
    assert.equal(first.code, 0, first.output);
    const second = await runSeed([], env, showcase);
    assert.match(second.output, /0 record\(s\) added/);

    await mongoose.connect(env.MONGO_URI);
    const Timetable = require('../src/models/Timetable');
    const lessons = await Timetable.find({}).lean();
    assert.equal(lessons.length, 100);
    assert.equal(new Set(lessons.map((l) => `${l.teacherId} ${l.dayOfWeek} ${l.startTime}`)).size, 100, 'a teacher is in two rooms at once');

    const app = require('../src/index');
    const as = async (email, password) => {
      const { token } = (await request(app).post('/api/auth/login').send({ email, password })).body;
      return (url) => request(app).get(url).set('Authorization', `Bearer ${token}`);
    };
    const teacher = await as('maths.teacher@classtrack.dev', 'Teacher123!');
    const everyone = (await teacher('/api/students')).body;
    assert.equal(everyone.length, 28);
    for (const [email, password, names] of [
      ['student@classtrack.dev', 'Student123!', ['Aarav Shetty']],
      ['student2@classtrack.dev', 'Student123!', ['Zara Rahman']],
      ['parent@classtrack.dev', 'Parent123!', ['Aarav Shetty', 'Anvi Shetty']],
      ['parent2@classtrack.dev', 'Parent123!', ['Zara Rahman']]
    ]) {
      const get = await as(email, password);
      assert.equal((await get('/api/students')).status, 403);
      for (const { _id, name } of everyone) {
        const allowed = names.includes(name) ? 200 : 403;
        assert.equal((await get(`/api/students/${_id}`)).status, allowed, `${email} ${name}`);
        assert.equal((await get(`/api/grades?studentId=${_id}`)).status, allowed, `${email} ${name}`);
      }
    }
  } finally {
    await mongoose.disconnect();
    await mongod.stop();
  }
});
