import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-shared-state.js';

/** The one test that uses `favorite` assigns it before it reads it, so no other test sees its value. */
const ASSIGNED_FIRST = {
    name: 'https://github.com/SoftwareEngineeringDaily/software-engineering-daily-api/blob/0bcc2a711b5e0130854e7885acfae2706ad86d55/server/tests/favorite.test.js#L132',
    code: `describe('# GET /api/favorites/:favoriteId', () => {
    let favorite;
    it('should get favorite details', (done) => {
      request(app)
        .post(\`/api/posts/\${postId}/favorite\`)
        .set('Authorization', \`Bearer \${userToken}\`)
        .then((res) => {
          favorite = res.body;
          return request(app)
            .get(\`/api/favorites/\${favorite._id}\`)
            .expect(httpStatus.OK);
        })
        .then(() => done());
    });
});`,
};

const valid = [
    ASSIGNED_FIRST,
    'let page; it("a", () => { page = mount(); expect(page.title).toBe("A"); }); it("b", () => { page = mount(); expect(page.ok).toBe(true); });',
    'let cart; beforeEach(() => { cart = []; }); it("x", () => { cart = [1]; expect(cart).toEqual([1]); });',
    'let cart; it("x", () => { let cart = 1; cart = 2; expect(cart).toBe(2); });',
    'let n = 0; function bump() { n++; }',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'let count = 0; it("a", () => { count++; expect(count).toBe(1); });', errors: [{ messageId: 'shared', data: { name: 'count' } }] },
    { code: 'let n = 0; it("a", () => { n = n + 1; expect(n).toBe(1); });', errors: 1 },
    { code: 'let id; it("a", () => { id = make(); }); it("b", () => { expect(id).toBe(1); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-shared-state', { valid, invalid });
