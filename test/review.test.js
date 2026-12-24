/* global document, window */
import { createServer } from 'node:http';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, cp, symlink, rm } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { validate } from '../server/ai.js';

const record = { evidenceId: 'ev-1', incidentId: 'INC-001', excerpt: 'Original' };
const answer = {
  summary: 'Review metrics',
  suggestions: ['cause','step','action'].map(kind => ({
    kind, title: 'Check', reasoning: 'Compare', confidence: 'low', confidenceBasis: 'Logs',
    verification: 'Inspect', evidence: [{ evidenceId: 'ev-1', excerpt: 'Invented', relevance: 'Match' }]
  }))
};
test('only canonical evidence survives validation', () => {
  assert.equal(validate(answer, [record]).suggestions[0].evidence[0].excerpt, 'Original');
  assert.throws(() => validate(answer, []));
  assert.throws(() => validate({...answer, summary:'See INC-999'}, [record]));
});

async function start(t, mode, port, options = {}) {
  const cwd = await mkdtemp(path.resolve('test-results-'));
  t.after(() => rm(cwd, {recursive:true, force:true}));
  await cp('server', cwd + '/server', {recursive:true, filter: name => path.basename(name) !== 'data'});
  await symlink(path.resolve('dist'), cwd + '/dist', 'dir');
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd, env: { PORT: String(port), OPSMIND_MODE: mode, ...options }, stdio: ['ignore', 'pipe', 'inherit']
  });
  t.after(() => child.kill());
  await once(child.stdout, 'data', {signal: AbortSignal.timeout(5000)});
  return 'http://127.0.0.1:' + port;
}

test('unseeded sandbox, validation, origin checks and concurrent writes', async t => {
  const base = await start(t, 'sandbox', 18876);
  const url = base + '/api/incidents';
  const post = (body, suffix = '') => fetch(url + suffix, {method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.deepEqual(await (await fetch(url)).json(), []);
  assert.equal((await fetch(url, {headers:{Origin:'https://example.org'}})).status, 403);
  assert.equal((await post({id:123})).status, 400);
  const sample = {id:'INC-100', service:'api', description:'Slow', severity:'P2'};
  assert.equal((await post({...sample, id:'a/b'})).status, 400);
  const responses = await Promise.all([post(sample), post(sample)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [201,409]);
  const run = await (await post({}, '/INC-100/investigate')).json();
  assert.equal(run.investigation.recall.records.length, 0);
  assert.equal(run.incident.status,'open');
  const outcome = {rootCause:'Load',resolution:'Scale',lesson:'Monitor',outcome:'Fixed'};
  assert.equal((await post(outcome,'/INC-100/resolve')).status, 200);
  assert.equal((await post(outcome,'/INC-100/resolve')).status, 409);
  assert.equal((await (await fetch(base+'/api/memory/search?q=api%20slow')).json()).memories.length,1);
});

for (const width of [390,1440]) test('demo workflow at ' + width, async t => {
  const base = await start(t, 'demo', 18877);
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width,height:850}, reducedMotion:'reduce', bypassCSP:true});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const click = name => page.getByRole('button',{name,exact:true}).click();
  const inspect = async label => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width,label);
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    const issues = await page.evaluate(async () => (await window.axe.run()).violations.map(v =>
      [v.id,v.nodes[0].target,v.nodes[0].failureSummary]));
    assert.deepEqual(issues, [], label + JSON.stringify(issues));
    if (process.env.CAPTURES) await page.screenshot({path:process.env.CAPTURES+'/'+label+width+'.png',fullPage:true});
  };
  await page.goto(base);
  await page.locator('tbody tr').first().waitFor();
  await inspect('dashboard');
  await click('View all');
  assert.equal(await page.locator('tbody tr').count(),15);
  await click('New incident');
  await page.keyboard.press('Escape');
  await click('Dashboard');
  await click('Run the learning demo');
  await inspect('dialog');
  await click('Create incident');
  await click('Investigate incident');
  await page.getByText('Incident investigation',{exact:true}).waitFor();
  await page.reload();
  await page.locator('summary').first().click();
  await inspect('investigation');
  await page.locator('details button').first().click();
  await page.getByText('Resolution record').waitFor();
  await page.goBack();
  for (const name of ['Actual root cause','Successful resolution','Outcome','Lesson learned'])
    await page.getByLabel(name).fill('Sample ' + name);
  await click('Resolve & learn');
  await page.getByText('Resolution record').waitFor();
  await click('Memory');
  await inspect('memory');
  await page.locator('.memory-timeline button').first().click();
  assert.ok(page.url().endsWith('/incidents/INC-042'));
  await click('Learnings');
  await page.getByText('Sample Lesson learned').waitFor();
  await inspect('learnings');
  assert.deepEqual(errors,[]);
});

test('SDK fixture links only declared resolved history and matching reflection facts', async t => {
  const fixture = createServer((req, res) => {
    res.setHeader('Content-Type','application/json');
    const result = req.url.endsWith('/recall') ? { results:[
      {id:'missing',text:'INC-001 mentioned in passing'},
      {id:'self',text:'Current',metadata:{incidentId:'INC-002'}},
      {id:'real',text:'Observed saturation',metadata:{incidentId:'INC-001'}}
    ]} : req.url.endsWith('/reflect') ? {text:'Review saturation',based_on:[{id:'real'}]} :
      {success:false,items_count:0};
    res.end(JSON.stringify(result));
  });
  fixture.listen(0,'127.0.0.1');
  await once(fixture,'listening');
  t.after(() => fixture.close());
  const base = await start(t,'sandbox',18878,{
    HINDSIGHT_BASE_URL:'http://127.0.0.1:' + fixture.address().port,
    HINDSIGHT_BANK_ID:'fixture', HINDSIGHT_API_KEY:'fixture'
  });
  const post = async (path, body) => (await fetch(base + '/api/incidents' + path, {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })).json();
  for (const id of ['INC-001','INC-002']) await post('',{id,service:'api',severity:'P1',description:'Timeout'});
  const saved = await post('/INC-001/resolve',{rootCause:'Load',resolution:'Scale',lesson:'Monitor',outcome:'Fixed'});
  assert.equal(saved.retained.retained,false);
  const {investigation} = await post('/INC-002/investigate',{});
  assert.deepEqual(investigation.recall.records.map(r=>r.factId),['real']);
  assert.deepEqual(investigation.reflection.evidenceIds,['ev-1']);
});
