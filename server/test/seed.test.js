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

// Runs outside the server folder, so server/.env is never loaded.
const runSeed = (args, env) =>
  new Promise((resolve) => {
    const options = { cwd: os.tmpdir(), env: { ...process.env, ...env }, timeout: 30000 };
    execFile(process.execPath, [seed, ...args], options, (error, stdout, stderr) =>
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
