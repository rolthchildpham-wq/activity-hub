'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('topkey/sports/vnext/src/app.js', 'utf8');
const events = [];
const downloads = [];
const T = {
  VERSION: 'test-v11',
  SCHEMA_VERSION: 2,
  U: {
    download(name, blob) { events.push('download'); downloads.push({name, blob}); },
    confirmDanger: async () => true,
    toast(message) { events.push('toast:' + message); }
  },
  SPORT: {key: 'football', title: 'TOPKEY FOOTBALL', rules: {}},
  Data: {
    tid: 'main_2026',
    path: path => 'football/main_2026/' + path,
    async queueMulti(updates, metadata) { events.push('write'); T.lastWrite = {updates, metadata}; },
    async audit() { events.push('audit'); }
  },
  Auth: {}
};
const window = {Topkey: T, addEventListener() {}};
const document = {readyState: 'loading'};
vm.runInNewContext(source, {window, document, Blob, Date, URLSearchParams, console, setTimeout, clearTimeout});

const app = T.App;
assert.equal(typeof app.validateBackupPayload, 'function', 'V11 exposes a pure backup payload validator');

assert.throws(() => app.validateBackupPayload(null), /không hợp lệ/i);
assert.throws(() => app.validateBackupPayload([]), /không hợp lệ/i);
assert.throws(() => app.validateBackupPayload({type: 'OTHER', sport: 'football', data: {teams: {}}}), /định dạng/i);
assert.throws(() => app.validateBackupPayload({type: 'TOPKEY_SPORT_VNEXT_BACKUP', sport: 'badminton', data: {teams: {}}}), /thuộc môn/i);
assert.throws(() => app.validateBackupPayload({type: 'TOPKEY_SPORT_VNEXT_BACKUP', sport: 'football', schemaVersion: 99, data: {teams: {}}}), /phiên bản dữ liệu mới hơn/i);
assert.throws(() => app.validateBackupPayload({sport: 'football', data: []}), /cấu trúc dữ liệu/i);
assert.throws(() => app.validateBackupPayload({sport: 'football', data: {teams: []}}), /nhánh teams/i);
assert.throws(() => app.validateBackupPayload({sport: 'football', data: {unknown: {}}}), /không có nhánh dữ liệu/i);

const legacy = app.validateBackupPayload({sport: 'football', teams: {team1: {name: 'A'}}});
assert.equal(legacy.branches.join(','), 'teams', 'legacy root-level backup remains importable');

(async () => {
  app.state = {teams: {old: {name: 'Existing data'}}, matches: {}, users: {privateUser: {email: 'private@example.com'}}, audit: {privateEvent: {actor: 'private-uid'}}};
  app.localDate = () => '20261223';
  events.length = 0;
  const backup = {
    type: 'TOPKEY_SPORT_VNEXT_BACKUP',
    sport: 'football',
    schemaVersion: 2,
    data: {teams: {new: {name: 'Restored team'}}, matches: {}}
  };
  await app.importBackup({
    name: 'football-backup.json',
    text: async () => JSON.stringify(backup)
  });

  assert.deepEqual(events, ['download', 'write', 'audit'], 'a recovery backup is created before any restore write');
  assert.equal(downloads.length, 1);
  const saved = JSON.parse(await downloads[0].blob.text());
  assert.equal(saved.type, 'TOPKEY_SPORT_VNEXT_BACKUP');
  assert.equal(saved.schemaVersion, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(saved.data, 'users'), false, 'backup must not expose user/auth profiles');
  assert.equal(Object.prototype.hasOwnProperty.call(saved.data, 'audit'), false, 'backup import does not restore protected audit history');
  assert.equal(Object.keys(saved.data).sort().join(','), 'matches,teams');
  assert.deepEqual(Object.keys(T.lastWrite.updates).sort(), [
    'football/main_2026/matches',
    'football/main_2026/teams'
  ]);
  assert.equal(T.lastWrite.metadata.type, 'IMPORT_BACKUP');

  events.length = 0;
  await app.importBackup({
    name: 'invalid-backup.json',
    text: async () => JSON.stringify({sport: 'football', data: {teams: []}})
  });
  assert.equal(events.includes('write'), false, 'invalid backup never writes production data');
  assert.equal(events.includes('download'), false, 'invalid backup does not trigger a misleading recovery export');

  console.log('PASS: V11 backup validation, legacy compatibility, and pre-restore recovery backup');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
