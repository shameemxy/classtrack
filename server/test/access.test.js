// Set before the app loads, so dotenv can never point a test at a real database.
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';
process.env.JWT_SECRET = 'test-secret';

const { describe, it, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/index');
const User = require('../src/models/User');
const StudentProfile = require('../src/models/StudentProfile');
const Assignment = require('../src/models/Assignment');
const Attendance = require('../src/models/Attendance');
const Announcement = require('../src/models/Announcement');

let mongod;
let assignment;
const tokens = {};
const students = {};
const classId = new mongoose.Types.ObjectId();

const call = (method, url, who, body) => {
  const req = request(app)[method](url);
  if (who) req.set('Authorization', `Bearer ${tokens[who]}`);
  return body ? req.send(body) : req;
};
const get = (url, who) => call('get', url, who);
const id = (name) => String(students[name]._id);
const ids = (...names) => names.map(id).sort();
const studentIdsOf = (entries) => entries.map((entry) => entry.studentId).sort();
const submit = (who, body) => call('post', `/api/assignments/${assignment._id}/submissions`, who, body);

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const users = {};
  const roles = { admin: 'admin', teacher: 'teacher', alice: 'student', loner: 'student', parent: 'parent' };
  for (const [name, role] of Object.entries(roles)) {
    users[name] = await User.create({ name, role, email: `${name}@test.dev`, password: 'Password1!' });
    tokens[name] = jwt.sign({ id: users[name]._id }, process.env.JWT_SECRET);
  }

  students.alice = await StudentProfile.create({ name: 'Alice', userId: users.alice._id, guardians: [{ email: 'parent@test.dev' }] });
  students.bob = await StudentProfile.create({ name: 'Bob', guardians: [{ email: 'Parent@Test.dev' }] });
  students.carol = await StudentProfile.create({ name: 'Carol' });

  const all = Object.values(students);
  assignment = await Assignment.create({
    title: 'Essay',
    classId,
    submissions: all.map((student) => ({ studentId: student._id, grade: 'A', feedback: `for ${student.name}` }))
  });
  await Attendance.create({ classId, date: new Date('2025-08-01'), records: all.map((s) => ({ studentId: s._id, status: 'present' })) });
  await Attendance.create({ classId, date: new Date('2025-08-02'), records: [{ studentId: students.carol._id, status: 'absent' }] });
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('student profiles', () => {
  it('lets a student read only their own', async () => {
    assert.equal((await get(`/api/students/${id('alice')}`, 'alice')).status, 200);
    assert.equal((await get(`/api/students/${id('bob')}`, 'alice')).status, 403);
    assert.equal((await get(`/api/students/${id('alice')}`, 'loner')).status, 403);
  });

  it('lets a parent read both children only', async () => {
    assert.equal((await get(`/api/students/${id('alice')}`, 'parent')).status, 200);
    assert.equal((await get(`/api/students/${id('bob')}`, 'parent')).status, 200);
    assert.equal((await get(`/api/students/${id('carol')}`, 'parent')).status, 403);
  });

  it('is unchanged for staff', async () => {
    for (const who of ['admin', 'teacher']) {
      assert.equal((await get(`/api/students/${id('carol')}`, who)).status, 200);
    }
  });
});

describe('assignment reads', () => {
  const expectSubmissions = async (who, names) => {
    const list = await get('/api/assignments', who);
    const one = await get(`/api/assignments/${assignment._id}`, who);
    for (const body of [list.body[0], one.body]) {
      assert.equal(body.title, 'Essay');
      assert.deepEqual(studentIdsOf(body.submissions), ids(...names));
    }
  };

  it('shows a student only their own submission', () => expectSubmissions('alice', ['alice']));
  it("shows a parent only their children's submissions", () => expectSubmissions('parent', ['alice', 'bob']));
  it('shows no submissions to an unlinked student', () => expectSubmissions('loner', []));
  it('shows everything to staff', async () => {
    await expectSubmissions('admin', ['alice', 'bob', 'carol']);
    await expectSubmissions('teacher', ['alice', 'bob', 'carol']);
  });
});

describe('attendance', () => {
  const records = async (who) => {
    const res = await get('/api/attendance', who);
    assert.equal(res.status, 200);
    return res.body.map((doc) => studentIdsOf(doc.records));
  };

  it('returns a student only their own entry', async () => assert.deepEqual(await records('alice'), [ids('alice')]));
  it('returns a parent both children and no one else', async () => assert.deepEqual(await records('parent'), [ids('alice', 'bob')]));
  it('returns nothing to an unlinked student', async () => assert.deepEqual(await records('loner'), []));
  it('returns every entry to staff', async () => {
    for (const who of ['admin', 'teacher']) {
      assert.deepEqual(await records(who), [ids('carol'), ids('alice', 'bob', 'carol')]);
    }
  });
});

describe('submitting', () => {
  it('forbids a student from submitting as someone else or grading', async () => {
    const before = (await Assignment.findById(assignment._id)).submissions.length;
    const attempts = [
      { studentId: id('bob') },
      { studentId: { $ne: null } },
      { studentId: [id('alice')] },
      { grade: 'A+' },
      { feedback: 'great' }
    ];
    for (const body of attempts) assert.equal((await submit('alice', body)).status, 403, JSON.stringify(body));
    assert.equal((await submit('loner', { attachmentUrl: 'x' })).status, 403);
    assert.equal((await submit('parent', { studentId: id('alice') })).status, 403);
    assert.equal((await Assignment.findById(assignment._id)).submissions.length, before);
  });

  it("uses the student's own profile and hides classmates in the response", async () => {
    const res = await submit('alice', { attachmentUrl: 'https://example.com/essay' });
    assert.equal(res.status, 201);
    assert.deepEqual(studentIdsOf(res.body.submissions), [id('alice'), id('alice')]);
  });

  it('still lets staff submit and grade, with a valid studentId', async () => {
    for (const body of [{}, { studentId: 'nope' }, { studentId: String(new mongoose.Types.ObjectId()) }]) {
      assert.equal((await submit('teacher', body)).status, 400, JSON.stringify(body));
    }
    const res = await submit('teacher', { studentId: id('carol'), grade: 'B', feedback: 'ok' });
    assert.equal(res.status, 201);
    assert.equal(res.body.submissions.at(-1).grade, 'B');
    assert.equal(res.body.submissions.length, 5);
  });
});

describe('bad requests do not stop the server', () => {
  const expectStatus = async (status, method, url, who, body) => {
    const res = await call(method, url, who, body);
    assert.equal(res.status, status, `${method} ${url} ${JSON.stringify(body)}`);
    assert.equal((await get('/api/health')).status, 200);
    return res;
  };

  it('returns 400 for malformed IDs', async () => {
    await expectStatus(400, 'get', '/api/students/abc', 'teacher');
    await expectStatus(400, 'get', '/api/students/abc', 'alice');
    await expectStatus(400, 'put', '/api/students/abc', 'teacher', { name: 'x' });
    await expectStatus(400, 'delete', '/api/students/abc', 'admin');
    await expectStatus(400, 'get', '/api/assignments/abc', 'alice');
    await expectStatus(400, 'post', '/api/assignments/abc/submissions', 'alice', {});
    await expectStatus(400, 'delete', '/api/timetables/abc', 'admin');
    await expectStatus(400, 'get', '/api/users/abc', 'admin');
  });

  it('returns 400 for invalid data', async () => {
    await expectStatus(400, 'post', '/api/exams', 'teacher', {});
    await expectStatus(400, 'post', '/api/timetables', 'admin', {});
    await expectStatus(400, 'get', '/api/attendance?date=garbage', 'teacher');
  });

  it('returns 400 for a login with non-string fields', async () => {
    const bodies = [
      { email: { $ne: null }, password: 'x' },
      { email: ['admin@test.dev'], password: 'x' },
      { email: 'admin@test.dev', password: 12345 },
      { email: 'admin@test.dev', password: { a: 1 } },
      { email: 'admin@test.dev', password: ['Password1!'] },
      {}
    ];
    for (const body of bodies) await expectStatus(400, 'post', '/api/auth/login', null, body);
    await expectStatus(200, 'post', '/api/auth/login', null, { email: 'admin@test.dev', password: 'Password1!' });
  });

  it('returns a generic 500 for unexpected errors', async () => {
    mock.method(Announcement, 'find', () => {
      throw new Error('secret internal detail');
    });
    const res = await expectStatus(500, 'get', '/api/announcements', 'teacher');
    assert.deepEqual(res.body, { message: 'Server error' });
    mock.restoreAll();
  });
});
