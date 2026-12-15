import { runRule, afterCase, beforeCase } from './support/rule-tester.js';

/**
 * Real network calls inside tests, from public MIT test files, each with a fix that removes the network.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'https://github.com/jupyter-book/mystmd/blob/171a7ff3aad0f7ae78b635f64b779edf15639c88/packages/myst-frontmatter/src/licenses/licenses.spec.ts#L28',
        errors: ['network'],
        before: `import fetch from 'node-fetch';
        describe('licenses are upto date with SPDX', () => {
            it('compare with https://spdx.org/licenses/licenses.json', async () => {
                const data = await (await fetch('https://spdx.org/licenses/licenses.json')).json();
                const onlineLicenses = Object.fromEntries(
                    data.licenses.filter((l) => !l.isDeprecatedLicenseId).map((l) => [l.licenseId, { name: l.name }]),
                );
                expect(licenses).toEqual(onlineLicenses);
            });
        });`,
        after: `import spdxLicenses from './fixtures/spdx-licenses.json';
        describe('licenses are upto date with SPDX', () => {
            it('compare with https://spdx.org/licenses/licenses.json', async () => {
                const data = spdxLicenses;
                const onlineLicenses = Object.fromEntries(
                    data.licenses.filter((l) => !l.isDeprecatedLicenseId).map((l) => [l.licenseId, { name: l.name }]),
                );
                expect(licenses).toEqual(onlineLicenses);
            });
        });`,
    },
    {
        source: 'https://github.com/huggingface/huggingface.js/blob/2db8210c8fb04ceb802720e1364f2d89d9ddb8db/packages/hub/src/utils/XetBlob.spec.ts#L193',
        errors: ['network'],
        before: `it("should load text correctly when offset_into_range starts in a chunk further than the first", async () => {
            const text = await blob.slice(600_000, 700_000).text();
            const bridgeDownload = await fetch("https://huggingface.co/celinah/xet-experiments/resolve/main/large_text.txt", {
                headers: {
                    Range: "bytes=600000-699999",
                },
            }).then((res) => res.text());

            expect(text.length).toBe(bridgeDownload.length);
        });`,
        after: `import { readFile } from 'node:fs/promises';
        it("should load text correctly when offset_into_range starts in a chunk further than the first", async () => {
            const text = await blob.slice(600_000, 700_000).text();
            const bridgeDownload = await readFile(new URL('./fixtures/large_text-600000-699999.txt', import.meta.url), 'utf8');

            expect(text.length).toBe(bridgeDownload.length);
        });`,
    },
    {
        source: 'https://github.com/usebruno/bruno/blob/9c3f52428c13840a996833c8c8a6b633a3d79b2c/packages/bruno-electron/tests/network/execute-request-error-handler.spec.js#L88',
        errors: ['network'],
        before: `const axios = require('axios');
        it('should pass the correct hard error object to the handler for DNS failure', async () => {
            const mockHandler = jest.fn();
            const request = { onFailHandler: mockHandler };

            let error;
            try {
                await axios.get('https://this-domain-definitely-does-not-exist-12345.com/api/test', {
                    timeout: 5000
                });
            } catch (err) {
                error = err;
            }

            await executeRequestOnFailHandler(request, error);

            expect(mockHandler).toHaveBeenCalledWith(error);
        });`,
        after: `const { AxiosError } = require('axios');
        it('should pass the correct hard error object to the handler for DNS failure', async () => {
            const mockHandler = jest.fn();
            const request = { onFailHandler: mockHandler };

            const error = new AxiosError('getaddrinfo ENOTFOUND this-domain-definitely-does-not-exist-12345.com', 'ENOTFOUND');

            await executeRequestOnFailHandler(request, error);

            expect(mockHandler).toHaveBeenCalledWith(error);
        });`,
    },
    {
        source: 'https://github.com/usebruno/bruno/blob/9c3f52428c13840a996833c8c8a6b633a3d79b2c/packages/bruno-electron/tests/network/execute-request-error-handler.spec.js#L110',
        errors: ['network'],
        before: `const axios = require('axios');
        it('should pass the correct hard error object to the handler for connection timeout', async () => {
            let error;
            try {
                await axios.get('http://192.168.255.255:9999/api/test', {
                    timeout: 100
                });
            } catch (err) {
                error = err;
            }

            await executeRequestOnFailHandler(request, error);

            const passedError = mockHandler.mock.calls[0][0];
            expect(passedError.code).toBe('ECONNABORTED');
        });`,
        after: `const { AxiosError } = require('axios');
        it('should pass the correct hard error object to the handler for connection timeout', async () => {
            const error = new AxiosError('timeout of 100ms exceeded', 'ECONNABORTED');

            await executeRequestOnFailHandler(request, error);

            const passedError = mockHandler.mock.calls[0][0];
            expect(passedError.code).toBe('ECONNABORTED');
        });`,
    },
    {
        source: 'https://github.com/dereekb/dbx-components/blob/4f5c049f0eea98c2151130413ae44950e0da071a/packages/util/fetch/src/lib/fetch.file.spec.ts#L5',
        errors: ['network'],
        before: `it('should parse an image file response', async () => {
            const fetchFileResult = await fetch('https://github.com/dereekb/dbx-components/blob/develop/apps/demo/src/assets/brand/icon.png?raw=true');

            const result = parseFetchFileResponse(fetchFileResult);

            expect(result.response).toBe(fetchFileResult);
            expect(result.mimeType).toBe('image/png');
        });`,
        after: `it('should parse an image file response', async () => {
            const fetchFileResult = new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { headers: { 'content-type': 'image/png' } });

            const result = parseFetchFileResponse(fetchFileResult);

            expect(result.response).toBe(fetchFileResult);
            expect(result.mimeType).toBe('image/png');
        });`,
    },
    {
        source: 'https://github.com/orangecheck/oc-packages/blob/e4dd0c5356857b497218a72f910dbf27cc4ef7d5/mcp/src/__tests__/live.test.ts#L51',
        errors: ['network'],
        before: `it("oc-docs main's list holds what this guide copies", { timeout: 30_000 }, async () => {
            const res = await fetch('https://raw.githubusercontent.com/orangecheck/oc-docs/main/src/__tests__/shipped-readers.json');
            expect(res.status).toBe(200);
            const list = (await res.json());
            expect(list.some((e) => e.readers.includes(GUIDE_READER))).toBe(true);
            expect(unpinned(list)).toEqual([]);
        });`,
        after: `import { http, HttpResponse } from 'msw';
        import { setupServer } from 'msw/node';
        import shippedReaders from './fixtures/shipped-readers.json';
        const server = setupServer(
            http.get('https://raw.githubusercontent.com/orangecheck/oc-docs/main/src/__tests__/shipped-readers.json', () => HttpResponse.json(shippedReaders)),
        );
        beforeAll(() => server.listen());
        afterAll(() => server.close());
        it("oc-docs main's list holds what this guide copies", { timeout: 30_000 }, async () => {
            const res = await fetch('https://raw.githubusercontent.com/orangecheck/oc-docs/main/src/__tests__/shipped-readers.json');
            expect(res.status).toBe(200);
            const list = (await res.json());
            expect(list.some((e) => e.readers.includes(GUIDE_READER))).toBe(true);
            expect(unpinned(list)).toEqual([]);
        });`,
    },
    {
        source: 'https://github.com/amboraes1/workshop-api-testing-js/blob/60eff00c2defbf18f02a82e8fcef2debd695f5c6/test/MyFirstApiConsume.test.js#L8',
        errors: ['network'],
        before: `const axios = require('axios');
        const { expect } = require('chai');
        it('Consume GET Service', async () => {
            const response = await axios.get('https://httpbin.org/ip');

            expect(response.status).to.eq(200);
            expect(response.data).to.have.property('origin');
        });`,
        after: `const axios = require('axios');
        const nock = require('nock');
        const { expect } = require('chai');
        it('Consume GET Service', async () => {
            nock('https://httpbin.org').get('/ip').reply(200, { origin: '203.0.113.7' });
            const response = await axios.get('https://httpbin.org/ip');

            expect(response.status).to.eq(200);
            expect(response.data).to.have.property('origin');
        });`,
    },
    {
        source: 'https://github.com/evervault/evervault-node/blob/3a420fd8e7fd1513942abf890b6acccc881a0c7e/e2e/outboundRelay.test.js#L55',
        errors: ['network'],
        before: `const axios = require('axios');
        it('Proxies the listed domains correctly, ignoring others', async () => {
            await evervaultClient.enableOutboundRelay({
                decryptionDomains: ['httpbin.org'],
            });

            const [httpbinRes, syntheticRes] = await Promise.allSettled([
                axios.post('https://httpbin.org/post', payload),
                axios.get(syntheticEndpointUrl),
            ]);

            expect(
                (httpbinRes.value ?? httpbinRes.reason).request[proxiedMarker]
            ).to.equal(true);
        });`,
        after: `const axios = require('axios');
        const nock = require('nock');
        it('Proxies the listed domains correctly, ignoring others', async () => {
            nock('https://httpbin.org').post('/post').reply(200, {});
            await evervaultClient.enableOutboundRelay({
                decryptionDomains: ['httpbin.org'],
            });

            const [httpbinRes, syntheticRes] = await Promise.allSettled([
                axios.post('https://httpbin.org/post', payload),
                axios.get(syntheticEndpointUrl),
            ]);

            expect(
                (httpbinRes.value ?? httpbinRes.reason).request[proxiedMarker]
            ).to.equal(true);
        });`,
    },
    {
        source: 'https://github.com/MarshallOfSound/Google-Play-Music-Desktop-Player-UNOFFICIAL-/blob/b5c6bd893b76fce4a20494b46934f15977d3b777/test/electron/updateServer_spec.js#L9',
        errors: ['network', 'network'],
        before: `import fetch from 'node-fetch';
        import https from 'https';
        describe('Update Server', () => {
            it('should be online', (done) => {
                https.get('https://update.gpmdp.xyz', () => done())
                    .on('error', () => done(new Error('Update server was unreachable')));
            });

            it.skip('should return JSON from the api URL', (done) => {
                fetch('https://update.gpmdp.xyz/api/versions')
                    .then((resp) => resp.json())
                    .then((json) => {
                        json.should.be.a('array');
                        done();
                    });
            });
        });`,
        after: `import fetch from 'node-fetch';
        import https from 'https';
        import nock from 'nock';
        describe('Update Server', () => {
            it('should be online', (done) => {
                nock('https://update.gpmdp.xyz').get('/').reply(200);
                https.get('https://update.gpmdp.xyz', () => done())
                    .on('error', () => done(new Error('Update server was unreachable')));
            });

            it.skip('should return JSON from the api URL', (done) => {
                nock('https://update.gpmdp.xyz').get('/api/versions').reply(200, []);
                fetch('https://update.gpmdp.xyz/api/versions')
                    .then((resp) => resp.json())
                    .then((json) => {
                        json.should.be.a('array');
                        done();
                    });
            });
        });`,
    },
    /* eslint-disable unicorn/prefer-https -- the source calls this http URL, verbatim */
    {
        source: 'https://github.com/cesine/ngram-natural-language-generator/blob/13e71a3d409d7b60fc3a01ce674d594b867de975/test/ngrams-spec.js#L153',
        errors: ['network'],
        before: `var http = require('http');
        it('should accept a http stream', function(done) {
            http.get('http://www.jabberwocky.com/carroll/jabber/jabberwocky.html', function(res) {
                var options = {
                    stream: res
                };
                ngrams(options, function(err, result) {
                    expect(options.model.tokenCount).to.equal(348);
                    done();
                });
            });
        });`,
        after: `var http = require('http');
        var nock = require('nock');
        it('should accept a http stream', function(done) {
            nock('http://www.jabberwocky.com')
                .get('/carroll/jabber/jabberwocky.html')
                .replyWithFile(200, __dirname + '/fixtures/jabberwocky.html');
            http.get('http://www.jabberwocky.com/carroll/jabber/jabberwocky.html', function(res) {
                var options = {
                    stream: res
                };
                ngrams(options, function(err, result) {
                    expect(options.model.tokenCount).to.equal(348);
                    done();
                });
            });
        });`,
    },
    /* eslint-enable unicorn/prefer-https */
];

const valid = [
    'vi.stubGlobal("fetch", f); it("x", async () => { await fetch("https://a.test"); });',
    'it("x", async () => { await fetch("/local"); });',
    'import { test } from "@playwright/test"; test("x", async () => { await fetch("https://a.test"); });',
    'it("x", async () => { const fetch = vi.fn(); await fetch("https://a.test"); });',
    'it("x", async ({ fetch }) => { await fetch("https://a.test"); });',
    'beforeEach(() => { vi.spyOn(window, "fetch"); }); it("x", async () => { await fetch("https://a.test"); });',
    'beforeEach(() => { global.fetch = vi.fn(); }); it("x", async () => { await fetch("https://a.test"); });',
    'import MockAdapter from "axios-mock-adapter"; it("x", async () => { await axios.get("https://a.test"); });',
    'beforeAll(() => { server = spawn("tsx", ["index.ts"]); }); it("x", async () => { await fetch(`http://localhost:${port}/v1/user`); });',
    'beforeAll(() => { app.listen(8080); }); it("x", async () => { await fetch("http://127.0.0.1:8080/health"); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'it("x", async () => { await fetch("https://api.example.com"); });', errors: 1 },
    { code: 'it("x", async () => { await axios.get(`https://api.example.com/${id}`); });', errors: 1 },
    { code: 'import axios from "axios"; it("x", async () => { await axios("https://api.example.com"); });', errors: 1 },
    { code: 'const axios = require("axios"); it("x", async () => { await axios("https://api.example.com"); });', errors: 1 },
    { code: 'beforeAll(() => { app.listen(8080); }); it("x", async () => { await fetch("https://localhost.example.com"); });', errors: 1 },
    { code: 'it("x", async () => { await fetch("http://localhost:3000/api"); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-network-in-test', { valid, invalid });
