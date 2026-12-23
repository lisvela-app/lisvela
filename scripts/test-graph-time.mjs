import test from 'node:test';
import assert from 'node:assert/strict';
import { dueInstant, dueView, graphDateTimeToUtc, normalizeDue } from '../src/graph-time.ts';

test('Windows zones and daylight saving time', () => {
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00.0000000', timeZone: 'Turkey Standard Time' }), '2027-01-10T09:00:00.000Z');
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-07-10T12:00:00', timeZone: 'Eastern Standard Time' }), '2027-07-10T16:00:00.000Z');
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00', timeZone: 'Eastern Standard Time' }), '2027-01-10T17:00:00.000Z');
});

test('UTC, explicit offsets and IANA zones', () => {
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00', timeZone: 'UTC' }), '2027-01-10T12:00:00.000Z');
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00+03:00', timeZone: 'UTC' }), '2027-01-10T09:00:00.000Z');
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00', timeZone: 'Europe/Istanbul' }), '2027-01-10T09:00:00.000Z');
});

test('invalid and nonexistent local times are rejected', () => {
  assert.equal(graphDateTimeToUtc({ dateTime: 'invalid', timeZone: 'UTC' }), null);
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-01-10T12:00:00', timeZone: 'Unknown Zone' }), null);
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-03-14T02:30:00', timeZone: 'America/New_York' }), null);
  assert.equal(graphDateTimeToUtc({ dateTime: '2027-11-07T01:30:00', timeZone: 'America/New_York' }), '2027-11-07T05:30:00.000Z');
});

test('due dates are stored as UTC and read back as instants', () => {
  assert.deepEqual(normalizeDue({ dateTime: '2027-01-10T12:00:00.0000000', timeZone: 'Turkey Standard Time' }),
    { dateTime: '2027-01-10T09:00:00.000Z', timeZone: 'UTC' });
  assert.deepEqual(normalizeDue({ dateTime: '2027-01-10T12:00:00', timeZone: 'UTC' }),
    { dateTime: '2027-01-10T12:00:00.000Z', timeZone: 'UTC' });
  const unknown = { dateTime: '2027-01-10T12:00:00', timeZone: 'Unknown Zone' };
  assert.deepEqual(normalizeDue(unknown), unknown);
  assert.equal(normalizeDue(null), null);
  assert.equal(normalizeDue(undefined), null);
  assert.equal(dueInstant({ dateTime: '2027-01-10T12:00:00', timeZone: 'Europe/Istanbul' })?.toISOString(), '2027-01-10T09:00:00.000Z');
  assert.equal(dueInstant({ dateTime: '2027-01-10T12:00:00Z', timeZone: 'UTC' })?.toISOString(), '2027-01-10T12:00:00.000Z');
  assert.equal(dueInstant(unknown), null);
  assert.equal(dueInstant(null), null);
});

test('date-only due dates keep their calendar day and show no time', () => {
  assert.deepEqual(normalizeDue({ dateTime: '2027-01-10T00:00:00.0000000', timeZone: 'UTC' }),
    { dateTime: '2027-01-10T00:00:00.0000000', timeZone: 'UTC', allDay: true });
  assert.deepEqual(normalizeDue({ dateTime: '2027-01-10T00:00:00', timeZone: 'Turkey Standard Time' }),
    { dateTime: '2027-01-10T00:00:00', timeZone: 'Turkey Standard Time', allDay: true });
  assert.deepEqual(dueView({ dateTime: '2027-01-10T00:00:00.0000000', timeZone: 'Turkey Standard Time', allDay: true }),
    { date: new Date(2027, 0, 10, 12), allDay: true });
  // Rows imported before date-only values were flagged.
  assert.deepEqual(dueView({ dateTime: '2027-01-10T00:00:00.000Z', timeZone: 'UTC' }, true),
    { date: new Date(2027, 0, 10, 12), allDay: true });
  assert.deepEqual(dueView({ dateTime: '2027-01-10T12:34:56.000Z', timeZone: 'UTC' }, true),
    { date: new Date('2027-01-10T12:34:56.000Z'), allDay: false });
  assert.deepEqual(dueView({ dateTime: new Date(2027, 0, 10, 0, 0, 0).toISOString(), timeZone: 'UTC' }),
    { date: new Date(2027, 0, 10, 12), allDay: true });
  assert.equal(dueView(null), null);
});
