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

  app.state = {
    config: {rules: {winPoints: 3, walkoverWinPoints: 5, lossPoints: 0, drawPoints: 0}},
    teams: {
      'team-A': {id: 'team-A', name: 'Team A'},
      'team-B': {id: 'team-B', name: 'Team B'}
    },
    matches: {
      forfeit: {id: 'forfeit', status: 'WALKOVER', teamAId: 'team-A', teamBId: 'team-B', winnerId: 'team-B'}
    }
  };
  let ranks = app.ranking();
  assert.equal(ranks.find(row => row.id === 'team-B').w, 1);
  assert.equal(ranks.find(row => row.id === 'team-B').points, 5, 'forfeit winner receives walkoverWinPoints');
  assert.equal(ranks.find(row => row.id === 'team-A').l, 1);
  assert.equal(ranks.find(row => row.id === 'team-A').d, 0, 'forfeit must not become a 0-0 draw');

  app.state.matches = {
    unresolved: {id: 'unresolved', status: 'WALKOVER', teamAId: 'team-A', teamBId: 'team-B'}
  };
  ranks = app.ranking();
  assert.equal(ranks.find(row => row.id === 'team-A').d, 0, 'forfeit without a winner is not a draw');
  assert.equal(ranks.find(row => row.id === 'team-B').points, 0);

  app.state.matches = {
    draw: {id: 'draw', status: 'FINISHED', teamAId: 'team-A', teamBId: 'team-B', scoreA: 0, scoreB: 0}
  };
  ranks = app.ranking();
  assert.equal(ranks.find(row => row.id === 'team-A').d, 1);
  assert.equal(ranks.find(row => row.id === 'team-A').points, 0, 'explicit zero draw points must be respected');

  const T2 = {
    SPORT: {key: 'badminton', mode: 'sets', rules: {winPoints: 3, walkoverWinPoints: 6, lossPoints: 0}},
    U: {}, Data: {}, Auth: {}
  };
  const window2 = {Topkey: T2, addEventListener() {}};
  vm.runInNewContext(source, {window: window2, document, Blob, Date, URLSearchParams, console, setTimeout, clearTimeout, prompt: () => null});
  T2.App.state = {
    config: {rules: {winPoints: 3, walkoverWinPoints: 6, lossPoints: 0}},
    teams: {'team-A': {id: 'team-A', name: 'Team A'}, 'team-B': {id: 'team-B', name: 'Team B'}},
    matches: {forfeit: {id: 'forfeit', status: 'DISQUALIFIED', teamAId: 'team-A', teamBId: 'team-B', winnerId: 'team-A', sets: []}}
  };
  const setRanks = T2.App.ranking();
  assert.equal(setRanks.find(row => row.id === 'team-A').points, 6, 'sets sports use walkoverWinPoints too');

  console.log('PASS: V11 winner validation and forfeit/draw standings points for score and sets sports');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
