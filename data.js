// The browser version's copy of the rules in Backup.java and ShareFile.java: what goes into a backup and a shared
// recipe file, and what is accepted from one. Files must move both ways between this and the Android app, in every
// version (see the compatibility rule in README.md): change both together, and only ever add.
(function (root) {
  'use strict';
  const Zip = typeof require === 'function' ? require('./zip.js') : root.Zip;

  const FORMAT = 1;
  const APP = 'au.home.mealplanner';
  const LIST = 'recipes.json';
  const PHOTO = /^photos\/([A-Za-z0-9_-]+\.jpg)$/;
  const PRIVATE = ['id', 'updated', 'raw', 'photo']; // never shared; nor is any field whose name starts with "_"
  const MB = 1024 * 1024;
  const MAX_LIST = 5 * MB;
  const MAX_PHOTO = 10 * MB;
  const MAX_PHOTOS = 1000;
  const MAX_ALL = 300 * MB;
  const MAX_DATA = 100 * MB;
  const RECIPES_NAME = 'MealPrepr-recipes.zip';

  const TOO_LARGE = 'That file is too large to open.';
  // A file that cannot be used; the message is for the person holding the phone.
  class Problem extends Error {}

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const photoName = (r) => (typeof r.photo === 'string' && PHOTO.test('photos/' + r.photo) ? r.photo : '');
  const jpeg = (bytes) => new Blob([bytes], { type: 'image/jpeg' });
  const text = (bytes) => new TextDecoder().decode(bytes);
  const two = (n) => String(n).padStart(2, '0');

  // The same name the Android app gives the backups in its folder.
  const backupName = (count, d) => 'mealplanner-' + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + '-' +
    two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds()) + '-' + count + 'r.zip';
  const lastLabel = (d) => d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ', ' +
    (d.getHours() % 12 || 12) + ':' + two(d.getMinutes()) + (d.getHours() < 12 ? ' am' : ' pm');

  // The photos the recipes use, each once. photo(name) gives its Blob, or nothing if it is missing.
  function photoEntries(recipes, photo) {
    const done = new Set();
    const out = [];
    recipes.forEach((r) => {
      const name = photoName(r);
      if (!name || done.has(name) || !photo(name)) return;
      done.add(name);
      out.push({ name: 'photos/' + name, data: photo(name) });
    });
    return out;
  }

  // recipes carry their `updated` dates; state is { key: value }.
  function writeBackup(recipes, state, photo, now) {
    const data = { format: FORMAT, app: APP, exported: now.getTime(), recipes, state };
    return Zip.write([{ name: 'data.json', data: JSON.stringify(data) }].concat(photoEntries(recipes, photo)), now);
  }

  // Everything is read and checked before anything is changed. Resolves to { recipes, state, photos: Map }.
  async function readBackup(file) {
    const broken = 'Restore failed. Your current recipes were not removed.';
    try {
      let data = null;
      let shared = false;
      const photos = new Map();
      for (const entry of await Zip.read(file)) {
        if (entry.name === 'data.json') data = JSON.parse(text(await entry.read(MAX_DATA)));
        else {
          shared = shared || entry.name === LIST;
          const m = PHOTO.exec(entry.name);
          if (m) photos.set(m[1], jpeg(await entry.read(MAX_PHOTO * 4)));
        }
      }
      if (data === null) {
        throw new Problem(shared ? 'Those are shared recipes. Use Import recipes on the Recipes screen.' : 'That file is not a MealPrepr backup.');
      }
      if (!Array.isArray(data.recipes) || !data.recipes.every((r) => isObject(r) && typeof r.id === 'string' && r.id)) throw new Problem(broken);
      return { recipes: data.recipes, state: isObject(data.state) ? data.state : null, photos };
    } catch (e) {
      throw e instanceof Problem ? e : new Problem(broken);
    }
  }

  // Used by restore: adds missing recipes, takes newer versions, never deletes.
  const isNewer = (incoming, mine) => !mine || (Number(incoming.updated) || 0) > (Number(mine.updated) || 0);

  // The chosen recipes, with their photos: no ids, dictated words, plans or settings.
  function writeShared(recipes, ids, photo, now) {
    const wanted = new Set(ids);
    const chosen = recipes.filter((r) => wanted.has(r.id));
    const out = chosen.map((r) => {
      const copy = {};
      // everything else goes, including details added by a newer version
      Object.keys(r).forEach((k) => { if (PRIVATE.indexOf(k) < 0 && k.charAt(0) !== '_') Object.defineProperty(copy, k, { value: r[k], enumerable: true, writable: true, configurable: true }); });
      // lets the other phone recognise a later version of this recipe, even if it has been renamed
      if (!Object.prototype.hasOwnProperty.call(copy, 'shareId')) copy.shareId = r.id;
      const name = photoName(r);
      if (name && photo(name)) copy.photo = name;
      return copy;
    });
    return Zip.write([{ name: LIST, data: JSON.stringify({ format: FORMAT, kind: 'recipes', recipes: out }) }].concat(photoEntries(out, photo)), now);
  }

  // A file someone else made. Resolves to { recipes, photos: Map }.
  async function readShared(file) {
    try {
      let recipes = null;
      let backup = false;
      let total = 0;
      const photos = new Map();
      let count = 0;
      for (const entry of await Zip.read(file)) {
        const m = PHOTO.exec(entry.name);
        if (entry.name === LIST) {
          const bytes = await entry.read(MAX_LIST);
          total += bytes.length;
          try {
            recipes = JSON.parse(text(bytes)).recipes;
          } catch (e) { recipes = undefined; }
          if (!Array.isArray(recipes)) throw new Problem('That recipe file is damaged.');
        } else if (entry.name === 'data.json') {
          backup = true;
        } else if (m) {
          if (++count > MAX_PHOTOS) throw new Problem(TOO_LARGE);
          const bytes = await entry.read(MAX_PHOTO);
          total += bytes.length;
          photos.set(m[1], jpeg(bytes));
        }
        if (total > MAX_ALL) throw new Problem(TOO_LARGE);
      }
      if (recipes === null) {
        throw new Problem(backup ? 'That is a full backup. Use Settings, then Restore from a file.' : 'That file has no MealPrepr recipes.');
      }
      return { recipes, photos };
    } catch (e) {
      if (e instanceof Problem) throw e;
      throw new Problem(e instanceof Zip.TooLarge ? TOO_LARGE : 'Could not open that file.');
    }
  }

  const api = { PHOTO, RECIPES_NAME, Problem, backupName, lastLabel, writeBackup, readBackup, isNewer, writeShared, readShared, photoName, isObject };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Data = api;
})(this);
