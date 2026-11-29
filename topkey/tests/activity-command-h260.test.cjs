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
    {date: '2026-02-31', sport: 'Cầu lông', title: 'Ngày không tồn tại', status: 'LIVE'},
    {date: '2026-12-01', sport: 'Cầu lông', title: 'Đã hủy', status: 'CANCELLED'},
    {date: '2026-11-30', sport: '<img src=x onerror=alert(1)>', title: '<script>alert(1)</script>', label: 'unsafe', status: 'SCHEDULED'}
  ]
};
const appRoot = path.resolve(__dirname, '..');
const rows = model.normalizeRows(source, today);
assert.equal(rows.length, 4, 'Only rows with valid ISO dates should be normalized');
assert.equal(rows.find(row => row.matchId === 'm1').status, 'live');
assert.equal(rows.find(row => row.matchId === 'm2').status, 'upcoming');
assert.equal(rows.find(row => row.matchId === 'm8').status, 'done');
assert.equal(rows.find(row => row.matchId === '' && row.title.includes('<script>')).status, 'upcoming');
assert.equal(model.filterRows(rows, {sport: 'badminton'}).length, 1, 'Sport filter must normalize Vietnamese sport labels');
assert.equal(model.filterRows(rows, {status: 'live'}).length, 1);
assert.equal(model.filterRows(rows, {query: 'đội a'}).length, 1, 'Search must be Vietnamese case-insensitive');
assert.equal(model.filterRows(rows, {dateFrom:'2026-12-01',dateTo:'2026-12-31'}).length, 1, 'Date window must filter activities by time');
assert.equal(model.filterRows(rows, {status: 'all', sport: 'all'}).length, 4);
assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../activity-command-h260.js'), 'utf8'), /(?:window\\.)?localStorage\\s*(?:\\.|\\[)|STORAGE_KEYS|SEED_ACTIVITIES/,
  'Activity Command must not access a second localStorage/demo source of truth');
const component = fs.readFileSync(path.join(appRoot, 'activity-command-h260.js'), 'utf8');
assert.match(component, /node\.textContent = text/, 'Activity labels must be rendered as text, not HTML');
assert.doesNotMatch(component, /\.innerHTML\s*=/, 'Activity Command must not inject untrusted HTML');
assert.ok(model.statusLabel('overdue').includes('Trễ'), 'Overdue status needs a readable text label');
assert.equal(model.SPORTS.length, 7, 'All seven shared sports must be filterable');
assert.ok(component.includes('const pageSize=25'), 'Large activity lists must render in bounded pages');

const index = fs.readFileSync(path.join(appRoot, 'index.html'), 'utf8');
const dashboard = fs.readFileSync(path.join(appRoot, 'executive-dashboard.js'), 'utf8');
const theme = fs.readFileSync(path.join(appRoot, 'retro-diner-theme.css'), 'utf8');
const commandScript = index.indexOf('activity-command-h260.js');
const dashboardScript = index.indexOf('executive-dashboard.js?v=h260-activity-command');
assert.ok(commandScript >= 0 && dashboardScript > commandScript, 'Activity Command adapter must load before the dashboard renderer');
assert.ok(dashboard.includes('TopkeyActivityCommand?.render(b,data)'), 'Trusted dashboard render must mount Activity Command');
assert.ok(dashboard.includes("tid})"), 'Archived match activity links must retain their tournament ID');
for (const token of ['.tk-ac-sport-nav','.tk-ac-layout','.tk-ac-sidebar','.tk-ac-row','.tk-ac-time-filter','.tk-ac-sort-filter','.tk-ac-status-live','.tk-ac-status-overdue','.tk-ac-pagination','@media(max-width:700px)','@media(max-width:390px)']) {
  assert.ok(theme.includes(token), 'Missing responsive Activity Command style: '+token);
}
assert.ok(theme.includes('min-height:44px'), 'Activity Command controls must meet the 44px touch target baseline');
assert.ok(model.openHref(rows.find(row => row.matchId === 'm1')).includes('badminton.html?sport=badminton&tid=cup_2026'),
  'Badminton activity must retain the shared badminton launcher and tournament ID');

console.log('PASS Activity Command model: real schedule normalization, filters, status mapping and no demo persistence.');
