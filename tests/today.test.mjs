import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayInfo, shiftDay, upcoming } from '../lib/hijri.ts';
import { fastFor, landmarks, planFor } from '../lib/today.ts';

const hadiths = JSON.parse(readFileSync(new URL('../data/today-hadith.json', import.meta.url)));
const at = (key, shift = 1) => { const info = dayInfo(key, shift); return { ...info, plan: planFor(info) }; };
/** The civil day of a Hijri date on or after `from`. */
const find = (month, day, from = '2026-12-25') => {
  for (let i = 0; i < 400; i++) { const key = shiftDay(from, i); const h = dayInfo(key, 1).hijri; if (h.month === month && h.day === day) return key; }
};
const ids = (list) => list.map(({ id }) => id);

test('dates follow the Bangladesh moon', () => {
  // The committee announced 1 Rajab 1448 for 11 December 2026.
  assert.deepEqual(dayInfo('2026-12-11', 1).hijri, { day: 1, month: 7, year: 1448 });
  assert.deepEqual(at('2026-12-25').hijri, { day: 15, month: 7, year: 1448 });
  assert.equal(at('2026-12-25').weekday, 5);
  assert.deepEqual(dayInfo('2027-02-12', 1).hijri, { day: 4, month: 9, year: 1448 });
});

test('every day for six years is complete, referenced and free of clashes', () => {
  const chapters = JSON.parse(readFileSync(new URL('../data/chapters.json', import.meta.url)));
  const known = { has: (key) => { const [s, a] = key.split(':').map(Number); return a >= 1 && a <= chapters.find(({ id }) => id === s)?.count; } };
  const used = new Set();
  for (let i = 0; i < 2200; i++) {
    const key = shiftDay('2026-01-01', i);
    const { plan, hijri, weekday } = at(key);
    const where = `${key} ${JSON.stringify(hijri)}`;
    assert.ok(plan.tasks.length >= 6 && plan.avoid.length >= 2 && plan.verses.length && plan.hadiths.length, where);
    for (const list of [plan.tasks, plan.avoid, plan.tonight, plan.occasions]) assert.equal(new Set(ids(list)).size, list.length, where);
    for (const task of [...plan.tasks, ...plan.avoid, ...plan.tonight]) {
      assert.ok(task.bn && task.en, where);
      assert.ok(task.hadith || task.verse || task.id === 'moon', `${where}: ${task.id} has no source`);
      if (task.hadith) used.add(task.hadith);
      if (task.verse) assert.ok(known.has(task.verse), task.verse);
    }
    for (const id of [...plan.hadiths, plan.fast.hadith]) { assert.ok(id, where); used.add(id); }
    for (const verse of plan.verses) assert.ok(known.has(verse), verse);
    // Never told to fast and not to fast on the same day.
    const fasting = ids(plan.tasks).includes('fast');
    assert.equal(fasting, ['sunnah', 'obligatory'].includes(plan.fast.kind), where);
    assert.ok(!(fasting && ids(plan.avoid).includes('no-fast')), where);
    const banned = (hijri.month === 10 && hijri.day === 1) || (hijri.month === 12 && hijri.day >= 10 && hijri.day <= 13);
    assert.equal(plan.fast.kind === 'forbidden', banned, where);
    assert.equal(plan.fast.kind === 'obligatory', hijri.month === 9, where);
    assert.equal(ids(plan.tasks).includes('kahf'), weekday === 5, where);
    // What is promised for tomorrow is what tomorrow says, across month ends too.
    const next = at(shiftDay(key, 1));
    assert.equal(ids(plan.tonight).includes('fast-tomorrow'), next.plan.fast.kind === 'sunnah', where);
  }
  for (const id of used) assert.ok(id === 'kahfFriday' || hadiths[id], id);
  const idle = Object.keys(hadiths).filter((id) => !used.has(id) && id !== 'prayerTimesForbidden');
  assert.deepEqual(idle, [], 'hadiths never shown');
});

test('the great days have their own practices', () => {
  const day = (month, date) => at(find(month, date)).plan;
  assert.ok(ids(day(1, 10).occasions).includes('ashura'));
  assert.ok(ids(day(12, 9).tasks).includes('arafah-dua'));
  assert.equal(day(12, 9).fast.hadith, 'arafahFast');
  for (const date of [9, 10, 11, 12, 13]) assert.ok(ids(day(12, date).tasks).includes('takbir'), `takbir ${date}`);
  for (const date of [8, 14]) assert.ok(!ids(day(12, date).tasks).includes('takbir'));
  assert.ok(ids(day(12, 10).tasks).includes('adha-order'));
  assert.ok(ids(day(10, 1).tasks).includes('fitrah'));
  assert.ok(!ids(day(12, 13).occasions).includes('white'), '13 Dhul-Hijjah is not a day to fast');
  assert.ok(ids(day(12, 14).occasions).includes('white'));
  // Nights begin the evening before.
  assert.ok(ids(day(7, 26).tonight).includes('miraj-night'));
  assert.ok(ids(day(8, 14).tonight).includes('barat'));
  for (const date of [20, 22, 24, 26, 28]) assert.ok(ids(day(9, date).tonight).includes('qadr'), `night after ${date} Ramadan`);
  for (const date of [21, 23, 25, 27]) assert.ok(!ids(day(9, date).tonight).includes('qadr'));
  // The hair and nails rule ends with Eid.
  assert.ok(ids(day(12, 9).avoid).includes('hair') && !ids(day(12, 10).avoid).includes('hair'));
});

test('fasting rules, strongest first', () => {
  const fast = (weekday, month, day) => fastFor({ weekday, hijri: { month, day, year: 1448 } });
  assert.equal(fast(1, 10, 1).kind, 'forbidden');
  assert.equal(fast(4, 12, 13).kind, 'forbidden');
  assert.equal(fast(5, 12, 9).kind, 'sunnah');
  assert.equal(fast(5, 4, 5).kind, 'avoid');
  assert.match(fast(5, 7, 15).detail.en, /Do not fast Friday on its own/);
  assert.equal(fast(1, 8, 29).kind, 'avoid');
  assert.equal(fast(0, 4, 5).kind, 'open');
  assert.equal(fast(1, 4, 5).hadith, 'deedsShown');
  assert.equal(fast(0, 10, 2).hadith, 'shawwalSix');
});

test('coming dates are found in order', () => {
  const list = upcoming(landmarks, '2026-12-25', 1);
  assert.equal(list.length, landmarks.length);
  assert.deepEqual(list.map(({ days }) => days), list.map(({ days }) => days).toSorted((a, b) => a - b));
  assert.equal(list[0].id, 'miraj');
  assert.equal(list[0].key, '2027-01-05');
});
