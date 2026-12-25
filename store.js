'use strict';
/* Where the data lives: this browser's localStorage, as one JSON value.

     daily-habits.data  {"version": 1, "docs": {id: document}}
     daily-habits.lang, daily-habits.mode, daily-habits.draft

   To keep the data on a server later, replace this file with one that offers
   the same members: docs, state, save, watch, refresh, small, isFull. */
const store = (() => {
  const PRE = 'daily-habits.', KEY = PRE + 'data', KEPT = PRE + 'unreadable';
  let docs = {}, state = '', kept = true;

  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  /* a change is merged in, so it only has to hold what is new */
  const merge = (a, b) => {
    const out = {...a};
    for (const k in b) out[k] = isObject(b[k]) ? merge(isObject(out[k]) ? out[k] : {}, b[k]) : b[k];
    return out;
  };
  function read() {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return {};
    const value = JSON.parse(raw);
    if (!isObject(value) || !isObject(value.docs)) throw new SyntaxError('Unknown data');
    return value.docs;
  }
  const isFull = e => e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED';

  try {
    try {
      localStorage.setItem(PRE + 'test', '1');
      localStorage.removeItem(PRE + 'test');
    } catch (e) {
      if (!isFull(e) || !localStorage.length) throw e; // full storage can still be read
    }
    try {
      docs = read();
    } catch {
      state = 'unreadable';
      try { localStorage.setItem(KEPT, localStorage.getItem(KEY)); } catch { kept = false; }
    }
  } catch {
    state = 'blocked';
  }

  return {
    get docs() { return docs; },
    /* '' when all is well, 'blocked' when nothing can be saved, 'unreadable' when old data could not be read */
    state,
    isFull,
    /* throws when the change cannot be kept, and then changes nothing */
    save(id, change) {
      let now = docs;
      if (state !== 'blocked') {
        if (!kept) throw new Error('The old data has no copy yet');
        try { now = read(); } catch { /* unreadable: its copy is kept, start again */ }
      }
      now = {...now, [id]: merge(now[id] || {}, change)};
      if (state !== 'blocked') localStorage.setItem(KEY, JSON.stringify({version: 1, docs: now}));
      docs = now;
    },
    refresh() { if (state !== 'blocked') try { docs = read(); } catch { /* keep what is on the page */ } },
    watch(changed) { addEventListener('storage', e => { if (e.key === KEY || e.key === null) { this.refresh(); changed(); } }); },
    /* small values: read with one argument, write with two, clear with an empty one */
    small(name, value) {
      try {
        if (value === undefined) return localStorage.getItem(PRE + name);
        if (value) localStorage.setItem(PRE + name, value); else localStorage.removeItem(PRE + name);
      } catch { /* a remembered setting is not worth a warning */ }
      return null;
    }
  };
})();
