'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('topkey/sports/vnext/src/app.js', 'utf8');
const events = [];
let promptAnswer = 'X';
const T = {
  VERSION: 'test-v11',
  SCHEMA_VERSION: 2,
  U: {toast(message) { events.push('toast:' + message); }},
  SPORT: {key: 'football', mode: 'score', title: 'TOPKEY FOOTBALL', rules: {}},
  Data: {
    async queueSet(path, value, metadata) {
      events.push('write');
      T.lastWrite = {path, value, metadata};
    },
    async audit() { events.push('audit'); }
  },
  Auth: {}
};
const window = {Topkey: T, addEventListener() {}};
const document = {readyState: 'loading'};
vm.runInNewContext(source, {
  window, document, Blob, Date, URLSearchParams, console, setTimeout, clearTimeout,
  prompt: () => promptAnswer
});

const app = T.App;
app.state = {matches: {
  match1: {id: 'match1', teamAId: 'team-A', teamBId: 'team-B', status: 'SCHEDULED'}
}};
app.renderMatches = () => events.push('render');

(async () => {
  await app.setMatchStatus('match1', 'WALKOVER');
  assert.equal(events.includes('write'), false, 'invalid winner input must not write a match result');
  assert.equal(events.some(event => event.startsWith('toast:')), true, 'invalid winner input explains the required A/B choice');

  events.length = 0;
  promptAnswer = '';
  await app.setMatchStatus('match1', 'DISQUALIFIED');
  assert.equal(events.includes('write'), false, 'blank winner input must not default to Team A');

  events.length = 0;
  promptAnswer = null;
  await app.setMatchStatus('match1', 'RETIRED');
  assert.equal(events.includes('write'), false, 'cancelled winner selection must not write');

  events.length = 0;
  promptAnswer = 'B';
  await app.setMatchStatus('match1', 'WALKOVER');
  assert.equal(T.lastWrite.value.winnerId, 'team-B');
  assert.equal(T.lastWrite.value.status, 'WALKOVER');
  assert.equal(events.includes('write'), true);

  events.length = 0;
  promptAnswer = 'A';
  await app.setMatchStatus('match1', 'DISQUALIFIED');
  assert.equal(T.lastWrite.value.winnerId, 'team-A');
  assert.equal(T.lastWrite.value.status, 'DISQUALIFIED');

  console.log('PASS: V11 walkover/retired/disqualified winner requires explicit A or B');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
