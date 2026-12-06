// The browser version of the `Android` bridge used by app.js (see MainActivity.java, Store.java, Backup.java).
// Recipes, settings and photos are kept in this browser's own database (IndexedDB) and nowhere else.
// app.js expects immediate answers, so everything is read into memory at the start and written through.
// RULE for every future version, as for Android: only add stores and fields. Never drop, rename or recreate.
(function (root) {
  'use strict';
  const Data = root.Data;
  const NAME = 'mealprepr';
  const STORES = { recipe: 'id', state: 'key', photo: 'name', meta: 'key' };
  const NOT_BACKED = ['draft', 'finder', 'surprise', 'web', 'leftovers', 'pricing', 'smart']; // half-done work
  const LONGEST = 1600;
  const WEEK = 7 * 24 * 3600 * 1000;

  const recipes = new Map(); // id -> { id, json, updated }
  const state = new Map(); // key -> { key, json }
  const photos = new Map(); // name -> Blob
  const meta = new Map(); // key -> value record
  const fresh = new Map(); // photo name -> bytes still being written
  const urls = new Map();
  const staged = new Map(); // received files waiting for a yes
  const mem = { recipe: recipes, state, photo: photos, meta };
  let database = null;
  let opening = null;
  let trouble = '';

  const app = () => root.App;
  const say = (message) => { if (app()) app().toast(message); };
  const uuid = () => (root.crypto.randomUUID ? root.crypto.randomUUID() :
    'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (root.crypto.getRandomValues(new Uint8Array(1))[0] & 15).toString(16)));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- the database ----------
  function openAt(version) {
    return new Promise((done, failed) => {
      const request = version ? root.indexedDB.open(NAME, version) : root.indexedDB.open(NAME);
      request.onupgradeneeded = () => {
        Object.keys(STORES).forEach((n) => {
          if (!request.result.objectStoreNames.contains(n)) request.result.createObjectStore(n, { keyPath: STORES[n] });
        });
      };
      request.onsuccess = () => done(request.result);
      request.onerror = () => failed(request.error);
    });
  }
  // Opens whatever version is there, so an older copy of the app still reads newer data.
  async function open() {
    let db = await openAt();
    if (Object.keys(STORES).some((n) => !db.objectStoreNames.contains(n))) {
      const next = db.version + 1;
      db.close();
      db = await openAt(next);
    }
    // iPhones sometimes drop the connection while the app is in the background
    db.onclose = () => { if (database === db) database = null; };
    db.onversionchange = () => { db.close(); if (database === db) database = null; };
    return db;
  }
  function connect() {
    if (database) return Promise.resolve(database);
    opening = opening || open().then((db) => { database = db; opening = null; return db; }, (e) => { opening = null; throw e; });
    return opening;
  }

  // What is written is always what memory holds when it is written, so a second try cannot put back older data.
  const record = (store, key) => {
    if (store !== 'photo') return mem[store].get(key);
    return fresh.has(key) ? { name: key, bytes: fresh.get(key) } : undefined;
  };
  function transaction(db, changes) {
    return new Promise((done, failed) => {
      const t = db.transaction(Array.from(new Set(changes.map((c) => c[0]))), 'readwrite');
      t.oncomplete = () => done();
      t.onerror = () => failed(t.error);
      t.onabort = () => failed(t.error);
      changes.forEach(([store, key]) => {
        const value = record(store, key);
        if (value !== undefined) t.objectStore(store).put(value);
        else if (!mem[store].has(key)) t.objectStore(store).delete(key);
      });
    });
  }
  // changes: [[store, key]], saved together or not at all. Started at once when the database is open.
  function persist(changes) {
    if (!changes.length) return Promise.resolve();
    const attempt = () => (database ? transaction(database, changes) : connect().then((db) => transaction(db, changes)));
    let first;
    try { first = attempt(); } catch (e) { first = Promise.reject(e); }
    return first.catch(() => { database = null; return attempt(); }).then(() => {
      changes.forEach(([store, key]) => { if (store === 'photo') fresh.delete(key); });
      trouble = '';
    }, () => {
      trouble = 'Could not save to this iPhone. Free up some space, then try again.';
      say(trouble);
    });
  }

  function readAll(db, store) {
    return new Promise((done, failed) => {
      const request = db.transaction(store, 'readonly').objectStore(store).getAll();
      request.onsuccess = () => done(request.result);
      request.onerror = () => failed(request.error);
    });
  }
  async function start() {
    const db = await connect();
    for (const store of Object.keys(STORES)) {
      mem[store].clear();
      (await readAll(db, store)).forEach((r) => {
        if (store === 'photo') photos.set(r.name, new Blob([r.bytes], { type: 'image/jpeg' }));
        else mem[store].set(r[STORES[store]], r);
      });
    }
    // asks the phone not to clear this app's data when space runs short
    if (root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist().catch(() => {});
  }

  // ---------- what the app reads ----------
  const parsed = (r) => Object.assign(JSON.parse(r.json), { updated: r.updated });
  const allRecipes = () => Array.from(recipes.values(), parsed);
  const allState = () => {
    const out = {};
    state.forEach((r) => { out[r.key] = JSON.parse(r.json); });
    return out;
  };
  const backupRecord = () => meta.get('backup') || { key: 'backup', lastAt: 0, last: '', dirty: false };
  function info() {
    const b = backupRecord();
    // a reminder, as this version cannot save backups by itself
    return { folder: '', last: b.last, error: trouble, due: recipes.size > 0 && (!b.lastAt || (b.dirty && Date.now() - b.lastAt > WEEK)) };
  }
  function markDirty() {
    const b = backupRecord();
    if (b.dirty) return [];
    meta.set('backup', Object.assign({}, b, { dirty: true }));
    return [['meta', 'backup']];
  }
  function photoUrl(name) {
    if (!photos.has(name)) return 'photos/' + encodeURIComponent(name);
    if (!urls.has(name)) urls.set(name, URL.createObjectURL(photos.get(name)));
    return urls.get(name);
  }
  const put = (r, updated) => {
    recipes.set(r.id, { id: r.id, json: JSON.stringify(r), updated });
    return [['recipe', r.id]];
  };
  function keepPhoto(name, bytes) {
    photos.set(name, new Blob([bytes], { type: 'image/jpeg' }));
    fresh.set(name, bytes);
    return [['photo', name]];
  }

  // ---------- panels of our own, over the app ----------
  let shown = null;
  // buttons: [label, action, class]. A button that closes the panel does so before acting.
  function panel(title, body, buttons, cancel, onCancel) {
    if (shown) shown.cancel();
    const box = document.createElement('div');
    box.className = 'webpanel';
    box.innerHTML = '<div class="card" role="dialog" aria-modal="true"><h2></h2>' + body + '</div>';
    const card = box.firstChild;
    card.querySelector('h2').textContent = title;
    const it = {
      box,
      closed: false,
      close() { it.closed = true; box.remove(); if (shown === it) shown = null; },
      cancel() { it.close(); if (onCancel) onCancel(); }
    };
    const button = (label, action, cls) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = cls || '';
      b.addEventListener('click', () => action(it));
      card.appendChild(b);
    };
    (buttons || []).forEach((b) => button(b[0], b[1], b[2]));
    button(cancel || 'Cancel', () => it.cancel());
    document.body.appendChild(box);
    shown = it;
    return it;
  }

  function download(file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  // Sharing needs a fresh tap, so a file that took a moment to make gets its own button.
  function offer(title, hint, file, done) {
    const nav = root.navigator;
    const canShare = !!(nav.share && nav.canShare && nav.canShare({ files: [file] }));
    const save = (it) => { download(file); it.close(); if (done) done(); };
    const share = (it) => {
      nav.share({ files: [file] }).then(() => { it.close(); if (done) done(); }, (e) => {
        if (e && e.name === 'AbortError') return; // closed without choosing
        save(it);
      });
    };
    panel(title, '<p class="muted">' + esc(hint) + '</p>', [canShare ? ['Share or save', share, 'primary'] : ['Download', save, 'primary']], 'Close');
  }

  // ---------- files and pictures from the phone ----------
  let picker = null;
  function pickFile(accept, camera, use) {
    if (picker) picker.remove();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.id = 'picker';
    input.hidden = true;
    if (camera) input.setAttribute('capture', 'environment');
    input.addEventListener('change', () => { if (input.files && input.files[0]) use(input.files[0]); });
    document.body.appendChild(input);
    picker = input;
    input.click();
  }
  // Longest side 1600, the right way up, as JPEG: the same as the Android app keeps.
  async function shrink(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, LONGEST / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
      const c = canvas.getContext('2d');
      c.fillStyle = '#FFFFFF';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(img, 0, 0, canvas.width, canvas.height);
      const small = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
      canvas.width = 0;
      if (!small) throw new Error('No picture');
      return await small.arrayBuffer();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function addPhoto(camera) {
    pickFile('image/*', camera, (file) => {
      shrink(file).then((bytes) => {
        const name = uuid() + '.jpg';
        persist(keepPhoto(name, bytes));
        app().onPhoto(name);
      }).catch(() => say('Could not add that photo.'));
    });
  }

  // ---------- backup and recipe files (the rules are in data.js) ----------
  const photo = (name) => photos.get(name);

  async function makeBackup() {
    if (!recipes.size) { say('No recipes to back up yet.'); return; }
    const now = new Date();
    try {
      const zip = await Data.writeBackup(allRecipes(), allState(), photo, now);
      const file = new File([zip], Data.backupName(recipes.size, now), { type: 'application/zip' });
      offer('Your backup is ready', 'Tap Share or save, then “Save to Files”. A folder in iCloud Drive also keeps it safe if the phone is lost.', file, () => {
        meta.set('backup', { key: 'backup', lastAt: now.getTime(), last: Data.lastLabel(now), dirty: false });
        persist([['meta', 'backup']]);
        app().onBackup(info(), 'Backed up');
      });
    } catch (e) {
      say('Backup failed. Try again.');
    }
  }

  async function restore(file) {
    let message;
    try {
      const found = await Data.readBackup(file);
      const empty = recipes.size === 0;
      const changes = [];
      for (const [name, blob] of found.photos) {
        if (!photos.has(name)) changes.push(...keepPhoto(name, await blob.arrayBuffer())); // a photo here is never overwritten
      }
      let changed = 0;
      found.recipes.forEach((r) => {
        if (!Data.isNewer(r, recipes.get(r.id))) return;
        changes.push(...put(r, Number(r.updated) || 0));
        changed++;
      });
      if (empty && found.state) {
        ['settings', 'plan', 'shop'].forEach((key) => {
          if (!Data.isObject(found.state[key])) return;
          state.set(key, { key, json: JSON.stringify(found.state[key]) });
          changes.push(['state', key]);
        });
      }
      changes.push(...markDirty());
      await persist(changes);
      message = trouble || (changed === 0 ? 'Nothing new in that backup.' : 'Restored ' + changed + (changed === 1 ? ' recipe.' : ' recipes.'));
    } catch (e) {
      message = e instanceof Data.Problem ? e.message : 'Restore failed. Your current recipes were not removed.';
    }
    app().onRestored(message);
  }

  async function share(ids) {
    try {
      const zip = await Data.writeShared(allRecipes(), ids, photo, new Date());
      offer('Your recipe file is ready', 'Send it by Messages, Mail or AirDrop. It opens in MealPrepr on iPhone and Android with “Import”.',
        new File([zip], Data.RECIPES_NAME, { type: 'application/zip' }));
    } catch (e) {
      say('Could not make the recipe file.');
    }
  }

  function receive(file) {
    Data.readShared(file).then((found) => {
      const token = uuid();
      staged.set(token, found.photos);
      app().onImport({ token, recipes: found.recipes });
    }).catch((e) => say(e instanceof Data.Problem ? e.message : 'Could not open that file.'));
  }

  // Saves the recipes the owner accepted. Photos get new names, so no photo here is overwritten. A recipe is
  // only replaced when the owner chose that for it (_replace, with _keep: the photo it had).
  async function addShared(token, json) {
    const waiting = staged.get(token) || new Map();
    staged.delete(token);
    let added = 0;
    let replaced = 0;
    let message;
    const plain = (name) => typeof name === 'string' && /^[A-Za-z0-9_-]+\.jpg$/.test(name);
    try {
      for (const recipe of JSON.parse(json)) {
        const replace = recipe._replace === true;
        const keep = recipe._keep;
        delete recipe._replace;
        delete recipe._keep;
        if (typeof recipe.id !== 'string' || !recipe.id) throw new Error('No id');
        if (!replace && recipes.has(recipe.id)) recipe.id = uuid();
        const sent = recipe.photo;
        recipe.photo = null;
        let changes = [];
        if (plain(sent) && waiting.has(sent)) {
          try {
            const bytes = await shrink(waiting.get(sent)); // also checks it is a picture
            const name = uuid() + '.jpg';
            changes = keepPhoto(name, bytes);
            recipe.photo = name;
          } catch (e) { /* the recipe is still worth having without its photo */ }
        }
        if (replace && recipe.photo === null && plain(keep)) recipe.photo = keep;
        await persist(changes.concat(put(recipe, Date.now()), markDirty()));
        if (trouble) throw new Error(trouble);
        if (replace) replaced++; else added++;
      }
      message = (added ? 'Added ' + added + (added === 1 ? ' recipe.' : ' recipes.') : '') +
        (added && replaced ? ' ' : '') + (replaced ? 'Replaced ' + replaced + (replaced === 1 ? ' recipe.' : ' recipes.') : '');
    } catch (e) {
      message = added + replaced === 0 ? 'Could not save those recipes.' : 'Only ' + (added + replaced) + ' of the recipes could be saved.';
    }
    app().onImported(message);
  }

  // ---------- Claude and the clipboard ----------
  function copyPanel(text) {
    panel('Send to Claude', '<p>Copy the message, open the Claude app, paste it in and send.</p>', [['Copy message', (it) => {
      root.navigator.clipboard.writeText(text).then(() => { it.close(); say('Copied. Now paste it into Claude.'); }, () => {
        it.close();
        panel('Copy this message', '<textarea readonly rows="10"></textarea>', [], 'Close').box.querySelector('textarea').value = text;
      });
    }, 'primary']]);
  }
  function pasteBox() {
    return new Promise((done) => {
      const it = panel('Paste Claude’s reply', '<p class="muted">Press and hold in the box, then tap Paste.</p><textarea rows="8" aria-label="Claude’s reply"></textarea>',
        [['Use this', (p) => { const text = p.box.querySelector('textarea').value; p.close(); done(text); }, 'primary']], 'Cancel', () => done(null));
      it.box.querySelector('textarea').focus();
    });
  }

  // ---------- PDF ----------
  function print(title, html) {
    const waiting = panel('Making your PDF…', '<p class="muted">This takes a few seconds.</p>', [], 'Cancel');
    root.Pdf.make(html, title).then((pdf) => {
      if (waiting.closed) return;
      const safe = String(title).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'MealPrepr';
      offer('Your PDF is ready', 'Tap Share or save, then choose Print, Save to Files or send it to someone.', new File([pdf], safe + '.pdf', { type: 'application/pdf' }));
    }).catch(() => {
      if (waiting.closed) return;
      waiting.close();
      say('Could not make the PDF. Try again.');
    });
  }

  root.Android = {
    // what only the browser version has; app.js adjusts its words and buttons when this is present
    browser: { photoUrl },
    load: () => JSON.stringify({ recipes: allRecipes(), state: allState(), backup: info(), photoBase: '', version: root.MEALPREPR_VERSION || '' }),
    ready: () => {},
    saveRecipe(json) {
      try {
        const r = JSON.parse(json);
        if (typeof r.id !== 'string' || !r.id) return false;
        persist(put(r, Date.now()).concat(markDirty()));
        return true;
      } catch (e) {
        return false;
      }
    },
    addPicture(id, name) {
      const mine = recipes.get(id);
      if (!mine || !/^[A-Za-z0-9_-]+\.jpg$/.test(name)) return false;
      const r = JSON.parse(mine.json);
      if (r.photo) return false;
      r.photo = name;
      persist(put(r, mine.updated).concat(markDirty())); // keeps its date, so it does not count as an edit
      return true;
    },
    savePicture(data) {
      const start = 'data:image/jpeg;base64,';
      if (typeof data !== 'string' || data.indexOf(start) !== 0 || data.length > 2000000) return '';
      try {
        const binary = root.atob(data.slice(start.length));
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return '';
        const name = uuid() + '.jpg';
        persist(keepPhoto(name, bytes.buffer));
        return name;
      } catch (e) {
        return '';
      }
    },
    deleteRecipe(id) {
      recipes.delete(id);
      persist([['recipe', id]].concat(markDirty()));
    },
    setState(key, json) {
      state.set(key, { key, json });
      persist([['state', key]].concat(NOT_BACKED.indexOf(key) < 0 ? markDirty() : []));
    },
    setBars(top) {
      const tag = document.querySelector('meta[name="theme-color"]');
      if (tag) tag.setAttribute('content', top);
    },
    takePhoto: () => addPhoto(true),
    pickPhoto: () => addPhoto(false),
    shareToClaude(text) {
      const nav = root.navigator;
      if (!nav.share) { copyPanel(text); return; }
      nav.share({ text }).catch((e) => { if (!e || e.name !== 'AbortError') copyPanel(text); });
    },
    // Resolves to the text, or null if the owner changed their mind. The phone asks before it hands over the clipboard.
    readClipboard() {
      const clip = root.navigator.clipboard;
      if (!clip || !clip.readText) return pasteBox();
      let read;
      try { read = clip.readText(); } catch (e) { return pasteBox(); }
      return read.then((text) => text || pasteBox(), () => pasteBox());
    },
    openLink(address) {
      let url;
      try { url = new URL(String(address).trim()); } catch (e) { return; }
      if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname) return;
      root.open(url.href, '_blank', 'noopener,noreferrer');
    },
    printHtml: print,
    sharePdf: print, // the browser version's PDF is already a file to share
    shareCopy: makeBackup,
    restoreFile: () => pickFile('.zip,application/zip', false, restore),
    shareRecipes: (ids) => share(JSON.parse(ids)),
    importFile: () => pickFile('.zip,application/zip', false, receive),
    addShared,
    dropShared: (token) => { staged.delete(token); }
  };
  root.Bridge = { start, panel };
})(this);
