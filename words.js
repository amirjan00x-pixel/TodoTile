/* The name and every word on the page. To rename the app, change APP_NAME here
   and the same name in index.html and manifest.webmanifest. */
const APP_NAME = 'TodoTile';

const WORDS = {
  en: {brand: APP_NAME, back: 'Back to today', add: 'Add', stats: 'By habit', edit: 'Edit habit', name: 'Name', goal: 'Days a week', up: 'Move up', down: 'Move down',
    del: 'Delete habit', keeps: 'Its past days stay in your calendar.', undo: 'Undo', today: 'Today', yesterday: 'Yesterday',
    empty: 'No habits yet. Pick one below or write your own.', none: 'You had no habits on this day.',
    newHabit: 'Add a habit', noteToday: 'Add a note for today', noteDay: 'Add a note for this day', noteMore: 'Add another note', noteGone: 'Note deleted', noteName: n => 'Note ' + n, noteDel: n => 'Delete note ' + n, close: 'Close', prev: 'Previous month', next: 'Next month',
    lang: 'فارسی', mode: 'Dark mode', editOf: n => 'Edit ' + n, gone: n => n + ' deleted',
    of: n => 'of ' + n, star: (d, n, full) => d + ' of ' + n + ' done' + (full ? ', day complete' : ''), noStar: 'No habits yet',
    dayRun: n => n + '-day streak', weekRun: n => n + '-week streak', week: (d, g) => d + ' of ' + g + ' this week',
    bestDay: (s, n) => 'Best streak: ' + s + (n === 1 ? ' day' : ' days'), bestWeek: (s, n) => 'Best streak: ' + s + (n === 1 ? ' week' : ' weeks'), noBest: 'No streak yet',
    sum: (p, f, n) => p + ' done, ' + (n ? f + (n === 1 ? ' full day' : ' full days') : 'no full days yet'),
    every: 'Every day.', some: (s, n) => (n === 1 ? 'Once' : s + ' days') + ' a week, on any day you like. Other days won’t count against you.',
    noted: (s, n) => ', ' + s + (n === 1 ? ' note' : ' notes'), failed: 'That change wasn’t saved. Try again.', full: 'This browser’s storage is full, so that change wasn’t saved.',
    blocked: 'This browser is blocking storage, so nothing will be saved. Allow site data for this page, then refresh it.',
    unreadable: 'Your saved habits couldn’t be read, so this starts empty. The old data is still kept in this browser.', untitled: 'Untitled',
    ideas: ['Drink water', 'Exercise', 'Read', 'Take a walk', 'Sleep on time', 'Learn a language'], week1: [...'SMTWTFS']},
  fa: {brand: APP_NAME, back: 'برگشت به امروز', add: 'اضافه کن', stats: 'به تفکیک عادت', edit: 'ویرایش عادت', name: 'اسم', goal: 'چند روز در هفته', up: 'ببر بالاتر', down: 'ببر پایین‌تر',
    del: 'حذف عادت', keeps: 'روزهای گذشته‌اش توی تقویم می‌مونه.', undo: 'برگردون', today: 'امروز', yesterday: 'دیروز',
    empty: 'هنوز عادتی نداری. یکی از پیشنهادها رو بزن یا خودت بنویس.', none: 'این روز عادتی نداشتی.',
    newHabit: 'عادت تازه', noteToday: 'یه یادداشت برای امروز', noteDay: 'یه یادداشت برای این روز', noteMore: 'یه یادداشت دیگه', noteGone: 'یادداشت حذف شد', noteName: n => 'یادداشت ' + n, noteDel: n => 'حذف یادداشت ' + n, close: 'بستن', prev: 'ماه قبل', next: 'ماه بعد',
    lang: 'English', mode: 'حالت تیره', editOf: n => 'ویرایش ' + n, gone: n => '«' + n + '» حذف شد',
    of: n => 'از ' + n, star: (d, n, full) => d + ' از ' + n + ' انجام شده' + (full ? '، روز کامل' : ''), noStar: 'هنوز عادتی نیست',
    dayRun: n => n + ' روز پشت سر هم', weekRun: n => n + ' هفته پشت سر هم', week: (d, g) => d + ' از ' + g + ' این هفته',
    bestDay: s => 'بهترین رکورد: ' + s + ' روز', bestWeek: s => 'بهترین رکورد: ' + s + ' هفته', noBest: 'هنوز رکوردی نیست',
    sum: (p, f, n) => p + ' انجام شده، ' + (n ? f + ' روز کامل' : 'هنوز بدون روز کامل'),
    every: 'هر روز.', some: s => s + ' روز در هفته، هر روزی که خواستی. روزهای دیگه به ضررت حساب نمی‌شه.',
    noted: s => '، ' + s + ' یادداشت', failed: 'این تغییر ذخیره نشد. دوباره بزن.', full: 'جای ذخیره‌ی این مرورگر پر شده و این تغییر ثبت نشد.',
    blocked: 'این مرورگر جلوی ذخیره رو گرفته و چیزی ثبت نمی‌شه. ذخیره‌ی داده رو برای این صفحه آزاد کن و صفحه رو دوباره باز کن.',
    unreadable: 'عادت‌های ذخیره‌شده‌ات خونده نشد و صفحه خالی شروع شد. داده‌ی قبلی هنوز توی همین مرورگر هست.', untitled: 'بی‌نام',
    ideas: ['نوشیدن آب', 'ورزش', 'مطالعه', 'پیاده‌روی', 'خواب به‌موقع', 'یادگیری زبان'], week1: [...'شیدسچپج']}
};
