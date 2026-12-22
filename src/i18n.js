// People Notes — words. English and Russian; every string the screens show
// comes from here. Pure: no DOM, so it can be tested in Node.
//
// Russian notes: informal "ты"; names are never declined (the app can't know
// how), so sentences are built to keep a name in the nominative
// ("Ania: пора поговорить", not "Пора поговорить с Аней").

export const LANGS = ['en', 'ru'];
let lang = 'en';

export function setLang(l) { lang = LANGS.includes(l) ? l : 'en'; return lang; }
export function getLang() { return lang; }

// The saved choice wins; 'auto' (or nothing) follows the phone's languages.
export function detectLang(saved, phoneLangs = []) {
  if (LANGS.includes(saved)) return saved;
  for (const l of phoneLangs) {
    const base = String(l).toLowerCase().split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}

// English: one | other. Russian: one (1, 21, 101) | few (2–4, 22–24) | many.
export function plural(n, forms, l = lang) {
  if (l === 'ru') {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b === 1) return forms[0];
    if (b >= 2 && b <= 4) return forms[1];
    return forms[2];
  }
  return n === 1 ? forms[0] : forms[1];
}

// "5 days", "1 день", "3 недели".
function count(n, en, ru, l = lang) {
  return `${n} ${l === 'ru' ? plural(n, ru, 'ru') : plural(n, en, 'en')}`;
}
const DAYS = [['day', 'days'], ['день', 'дня', 'дней']];
const WEEKS = [['week', 'weeks'], ['неделя', 'недели', 'недель']];
const MONTHS_N = [['month', 'months'], ['месяц', 'месяца', 'месяцев']];
const PEOPLE = [['person', 'people'], ['человек', 'человека', 'человек']];
const PAGES = [['page', 'pages'], ['запись', 'записи', 'записей']];
export const days = (n, l = lang) => count(n, ...DAYS, l);
export const people = (n, l = lang) => count(n, ...PEOPLE, l);
export const pages = (n, l = lang) => count(n, ...PAGES, l);

// ---------- dates ----------

const MONTH = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  // "19 декабря": the day-and-month form.
  ruOf: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  // "декабрь 2025", the birthday picker.
  ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
  ruShort: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
};
const WEEKDAY = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  // "вернусь во вторник"
  ruOn: ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу']
};
const ymd = iso => iso.split('-').map(Number);

// For the birthday picker: "January" / "Январь".
export function monthNames(l = lang) {
  return l === 'ru' ? MONTH.ru.map(m => m[0].toUpperCase() + m.slice(1)) : MONTH.en;
}

// "12 December" (+ year when not this year) / "12 декабря".
export function longDate(iso, thisYear = new Date().getFullYear(), l = lang) {
  const [y, m, d] = ymd(iso);
  const yr = y !== thisYear ? ' ' + y : '';
  return l === 'ru' ? `${d} ${MONTH.ruOf[m - 1]}${yr}` : `${d} ${MONTH.en[m - 1]}${yr}`;
}
// Same, never with the year.
export function dayMonth(iso, l = lang) { return longDate(iso, ymd(iso)[0], l); }
// "12 Jan" / "12 янв".
export function shortDate(iso, l = lang) {
  const [, m, d] = ymd(iso);
  return l === 'ru' ? `${d} ${MONTH.ruShort[m - 1]}` : `${d} ${MONTH.en[m - 1].slice(0, 3)}`;
}
// "Mar 2025" / "март 2025".
export function monthYear(iso, l = lang) {
  const [y, m] = ymd(iso);
  return l === 'ru' ? `${MONTH.ru[m - 1]} ${y}` : `${MONTH.en[m - 1].slice(0, 3)} ${y}`;
}
// "MM-DD" → "22 March" / "22 марта".
export function birthdayText(mmdd, l = lang) {
  const [m, d] = mmdd.split('-').map(Number);
  return l === 'ru' ? `${d} ${MONTH.ruOf[m - 1]}` : `${d} ${MONTH.en[m - 1]}`;
}
// "Saturday, 19 December" / "суббота, 19 декабря".
export function todayLong(date = new Date(), l = lang) {
  const d = date.getDate(), m = date.getMonth(), w = date.getDay();
  return l === 'ru' ? `${WEEKDAY.ru[w]}, ${d} ${MONTH.ruOf[m]}` : `${WEEKDAY.en[w]}, ${d} ${MONTH.en[m]}`;
}
// "on Tuesday" (without "on" in English, the sentence adds it) / "во вторник".
export function onWeekday(date, l = lang) { return l === 'ru' ? WEEKDAY.ruOn[date.getDay()] : WEEKDAY.en[date.getDay()]; }

// ---------- durations ----------

// A length of time: "5 days", "3 weeks", "2 months".
export function duration(n, l = lang) {
  if (n < 14) return count(n, ...DAYS, l);
  if (n < 61) return count(Math.round(n / 7), ...WEEKS, l);
  return count(Math.round(n / 30), ...MONTHS_N, l);
}

// Time since: "today", "yesterday", else a duration.
export function formatSince(n, l = lang) {
  if (n <= 0) return l === 'ru' ? 'сегодня' : 'today';
  if (n === 1) return l === 'ru' ? 'вчера' : 'yesterday';
  return duration(n, l);
}

// "every month" / "раз в месяц".
export function formatRhythm(n, l = lang) {
  if (l === 'ru') {
    const named = { 7: 'раз в неделю', 14: 'раз в 2 недели', 21: 'раз в 3 недели', 30: 'раз в месяц', 60: 'раз в 2 месяца', 90: 'раз в 3 месяца' };
    return named[n] || `раз в ${count(n, ...DAYS, 'ru')}`;
  }
  const named = { 7: 'every week', 14: 'every 2 weeks', 21: 'every 3 weeks', 30: 'every month', 60: 'every 2 months', 90: 'every 3 months' };
  return named[n] || `every ${n} days`;
}

// ---------- strings ----------

const quote = (s, l) => (l === 'ru' ? `«${s}»` : s);

const en = {
  // home
  kicker: 'Orbit notebook',
  backupAria: 'Backup and settings',
  addAria: 'Add a person',
  orbitEmpty: 'Your orbit is empty',
  followOne: ({ name }) => `Follow up with ${name}`,
  followMany: ({ n }) => `${n} people to follow up with`,
  driftOne: ({ name }) => `${name} is drifting out of reach`,
  driftMany: ({ n }) => `${n} people are drifting out of reach`,
  dueOne: ({ name }) => `${name} is due for a chat`,
  dueMany: ({ n }) => `${n} people are due for a chat`,
  allClose: 'Everyone is close',
  allSet: 'Nobody else for today',
  backupNudge: 'Back up your notebook',
  lastBackupAgo: ({ n }) => `Last backup ${days(n, 'en')} ago`,
  notebook: 'Notebook',
  emptyBig: 'Add the people you want to stay close to.',
  emptySmall: 'Each one gets a page in this notebook and a place in your orbit.',
  addPerson: 'Add a person',
  nextUpIn: ({ n }) => `Next up in ${duration(n, 'en')}`,
  noTalks: 'no talks logged yet',
  lastPage: ({ date }) => `last page ${date}`,
  askHowItWent: 'Ask how it went',
  ask: 'Ask',
  later: 'Later',
  bday: ({ name, n }) => `${name}’s birthday ${n === 0 ? 'is today' : n === 1 ? 'is tomorrow' : 'in ' + days(n, 'en')}`,
  openPage: ({ name }) => `Open ${name}’s page`,
  snoozed: ({ day }) => `OK, back on ${day}.`,
  // orbit
  you: 'You',
  orbitAria: 'Your people. The further out, the longer since you talked.',
  sinceTalked: ({ n }) => `${formatSince(n, 'en')} since you talked`,
  followAria: ', something to follow up',
  ringClose: 'close', ringOk: 'ok', ringDue: 'due', ringDrift: 'drifting',
  sinceTalk: 'since you talked',
  notYet: 'not yet',
  stripAfterAria: 'After saving, this person moves to the close ring',
  stripAria: ({ label }) => `Distance from you: ${label}`,
  // asks
  whenOn: ({ date }) => `on ${date}`,
  whenToday: 'today',
  whenYesterday: 'yesterday',
  whenAgo: ({ n }) => `${days(n, 'en')} ago`,
  whenWas: ({ date }) => `was ${date}`,
  // person page
  backOrbit: 'Orbit',
  group_family: 'Family', group_friends: 'Friend', group_work: 'Work', group_other: 'Other',
  talkRhythm: ({ rhythm }) => `talk ${rhythm}`,
  editAria: ({ name }) => `Edit ${name}`,
  ch_call: 'call', ch_text: 'text', ch_meet: 'met', ch_other: 'talked', ch_note: 'note',
  delEntryAria: ({ date }) => `Delete the page from ${date}`,
  noPages: 'No pages yet. After your next chat, write down what you talked about.',
  birthday: ({ date }) => `Birthday ${date}`,
  pagesH: 'Pages',
  justNote: 'Just a note',
  weTalked: 'We talked',
  nextTimeAsk: 'Next time, ask',
  add: 'Add',
  addAsk: 'Question', addFact: 'Fact',
  asksEmpty: 'Nothing yet. Their plans, news, worries…',
  dropAskAria: ({ text }) => `Remove the question: ${text}`,
  known: 'Things I know',
  knownEmpty: 'Answers to your questions will show up here.',
  editList: 'Edit',
  asOf: ({ date }) => `as of ${date}`,
  stillTrue: 'Still true?',
  yes: 'Yes',
  changed: 'Changed',
  // forms
  askPlaceholder: 'Their interview, exam, trip…',
  askAria: 'Question or topic',
  whenIsIt: 'When is it?',
  whenIsItAria: 'When is it? (optional)',
  another: 'Another',
  askHint: 'With a date, they light up in your orbit the day after, so you remember to ask how it went.',
  howTalk: 'How did you talk?',
  chip_call: 'Call', chip_text: 'Text', chip_meet: 'Met',
  didAsk: 'Did you ask?',
  answerPlaceholder: 'What did they say?',
  answerAria: ({ text }) => `What did they say about ${text}? Saved to Things I know`,
  didAskHint: 'Ticked questions are closed. An answer goes to Things I know.',
  keepFact: 'Also add it to Things I know',
  preview: ({ name }) => `When you save, ${name} moves back to the close ring`,
  titleTalk: 'We talked',
  titleNote: 'A note',
  titleEditEntry: 'Edit this page',
  draftBack: 'Your unsaved text is back.',
  draftClear: 'Start over',
  labelTalk: 'What did you talk about?',
  labelNote: 'What do you want to remember?',
  phTalk: 'A few words are enough…',
  phNote: 'Something they mentioned…',
  when: 'When',
  savePage: 'Save the page',
  askLabel: ({ name }) => `Something to ask ${name} about`,
  save: 'Save',
  factTitleEdit: 'Something I know',
  factTitleNew: 'Add what you know',
  answerTo: 'Answer to:',
  factLabel: ({ name }) => `What do you know about ${name}?`,
  factPlaceholder: 'Moved to Gdańsk, drinks tea not coffee…',
  factLastKnown: ({ date }) => `Last known true: ${date}. Saving a change marks it as true today.`,
  deleteThis: 'Delete this',
  titleEditPerson: 'Edit page',
  titleNewPerson: 'New person',
  name: 'Name',
  whoAre: 'Who are they?',
  howOften: 'How often do you want to talk?',
  r7: 'Weekly', r14: '2 weeks', r21: '3 weeks', r30: 'Monthly', r60: '2 months', r90: '3 months',
  customDays: ({ n }) => days(n, 'en'),
  lastTalk: 'When did you last talk?',
  last_0: 'Today', last_5: 'This week', last_20: 'This month', last_60: 'Longer ago', last_none: 'Not sure',
  birthdayLabel: 'Birthday (optional, no year needed)',
  day: 'Day', month: 'Month',
  saveChanges: 'Save changes',
  addToOrbit: 'Add to my orbit',
  deletePerson: ({ name }) => `Delete ${name} and all their pages`,
  // backup and settings
  titleBackup: 'Backup',
  backupBody: 'Your notebook lives only on this phone: no account, no server. Save a backup file to Files or iCloud Drive now and then, so you never lose it.',
  backupCounts: ({ p, e }) => `${people(p, 'en')} · ${pages(e, 'en')}`,
  lastBackup: 'last backup:',
  never: 'never',
  todayWord: 'today',
  agoWord: ({ since }) => `${since} ago`,
  saveBackup: 'Save a backup file',
  restoreBackup: 'Restore from a backup file',
  restoreNote: 'Restoring adds what is in the file. Nothing already on this phone is deleted.',
  persistOk: 'This phone keeps the notebook safe from automatic clean-up.',
  persistTip: 'Tip: add the app to your Home Screen so Safari never clears it.',
  appVersion: ({ v }) => `App version ${v}`,
  language: 'Language',
  appearance: 'Notebook paper',
  themeAuto: 'Automatic', themeLight: 'Light', themeDark: 'Dark',
  langAuto: 'Automatic',
  introTitle: 'Welcome to People Notes',
  intro1T: 'Your orbit', intro1B: 'You are the sun, and each person is a planet. The longer since you talked, the farther out they drift.',
  intro2T: 'A page for everyone', intro2B: 'Tap a planet or swipe the notebook up to open their page, and write down what you talked about.',
  intro3T: 'Next time, ask', intro3B: 'Keep questions for your next chat. Add a date, and their planet lights up the day after, so you remember to ask how it went.',
  intro4T: 'Things you know', intro4B: 'Answers become facts on their page. Old ones fade, so you remember to check they are still true.',
  intro5T: 'Only on your iPhone', intro5B: 'Everything stays on this phone: no account, no server. Save a backup now and then in Settings.',
  continue: 'Continue',
  introRow: 'How it works',
  cancel: 'Cancel',
  done: 'Done',
  closeAria: 'Close the page',
  openAria: 'Open the page',
  showAria: 'Show the notebook',
  knownFor: ({ n }) => (n === 0 ? 'Known for less than a year' : `Known for ${n} ${n === 1 ? 'year' : 'years'}`),
  talksRecent: ({ n }) => (n === 0 ? 'No talks in 3 months' : `${n} ${n === 1 ? 'talk' : 'talks'} in 3 months`),
  planetLabel: 'Planet',
  planetAuto: 'Auto',
  planetHint: 'The glow shows how often you talked lately; the moons are your questions for next time.',
  knownSinceLabel: 'Known since',
  p_earth: 'Earth', p_mars: 'Mars', p_jupiter: 'Jupiter', p_saturn: 'Saturn', p_neptune: 'Neptune', p_uranus: 'Uranus', p_venus: 'Venus', p_mercury: 'Mercury',
  settings: 'Settings',
  lastBackupRow: 'Last backup',
  notebookRow: 'Notebook',
  // rescue
  rescueTitle: 'Can’t open your notebook',
  rescueBody: ({ msg }) => `The notebook saved on this phone could not be read: <i>${msg}</i>. Nothing has been changed or deleted.`,
  rescueBody2: 'If you recently used a newer version of the app, close it completely and open it again so it can update. If that does not help, save the data as a file and keep it safe.',
  rescueSave: 'Save the data as a file',
  // errors and confirmations
  errName: 'Give them a name.',
  errSave: 'Not saved: this phone has no room left for the app, or is blocking it. Free up some space and try again.',
  errBirthdayBoth: 'Pick both the day and the month, or neither.',
  errBirthdayDate: 'That date does not exist.',
  errWrite: 'Write a few words first.',
  errAsk: 'Write what you want to ask about.',
  confirmDelEntry: 'Delete this page? This can’t be undone.',
  confirmDelFact: 'Delete this from Things I know?',
  confirmDelPerson: ({ name }) => `Delete ${name} and all their pages? This can’t be undone.`,
  confirmImport: ({ p, e }) => `Add ${people(p, 'en')} and ${pages(e, 'en')} from this backup? Nothing on this phone will be deleted.`,
  errSaveFile: ({ msg }) => `Could not save the file: ${msg}`,
  // toasts
  toastTalkClose: ({ name }) => `Page saved. ${name} is back in the close ring.`,
  toastTalk: 'Page saved.',
  toastLearned: ({ n }) => n === 1 ? 'One answer added to what you know.' : `${n} answers added to what you know.`,
  toastNoteKept: 'Note saved, and added to Things I know.',
  toastNote: 'Note saved.',
  toastAsks: ({ n }) => n === 1 ? 'Added to Next time, ask.' : `${n} questions added.`,
  toastFact: 'Saved to Things I know.',
  toastAdded: ({ name }) => `${name} is in your orbit.`,
  toastDropped: 'Question removed.',
  toastConfirmed: 'Marked as still true.',
  toastRestored: 'Backup restored.',
  // messages from core/store (by their English text)
  'This file is not valid JSON': 'This file is not valid JSON',
  'This is not a People Notes backup': 'This is not a People Notes backup',
  'This backup is from a newer version of the app': 'This backup is from a newer version of the app',
  'The backup is missing people or entries': 'The backup is missing people or entries'
};

const ru = {
  kicker: 'Блокнот-орбита',
  backupAria: 'Резервная копия и настройки',
  addAria: 'Добавить человека',
  orbitEmpty: 'Орбита пока пуста',
  followOne: ({ name }) => `${name}: спроси, как прошло`,
  followMany: ({ n }) => `${people(n, 'ru')} ${n % 10 === 1 && n % 100 !== 11 ? 'ждёт' : 'ждут'} вопроса «как прошло?»`,
  driftOne: ({ name }) => `${name} отдаляется`,
  driftMany: ({ n }) => `${people(n, 'ru')} ${n % 10 === 1 && n % 100 !== 11 ? 'отдаляется' : 'отдаляются'}`,
  dueOne: ({ name }) => `${name}: пора поговорить`,
  dueMany: ({ n }) => `${people(n, 'ru')} ${n % 10 === 1 && n % 100 !== 11 ? 'ждёт' : 'ждут'} разговора`,
  allClose: 'Все рядом',
  allSet: 'На сегодня всё',
  backupNudge: 'Сохрани резервную копию',
  lastBackupAgo: ({ n }) => `Последняя копия — ${days(n, 'ru')} назад`,
  notebook: 'Блокнот',
  emptyBig: 'Добавь людей, с которыми хочешь оставаться рядом.',
  emptySmall: 'У каждого будет страница в этом блокноте и место на орбите.',
  addPerson: 'Добавить человека',
  nextUpIn: ({ n }) => `Следующий разговор — через ${duration(n, 'ru')}`,
  noTalks: 'разговоров ещё не было',
  lastPage: ({ date }) => `последняя запись ${date}`,
  askHowItWent: 'Спроси, как прошло',
  ask: 'Спросить',
  later: 'Позже',
  bday: ({ name, n }) => `День рождения: ${name} — ${n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + days(n, 'ru')}`,
  openPage: () => 'Открыть страницу',
  snoozed: ({ day }) => `Хорошо, напомню ${day}.`,
  you: 'Я',
  orbitAria: 'Твои люди. Чем дальше от центра, тем дольше вы не говорили.',
  sinceTalked: ({ n }) => n <= 1 ? `последний разговор ${formatSince(n, 'ru')}` : `последний разговор ${duration(n, 'ru')} назад`,
  followAria: ', есть о чём спросить',
  ringClose: 'рядом', ringOk: 'норма', ringDue: 'пора', ringDrift: 'давно',
  sinceTalk: 'с последнего разговора',
  notYet: 'ещё нет',
  stripAfterAria: 'После сохранения человек вернётся на ближнюю орбиту',
  stripAria: ({ label }) => `Расстояние: ${label}`,
  whenOn: ({ date }) => date,
  whenToday: 'сегодня',
  whenYesterday: 'вчера',
  whenAgo: ({ n }) => `${days(n, 'ru')} назад`,
  whenWas: ({ date }) => `было ${date}`,
  backOrbit: 'Орбита',
  group_family: 'Семья', group_friends: 'Друг', group_work: 'Работа', group_other: 'Другое',
  talkRhythm: ({ rhythm }) => `общаться ${rhythm}`,
  editAria: ({ name }) => `Изменить: ${name}`,
  ch_call: 'звонок', ch_text: 'переписка', ch_meet: 'встреча', ch_other: 'разговор', ch_note: 'заметка',
  delEntryAria: ({ date }) => `Удалить запись от ${date}`,
  noPages: 'Записей пока нет. После следующего разговора запиши, о чём говорили.',
  birthday: ({ date }) => `День рождения: ${date}`,
  pagesH: 'Записи',
  justNote: 'Просто заметка',
  weTalked: 'Мы поговорили',
  nextTimeAsk: 'В следующий раз спросить',
  add: 'Добавить',
  addAsk: 'Вопрос', addFact: 'Факт',
  asksEmpty: 'Пока пусто. Планы, новости, заботы…',
  dropAskAria: ({ text }) => `Убрать вопрос: ${text}`,
  known: 'Что я знаю',
  knownEmpty: 'Здесь появятся ответы на твои вопросы.',
  editList: 'Править',
  asOf: ({ date }) => `проверено: ${date}`,
  stillTrue: 'Всё ещё так?',
  yes: 'Да',
  changed: 'Изменилось',
  askPlaceholder: 'Собеседование, экзамен, поездка…',
  askAria: 'Вопрос или тема',
  whenIsIt: 'Когда это?',
  whenIsItAria: 'Когда это? (необязательно)',
  another: 'Ещё',
  askHint: 'С датой человек загорится на орбите на следующий день — чтобы не забыть спросить, как прошло.',
  howTalk: 'Как вы общались?',
  chip_call: 'Звонок', chip_text: 'Переписка', chip_meet: 'Встреча',
  didAsk: 'Что удалось спросить?',
  answerPlaceholder: 'Что ответили?',
  answerAria: ({ text }) => `Что ответили про ${quote(text, 'ru')}? Сохранится в «Что я знаю»`,
  didAskHint: 'Отмеченные вопросы закрываются. Ответ попадёт в «Что я знаю».',
  keepFact: 'Добавить и в «Что я знаю»',
  preview: ({ name }) => `После сохранения ${name} вернётся на ближнюю орбиту`,
  titleTalk: 'Мы поговорили',
  titleNote: 'Заметка',
  titleEditEntry: 'Изменить запись',
  draftBack: 'Черновик восстановлен.',
  draftClear: 'Начать заново',
  labelTalk: 'О чём говорили?',
  labelNote: 'Что хочешь запомнить?',
  phTalk: 'Пары слов достаточно…',
  phNote: 'Что-то, что упомянули…',
  when: 'Когда',
  savePage: 'Сохранить запись',
  askLabel: ({ name }) => `О чём спросить — ${name}`,
  save: 'Сохранить',
  factTitleEdit: 'Что я знаю',
  factTitleNew: 'Что я знаю',
  answerTo: 'Ответ на:',
  factLabel: ({ name }) => `Что ты знаешь — ${name}`,
  factPlaceholder: 'Переехала в Гданьск, пьёт чай, а не кофе…',
  factLastKnown: ({ date }) => `Последняя проверка: ${date}. Если изменишь текст, дата станет сегодняшней.`,
  deleteThis: 'Удалить',
  titleEditPerson: 'Изменить',
  titleNewPerson: 'Новый человек',
  name: 'Имя',
  whoAre: 'Кто это?',
  howOften: 'Как часто хочешь общаться?',
  r7: 'Каждую неделю', r14: '2 недели', r21: '3 недели', r30: 'Раз в месяц', r60: '2 месяца', r90: '3 месяца',
  customDays: ({ n }) => days(n, 'ru'),
  lastTalk: 'Когда вы последний раз говорили?',
  last_0: 'Сегодня', last_5: 'На этой неделе', last_20: 'В этом месяце', last_60: 'Давно', last_none: 'Не помню',
  birthdayLabel: 'День рождения (необязательно, без года)',
  day: 'День', month: 'Месяц',
  saveChanges: 'Сохранить',
  addToOrbit: 'Добавить на орбиту',
  deletePerson: ({ name }) => `Удалить: ${name} и все записи`,
  titleBackup: 'Резервная копия',
  backupBody: 'Блокнот хранится только на этом телефоне: без аккаунта и без сервера. Время от времени сохраняй резервную копию в «Файлы» или iCloud Drive, чтобы ничего не потерять.',
  backupCounts: ({ p, e }) => `${people(p, 'ru')} · ${pages(e, 'ru')}`,
  lastBackup: 'последняя копия:',
  never: 'никогда',
  todayWord: 'сегодня',
  agoWord: ({ since }) => `${since} назад`,
  saveBackup: 'Сохранить резервную копию',
  restoreBackup: 'Восстановить из копии',
  restoreNote: 'Восстановление только добавляет то, что есть в файле. С телефона ничего не удаляется.',
  persistOk: 'Телефон защищает блокнот от автоматической очистки.',
  persistTip: 'Совет: добавь приложение на экран «Домой», тогда Safari его не очистит.',
  appVersion: ({ v }) => `Версия приложения ${v}`,
  language: 'Язык',
  appearance: 'Бумага блокнота',
  themeAuto: 'Авто', themeLight: 'Светлая', themeDark: 'Тёмная',
  langAuto: 'Авто',
  introTitle: 'Добро пожаловать в People Notes',
  intro1T: 'Твоя орбита', intro1B: 'Ты — солнце, а каждый человек — планета. Чем дольше вы не говорили, тем дальше она отдаляется.',
  intro2T: 'Страница для каждого', intro2B: 'Нажми на планету или потяни блокнот вверх, чтобы открыть страницу и записать, о чём вы говорили.',
  intro3T: 'Спросить в следующий раз', intro3B: 'Сохраняй вопросы на следующий разговор. Добавь дату — и на следующий день планета загорится, чтобы ты не забыл спросить, как прошло.',
  intro4T: 'Что ты знаешь', intro4B: 'Ответы становятся фактами на странице. Старые бледнеют — чтобы не забыть проверить, всё ли ещё так.',
  intro5T: 'Только на твоём iPhone', intro5B: 'Всё хранится на этом телефоне — без аккаунта и сервера. Время от времени сохраняй копию в настройках.',
  continue: 'Продолжить',
  introRow: 'Как всё устроено',
  cancel: 'Отменить',
  done: 'Готово',
  closeAria: 'Закрыть страницу',
  openAria: 'Открыть страницу',
  showAria: 'Показать блокнот',
  knownFor: ({ n }) => (n === 0 ? 'Знакомы меньше года' : `Знакомы ${n} ${plural(n, ['год', 'года', 'лет'], 'ru')}`),
  talksRecent: ({ n }) => (n === 0 ? 'Нет разговоров за 3 месяца' : `${n} ${plural(n, ['разговор', 'разговора', 'разговоров'], 'ru')} за 3 месяца`),
  planetLabel: 'Планета',
  planetAuto: 'Авто',
  planetHint: 'Свечение — как часто вы говорили в последнее время, луны — вопросы на следующий раз.',
  knownSinceLabel: 'Знакомы с',
  p_earth: 'Земля', p_mars: 'Марс', p_jupiter: 'Юпитер', p_saturn: 'Сатурн', p_neptune: 'Нептун', p_uranus: 'Уран', p_venus: 'Венера', p_mercury: 'Меркурий',
  settings: 'Настройки',
  lastBackupRow: 'Последняя копия',
  notebookRow: 'Блокнот',
  rescueTitle: 'Не удаётся открыть блокнот',
  rescueBody: ({ msg }) => `Сохранённый на телефоне блокнот не читается: <i>${msg}</i>. Ничего не изменено и не удалено.`,
  rescueBody2: 'Если ты недавно открывал более новую версию приложения, закрой его полностью и открой снова, чтобы оно обновилось. Если не поможет, сохрани данные в файл.',
  rescueSave: 'Сохранить данные в файл',
  errName: 'Напиши имя.',
  errSave: 'Не сохранилось: на телефоне нет места для приложения или запись запрещена. Освободи место и попробуй ещё раз.',
  errBirthdayBoth: 'Выбери и день, и месяц — или ничего.',
  errBirthdayDate: 'Такой даты не существует.',
  errWrite: 'Сначала напиши пару слов.',
  errAsk: 'Напиши, о чём хочешь спросить.',
  confirmDelEntry: 'Удалить эту запись? Отменить будет нельзя.',
  confirmDelFact: 'Удалить из «Что я знаю»?',
  confirmDelPerson: ({ name }) => `Удалить: ${name} и все записи? Отменить будет нельзя.`,
  confirmImport: ({ p, e }) => `Добавить из копии ${people(p, 'ru')} и ${pages(e, 'ru')}? С телефона ничего не удалится.`,
  errSaveFile: ({ msg }) => `Не удалось сохранить файл: ${msg}`,
  toastTalkClose: ({ name }) => `Запись сохранена. ${name} снова рядом.`,
  toastTalk: 'Запись сохранена.',
  toastLearned: ({ n }) => n === 1 ? 'Ответ добавлен в «Что я знаю».' : `Ответов добавлено в «Что я знаю»: ${n}.`,
  toastNoteKept: 'Заметка сохранена и добавлена в «Что я знаю».',
  toastNote: 'Заметка сохранена.',
  toastAsks: ({ n }) => n === 1 ? 'Вопрос добавлен.' : `Добавлено вопросов: ${n}.`,
  toastFact: 'Сохранено в «Что я знаю».',
  toastAdded: ({ name }) => `${name} теперь на орбите.`,
  toastDropped: 'Вопрос убран.',
  toastConfirmed: 'Отмечено: всё ещё так.',
  toastRestored: 'Копия восстановлена.',
  'This file is not valid JSON': 'Файл повреждён или это не JSON',
  'This is not a People Notes backup': 'Это не резервная копия People Notes',
  'This backup is from a newer version of the app': 'Копия сделана в более новой версии приложения',
  'The backup is missing people or entries': 'В копии нет людей или записей'
};

export const DICT = { en, ru };

// t('dueOne', { name }) → the string in the current language. Falls back to
// English, then to the key itself (so a core error message shows as is).
export function t(key, params = {}, l = lang) {
  const v = DICT[l]?.[key] ?? en[key];
  if (v === undefined) return key;
  return typeof v === 'function' ? v(params) : v;
}
