// Words: both languages complete, Russian plurals and date cases right.
import assert from 'node:assert/strict';
import * as I from '../src/i18n.js';

let t = 0; const ok = (name, fn) => { fn(); t++; console.log('ok', name); };

ok('every English string has a Russian one, of the same kind', () => {
  const missing = Object.keys(I.DICT.en).filter(k => !(k in I.DICT.ru));
  assert.deepEqual(missing, []);
  const extra = Object.keys(I.DICT.ru).filter(k => !(k in I.DICT.en));
  assert.deepEqual(extra, []);
  for (const k of Object.keys(I.DICT.en)) assert.equal(typeof I.DICT.ru[k], typeof I.DICT.en[k], k);
});

ok('every string works with sample values, in both languages', () => {
  const sample = { name: 'Ania', n: 3, p: 2, e: 5, date: '12 Dec', day: 'Tuesday', text: 'Exam', label: '3 days', rhythm: 'every month', since: '2 weeks', msg: 'oops', v: '1.2.0' };
  for (const l of I.LANGS) for (const k of Object.keys(I.DICT[l])) {
    const out = I.t(k, sample, l);
    assert.equal(typeof out, 'string', `${l}.${k}`); assert.ok(out.length > 0, `${l}.${k}`);
    assert.ok(!/undefined|NaN|\[object/.test(out), `${l}.${k}: ${out}`);
  }
});

ok('language: saved choice wins, else the phone, else English', () => {
  assert.equal(I.detectLang('ru', ['en-US']), 'ru');
  assert.equal(I.detectLang(null, ['ru-RU', 'en']), 'ru');
  assert.equal(I.detectLang(undefined, ['pl-PL', 'ru']), 'ru');
  assert.equal(I.detectLang('auto', ['pl-PL']), 'en');
  assert.equal(I.detectLang('xx', []), 'en');
});

ok('Russian plurals: 1 день, 2 дня, 5 дней, 11 дней, 21 день, 22 дня', () => {
  assert.deepEqual([1, 2, 5, 11, 12, 14, 21, 22, 25, 101, 111].map(n => I.days(n, 'ru')),
    ['1 день', '2 дня', '5 дней', '11 дней', '12 дней', '14 дней', '21 день', '22 дня', '25 дней', '101 день', '111 дней']);
  assert.deepEqual([1, 2, 5].map(n => I.people(n, 'ru')), ['1 человек', '2 человека', '5 человек']);
  assert.deepEqual([1, 3, 7].map(n => I.pages(n, 'ru')), ['1 запись', '3 записи', '7 записей']);
  assert.deepEqual([1, 2].map(n => I.days(n, 'en')), ['1 day', '2 days']);
});

ok('durations and rhythms', () => {
  assert.deepEqual([0, 1, 10, 49, 77].map(n => I.formatSince(n, 'ru')), ['сегодня', 'вчера', '10 дней', '7 недель', '3 месяца']);
  assert.equal(I.formatSince(21, 'ru'), '3 недели');
  assert.equal(I.formatRhythm(30, 'ru'), 'раз в месяц'); assert.equal(I.formatRhythm(45, 'ru'), 'раз в 45 дней');
  assert.equal(I.formatRhythm(31, 'ru'), 'раз в 31 день'); assert.equal(I.formatRhythm(45, 'en'), 'every 45 days');
  assert.equal(I.duration(1, 'en'), '1 day');
});

ok('dates: genitive months in Russian', () => {
  assert.equal(I.longDate('2026-12-19', 2026, 'ru'), '19 декабря');
  assert.equal(I.longDate('2025-03-01', 2026, 'ru'), '1 марта 2025');
  assert.equal(I.longDate('2026-12-19', 2026, 'en'), '19 December');
  assert.equal(I.shortDate('2027-01-12', 'ru'), '12 янв'); assert.equal(I.shortDate('2027-05-02', 'ru'), '2 мая');
  assert.equal(I.monthYear('2025-03-02', 'ru'), 'март 2025'); assert.equal(I.monthYear('2025-03-02', 'en'), 'Mar 2025');
  assert.equal(I.birthdayText('02-29', 'ru'), '29 февраля');
  const sat = new Date(2026, 11, 19), tue = new Date(2026, 11, 22), wed = new Date(2026, 11, 23);
  assert.equal(I.todayLong(sat, 'ru'), 'суббота, 19 декабря');
  assert.equal(I.onWeekday(tue, 'ru'), 'во вторник'); assert.equal(I.onWeekday(wed, 'ru'), 'в среду');
  assert.equal(I.monthNames('ru')[0], 'Январь');
});

ok('headlines read naturally', () => {
  assert.equal(I.t('driftMany', { n: 2 }, 'ru'), '2 человека отдаляются');
  assert.equal(I.t('driftMany', { n: 21 }, 'ru'), '21 человек отдаляется');
  assert.equal(I.t('dueMany', { n: 5 }, 'ru'), '5 человек ждут разговора');
  assert.equal(I.t('bday', { name: 'Ania', n: 3 }, 'ru'), 'День рождения: Ania — через 3 дня');
  assert.equal(I.t('whenAgo', { n: 2 }, 'ru'), '2 дня назад');
});

ok('unknown keys fall through as text (core error messages)', () => {
  assert.equal(I.t('Something odd', {}, 'ru'), 'Something odd');
  assert.equal(I.t('This is not a People Notes backup', {}, 'ru'), 'Это не резервная копия People Notes');
});

console.log(`\n${t} tests passed`);
