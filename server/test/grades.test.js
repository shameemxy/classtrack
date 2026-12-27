// Set before the app loads, so dotenv can never point a test at a real database.
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';
process.env.JWT_SECRET = 'test-secret';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/index');
const User = require('../src/models/User');
const StudentProfile = require('../src/models/StudentProfile');
const Grade = require('../src/models/Grade');

let mongod;
const tokens = {};
const students = {};
const grades = {};
const examId = new mongoose.Types.ObjectId();

const get = (url, who) => {
  const req = request(app).get(url);
  return who ? req.set('Authorization', `Bearer ${tokens[who]}`) : req;
};
const studentIdsIn = (res) => res.body.map((grade) => grade.studentId).sort();
const idsOf = (...names) => names.map((name) => String(students[name]._id)).sort();

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const users = {};
  const roles = { admin: 'admin', teacher: 'teacher', alice: 'student', loner: 'student', parent: 'parent', stranger: 'parent' };
  for (const [name, role] of Object.entries(roles)) {
    users[name] = await User.create({ name, role, email: `${name}@test.dev`, password: 'Password1!' });
    tokens[name] = jwt.sign({ id: users[name]._id }, process.env.JWT_SECRET);
  }

  // "parent" has two children (one saved with a different email case). "carol" is someone else's.
  students.alice = await StudentProfile.create({ name: 'Alice', userId: users.alice._id, guardians: [{ email: 'parent@test.dev' }] });
  students.bob = await StudentProfile.create({ name: 'Bob', guardians: [{ email: 'PARENT@Test.Dev' }] });
  students.carol = await StudentProfile.create({ name: 'Carol', contact: { email: 'parent@test.dev' }, guardians: [{ email: 'other@test.dev' }] });

  for (const name of Object.keys(students)) {
    grades[name] = await Grade.create({ examId, studentId: students[name]._id, marks: 50 });
  }
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('student', () => {
  it('lists only their own grades', async () => {
    for (const url of ['/api/grades', `/api/grades?examId=${examId}`]) {
      const res = await get(url, 'alice');
      assert.equal(res.status, 200);
      assert.deepEqual(studentIdsIn(res), idsOf('alice'));
    }
  });

  it('can read their own grade', async () => {
    assert.equal((await get(`/api/grades?studentId=${students.alice._id}`, 'alice')).status, 200);
    assert.equal((await get(`/api/grades/${grades.alice._id}`, 'alice')).status, 200);
  });

  it("gets 403 for another student's ID in the query", async () => {
    assert.equal((await get(`/api/grades?studentId=${students.bob._id}`, 'alice')).status, 403);
  });

  it("gets 403 for another student's grade ID", async () => {
    assert.equal((await get(`/api/grades/${grades.bob._id}`, 'alice')).status, 403);
  });
});

describe('parent', () => {
  it('sees all their children, ignoring email case, and not contact.email matches', async () => {
    const res = await get('/api/grades', 'parent');
    assert.deepEqual(studentIdsIn(res), idsOf('alice', 'bob'));
    assert.equal((await get(`/api/grades/${grades.bob._id}`, 'parent')).status, 200);
  });

  it('gets 403 for other children', async () => {
    assert.equal((await get(`/api/grades?studentId=${students.carol._id}`, 'parent')).status, 403);
    assert.equal((await get(`/api/grades/${grades.carol._id}`, 'parent')).status, 403);
  });
});

describe('unlinked accounts', () => {
  it('get an empty list', async () => {
    for (const who of ['loner', 'stranger']) {
      const res = await get('/api/grades', who);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, []);
    }
  });
});

describe('staff', () => {
  it('see every grade and can filter by student', async () => {
    for (const who of ['admin', 'teacher']) {
      assert.deepEqual(studentIdsIn(await get('/api/grades', who)), idsOf('alice', 'bob', 'carol'));
      assert.deepEqual(studentIdsIn(await get(`/api/grades?studentId=${students.carol._id}`, who)), idsOf('carol'));
      assert.equal((await get(`/api/grades/${grades.carol._id}`, who)).status, 200);
    }
  });
});

describe('bad requests', () => {
  it('returns 401 without a token', async () => {
    assert.equal((await get('/api/grades')).status, 401);
    assert.equal((await get(`/api/grades/${grades.alice._id}`)).status, 401);
  });

  it('returns 404 for a missing grade', async () => {
    assert.equal((await get(`/api/grades/${new mongoose.Types.ObjectId()}`, 'alice')).status, 404);
  });

  it('rejects query objects such as $ne', async () => {
    assert.equal((await get(`/api/grades?studentId[$ne]=${students.alice._id}`, 'alice')).status, 400);
    assert.equal((await get('/api/grades?examId[$ne]=x', 'alice')).status, 400);
  });

  it('returns 400 for a malformed ID', async () => {
    assert.equal((await get('/api/grades/not-an-id', 'alice')).status, 400);
    assert.equal((await get('/api/grades?studentId=not-an-id', 'teacher')).status, 400);
  });
});
