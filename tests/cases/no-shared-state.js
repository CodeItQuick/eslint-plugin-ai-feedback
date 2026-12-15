/**
 * Shared lets from public specs (MIT or Apache-2.0), each with a fix. No local project had one.
 * A value that one test makes and later tests read now comes from a beforeEach. A value that one test uses is declared in it.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
export const cases = [
    {
        source: 'https://github.com/BloomTech-Labs/djhelper-be/blob/dfd67ad9c323dd2c09ea066943fd8439b8786ac7/data/routers/authRouter.spec.js#L10',
        errors: ['shared'],
        before: `let eventId = null;

describe('event auth router testing', () => {
  it('should add new event', async () => {
    const res = await request(server)
      .post('/api/auth/event/')
      .set('Authorization', token)
      .send(newEvent);
    const eventObject = JSON.parse(res.text);
    eventId = eventObject.id;
    expect(res.status).toBe(200);
  });
});`,
        after: `let eventId = null;

describe('event auth router testing', () => {
  beforeEach(async () => {
    const res = await request(server)
      .post('/api/auth/event/')
      .set('Authorization', token)
      .send(newEvent);
    eventId = JSON.parse(res.text).id;
  });
});`,
    },
    {
        source: 'https://github.com/trailsjs/trailpack-express/blob/4d1cedb72cc44fb860276ea1b07a2762ac29c400/test/integration/footprint.test.js#L7',
        errors: ['shared'],
        before: `describe('FootprintController', () => {
  let request, userId
  before(() => {
    request = supertest('http://localhost:3000/api/v1')
  })
  it('should insert a record', done => {
    request
      .post('/user')
      .send({ name: 'createtest1' })
      .end((err, res) => {
        userId = res.body.id
        done(err)
      })
  })
})`,
        after: `describe('FootprintController', () => {
  let request, userId
  before(() => {
    request = supertest('http://localhost:3000/api/v1')
  })
  beforeEach(async () => {
    const res = await request.post('/user').send({ name: 'createtest1' })
    userId = res.body.id
  })
})`,
    },
    {
        source: 'https://github.com/jpilet/anemomind/blob/9fa2c16e6110ac7dac89703cb83733b0bcc0eae0/www2/server/api/perfstats/perfstats.spec.js#L16',
        errors: ['shared'],
        before: `describe('ESA Polar', () => {
  let token;

  it('should give the test user an auth token', function(done) {
    request(app)
      .post('/auth/local')
      .expect(200)
      .end(function (err, res) {
           token = res.body.token;
           if (err) return done(err);
           return done();
       });
  });
});`,
        after: `describe('ESA Polar', () => {
  let token;

  beforeEach(async () => {
    const res = await request(app).post('/auth/local').expect(200);
    token = res.body.token;
  });
});`,
    },
    {
        source: 'https://github.com/meseven/node-backend-with-unit-tests/blob/12be9a19aa0d5c5858e6862195fe3484871424d1/test/routes/users.test.js#L10',
        errors: ['shared'],
        before: `let userId = '';

describe('/users endpoint testleri', () => {
  it("[POST] /users/:id endpoint'i bir kullanıcı ekler.", (done) => {
    chai
      .request(server)
      .post(\`/users\`)
      .send(user)
      .end((err, res) => {
        userId = res.body.id;
        res.should.have.status(200);
        done();
      });
  });
});`,
        after: `let userId = '';

describe('/users endpoint testleri', () => {
  beforeEach(async () => {
    const res = await chai.request(server).post(\`/users\`).send(user);
    userId = res.body.id;
  });
});`,
    },
    {
        source: 'https://github.com/iGeeky/wolf/blob/87e562b3d13217153dddb3c70ecda75217438dd2/server/test/20.user.test.js#L64',
        errors: ['shared'],
        before: `describe('user', function() {
  let rootUserInfo = null;

  it('root info', async function() {
    const res = await mocha.get({url, headers, args, schema})
    rootUserInfo = res.body.data.userInfo
  });

  it('failed to disable root user', async function() {
    if (!rootUserInfo) {
      this.skip()
    }
    const schema = util.failSchema('ERR_ACCESS_DENIED', 'ERR_CANNOT_DISABLED_SUPER_USER')
    const body = Object.assign({}, rootUserInfo)
    body.status = -1
    const url = '/wolf/user';
    await mocha.put({url, headers, body, status: 403, schema})
  });
});`,
        after: `describe('user', function() {
  let rootUserInfo = null;

  beforeEach(async function() {
    const res = await mocha.get({url, headers, args, schema})
    rootUserInfo = res.body.data.userInfo
  });

  it('failed to disable root user', async function() {
    const schema = util.failSchema('ERR_ACCESS_DENIED', 'ERR_CANNOT_DISABLED_SUPER_USER')
    const body = Object.assign({}, rootUserInfo)
    body.status = -1
    const url = '/wolf/user';
    // mocha.put checks the status and the schema. The assert makes that check visible to the reader.
    const res = await mocha.put({url, headers, body, status: 403, schema})
    assert.equal(res.status, 403)
  });
});`,
    },
    {
        source: 'https://github.com/o4oren/Ad-Hoc-Email-Server/blob/ea34ee53b6758f04f66e0947e7ba54ab86028229/server/app/serverapp.spec.js#L109',
        errors: ['shared'],
        before: `describe('Token access', () => {
  let token = 'jasfwirjgiwrg';
  test('Get a valid token is valid', done => {
    request(server)
      .post('/api/auth/token')
      .end((err, res) => {
        token = res.body.token;
        done();
      })
  });
  test('Verify token is valid and is created with predefined max allowed', () => {
    let decoded = jwt.verify(token, properties.jwtSecret);
    expect(decoded.maxAllowedApiCalls).toBe(10);
  });
});`,
        after: `describe('Token access', () => {
  let token = 'jasfwirjgiwrg';
  beforeEach(async () => {
    const res = await request(server).post('/api/auth/token');
    token = res.body.token;
  });

  test('Verify token is valid and is created with predefined max allowed', () => {
    let decoded = jwt.verify(token, properties.jwtSecret);
    expect(decoded.maxAllowedApiCalls).toBe(10);
  });
});`,
    },
    {
        source: 'https://github.com/cartesiancs/vessel/blob/4f12bc22f8968c3d09ce10bddd302e5ca599219b/tests/api.test.js#L80',
        errors: ['shared'],
        before: `describe("Permissions API", () => {
    let permissionId;
    it("POST /api/permissions creates permission", async () => {
      const res = await auth(
        request(API_BASE_URL).post("/api/permissions")
      ).send({
        name: uniq("perm.test"),
      });
      permissionId = res.body.id;
    });
    it("GET /api/permissions lists permissions", async () => {
      const res = await auth(request(API_BASE_URL).get("/api/permissions"));
      expect(res.body.some((p) => p.id === permissionId)).toBe(true);
    });
});`,
        after: `describe("Permissions API", () => {
    let permissionId;

    beforeEach(async () => {
      const res = await auth(
        request(API_BASE_URL).post("/api/permissions")
      ).send({
        name: uniq("perm.test"),
      });
      permissionId = res.body.id;
    });

    it("GET /api/permissions lists permissions", async () => {
      const res = await auth(request(API_BASE_URL).get("/api/permissions"));
      const ids = res.body.map((p) => p.id);
      expect(ids).toContain(permissionId);
    });
});`,
    },
    {
        source: 'https://github.com/bw-072619-wunderlist/wunderlist-BE/blob/2bd8ff4f130738e26e4b7329871a44c68482206f/src/resources/todos/TodosRoute.spec.js#L16',
        errors: ['shared'],
        before: `beforeAll(async () => {
  await db.raw('truncate users cascade');
});

let token = '';

describe('todos', () => {
  it('', () => {
    return request(server)
      .post('/api/v2/auths/login')
      .then(res => {
        token = res.body.token;
      });
  });
});`,
        after: `beforeAll(async () => {
  await db.raw('truncate users cascade');
});

let token = '';

describe('todos', () => {
  beforeEach(async () => {
    const res = await request(server).post('/api/v2/auths/login');
    token = res.body.token;
  });
});`,
    },
    {
        source: 'https://github.com/dipexplorer/LegalHuB/blob/d99847e3a2946cea72c708caa456e0d5d0fbd902/__tests__/user.test.js#L7',
        errors: ['shared'],
        before: `describe("📄 User API Testing", () => {
    let agent;
    let userId;
    beforeAll(async () => {
        agent = request.agent(app); // to maintain session for login/logout
    });
    it("✅ should create an new user", async () => {
        const res = await agent
            .post("/api/users/register")
            .set("Accept", "application/json")
            .send(testUser);
        userId = res.body.data._id;
        expect(res.statusCode).toBe(201);
    });
});`,
        after: `describe("📄 User API Testing", () => {
    let agent;
    let userId;
    beforeAll(async () => {
        agent = request.agent(app); // to maintain session for login/logout
    });
    beforeEach(async () => {
        const res = await agent
            .post("/api/users/register")
            .set("Accept", "application/json")
            .send(testUser);
        userId = res.body.data._id;
    });
});`,
    },
    {
        // MIT. Abridged: the real file reads token in eight more tests.
        source: 'https://github.com/davellanedam/node-express-mongodb-jwt-rest-api-skeleton/blob/50b15eb84fb6d94a6a6f6940b43e9e614770fa53/test/cities.js#L16',
        errors: ['shared'],
        before: `let token = ''

describe('*********** CITIES ***********', () => {
  describe('/POST login', () => {
    it('it should GET token', (done) => {
      chai
        .request(server)
        .post('/login')
        .send(loginDetails)
        .end((err, res) => {
          res.should.have.status(200)
          res.body.should.have.property('token')
          token = res.body.token
          done()
        })
    })
  })

  describe('/GET cities', () => {
    it('it should GET all the cities', (done) => {
      chai
        .request(server)
        .get('/cities')
        .set('Authorization', \`Bearer \${token}\`)
        .end((err, res) => {
          res.should.have.status(200)
          done()
        })
    })
  })
})`,
        after: `let token = ''

describe('*********** CITIES ***********', () => {
  beforeEach(async () => {
    const res = await chai.request(server).post('/login').send(loginDetails)
    token = res.body.token
  })

  describe('/POST login', () => {
    it('it should GET token', (done) => {
      chai
        .request(server)
        .post('/login')
        .send(loginDetails)
        .end((err, res) => {
          res.should.have.status(200)
          res.body.should.have.property('token')
          done()
        })
    })
  })

  describe('/GET cities', () => {
    it('it should GET all the cities', (done) => {
      chai
        .request(server)
        .get('/cities')
        .set('Authorization', \`Bearer \${token}\`)
        .end((err, res) => {
          res.should.have.status(200)
          done()
        })
    })
  })
})`,
    },
];
