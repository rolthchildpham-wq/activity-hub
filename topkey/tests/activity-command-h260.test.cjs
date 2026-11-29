'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../activity-command-h260.js');

const today = '2026-11-29';
const source = {
  calendarEvents: [
    {date: '2026-11-29', time: '09:00', sport: 'Cầu lông', icon: '🏸', title: 'Giải TOPKEY', label: 'Trận 1', status: 'LIVE', matchId: 'm1', tid: 'cup_2026'},
    {date: '2026-12-02', time: '10:00', sport: 'Bóng đá', icon: '⚽', title: 'Giao hữu', label: 'Đội A vs Đội B', status: 'SCHEDULED', matchId: 'm2'},
    {date: '2026-11-20', time: '08:00', sport: 'Bóng chuyền', icon: '🏐', title: 'Vòng bảng', label: 'Trận 8', status: 'FINISHED', matchId: 'm8'},
    {date: 'not-a-date', sport: 'Cầu lông', title: 'Không hợp lệ', status: 'LIVE'},
    {date: '2026-11-30', sport: '<img src=x onerror=alert(1)>', title: '<script>alert(1)</script>', label: 'unsafe', status: 'SCHEDULED'}
  ]
};
const rows = model.normalizeRows(source, today);
assert.equal(rows.length, 4, 'Only rows with valid ISO dates should be normalized');
assert.equal(rows.find(row => row.matchId === 'm1').status, 'live');
assert.equal(rows.find(row => row.matchId === 'm2').status, 'upcoming');
assert.equal(rows.find(row => row.matchId === 'm8').status, 'done');
assert.equal(rows.find(row => row.matchId === undefined && row.title.includes('<script>')).status, 'upcoming');
assert.equal(model.filterRows(rows, {sport: 'badminton'}).length, 1, 'Sport filter must normalize Vietnamese sport labels');
assert.equal(model.filterRows(rows, {status: 'live'}).length, 1);
assert.equal(model.filterRows(rows, {query: 'đội a'}).length, 1, 'Search must be Vietnamese case-insensitive');
assert.equal(model.filterRows(rows, {status: 'all', sport: 'all'}).length, 4);
assert.ok(!/localStorage|STORAGE_KEYS|SEED_ACTIVITIES/.test(fs.readFileSync(path.join(__dirname, '../activity-command-h260.js'), 'utf8')),
  'Activity Command must not create a second localStorage/demo source of truth');
assert.ok(model.statusLabel('overdue').includes('Trễ'), 'Overdue status needs a readable text label');
console.log('PASS Activity Command model: real schedule normalization, filters, status mapping and no demo persistence.');
