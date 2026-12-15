import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-network-in-test.js';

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
