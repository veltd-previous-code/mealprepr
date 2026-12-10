// Screens. Data lives in SQLite behind the `Android` bridge (see MainActivity.java).
(function () {
  'use strict';
  const L = window.Logic;
  const A = window.Android;
  const B = typeof A.browser === 'object' ? A.browser : null; // set only by the browser (iPhone) version, see web/bridge.js
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const look = () => Art.THEMES[settings.theme]; // colours of the chosen style
  const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

  let db, settings, plan, shop, draft;
  let finder; // recipes being asked of Claude: what was typed, and the reply waiting to be checked
  let view = 'plan';
  let recipeId = null;
  let viewServes = null; // people chosen on the recipe screen; null means as written
  let viewSlot = null; // set when the recipe was opened from a meal on the menu
  let filter = 'All';
  let main = ''; // main ingredient picked on the Recipes screen
  let search = '';
  let choosing = null; // the menu space a recipe is being chosen for
  let reveal = null; // timer while a new menu is sliding onto the screen
  let picked = new Set(); // recipes ticked for sharing
  let review = null; // received recipes waiting for a yes
  let waitingImport = null; // received while names still had to be sorted out
  let mustRename = null; // recipes sharing a name; this cannot be dismissed

  const noFinder = () => ({ open: false, text: '', asked: [], limit: 0, diet: [], found: null, unreadable: 0 });
  const keepFinder = () => keep('finder', finder);
  let surprise; // Surprise me: the choices, and ideas waiting to be added
  const noSurprise = () => ({ open: false, types: ['Dinner'], limitOn: true, limit: 10, asked: null, found: null, unreadable: 0, known: 0, other: 0, tooMany: 0 });
  const keepSurprise = () => keep('surprise', surprise);
  let surpriseSheet = false; // the pop-up on screen is Surprise me's
  let leftovers; // what is left over, what was asked, and recipes waiting to be ticked
  const noLeftovers = () => ({ open: false, text: '', max: 3, asked: null, found: null, own: [], none: false, unreadable: 0 });
  const keepLeftovers = () => keep('leftovers', leftovers);
  let pricing = { asked: null, result: null }; // Claude Desktop prices for the shopping list (developer setting)
  const keepPricing = () => keep('pricing', pricing);
  let smart = { asked: null, specials: {}, places: {}, notes: '' }; // the smart value menu: what was asked and the specials found, by recipe
  const keepSmart = () => keep('smart', smart);
  let devShown = false; // the developer settings section is open
  let leftoverSheet = false; // the pop-up on screen is Leftovers'
  let web; // a recipe being fetched from a web page: the address typed or shared, and the one sent to Claude
  const noWeb = () => ({ open: false, url: '', asked: '', problem: '' });
  const keepWeb = () => keep('web', web);
  let saving = false; // new recipes are being given their pictures
  let firstTheme = null; // theme picked on first start; a backup brought back straight afterwards keeps it
  function load() {
    db = JSON.parse(A.load());
    const s = db.state || {};
    settings = Object.assign({ household: 2, staples: L.DEFAULT_STAPLES.slice(), limitOn: false, limit: 10 }, s.settings);
    plan = Object.assign({ counts: { Breakfast: 0, Lunch: 0, Dinner: 5, Snacks: 0, Dessert: 0 }, slots: [] }, s.plan);
    shop = Object.assign({ made: false, slots: [], ticks: {}, extras: [] }, s.shop);
    draft = s.draft || null;
    finder = Object.assign(noFinder(), s.finder);
    surprise = Object.assign(noSurprise(), s.surprise);
    web = Object.assign(noWeb(), s.web);
    leftovers = Object.assign(noLeftovers(), s.leftovers);
    pricing = Object.assign({ asked: null, result: null }, s.pricing);
    smart = Object.assign({ asked: null, specials: {}, places: {}, notes: '' }, s.smart);
    db.recipes.sort((a, b) => a.name.localeCompare(b.name));
    applyTheme();
    setTimeout(fillPictures, 0); // every way of adding recipes ends up here
  }
  function applyTheme() {
    settings.theme = Art.themeId(settings.theme);
    document.documentElement.setAttribute('data-theme', settings.theme);
    $('#scene').innerHTML = Art.scene(settings.theme);
    A.setBars(look().top, look().dock);
  }
  const keep = (key, value) => A.setState(key, JSON.stringify(value));
  const recipe = (id) => db.recipes.find((r) => r.id === id);
  const photoUrl = (name) => (B ? B.photoUrl(name) : db.photoBase + encodeURIComponent(name));
  // Android hands over the clipboard at once. A browser asks first and answers later; null means never mind.
  function paste(use) {
    const got = A.readClipboard();
    if (got && typeof got.then === 'function') got.then((text) => { if (text !== null) use(text); });
    else use(got);
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t.timer);
    t.timer = setTimeout(() => { t.hidden = true; }, 3800);
  }

  // ---------- sheets (questions and PDF preview) ----------
  let sheetYes = null;
  function ask(title, body, yes, onYes) {
    sheetYes = onYes;
    surpriseSheet = leftoverSheet = false;
    const s = $('#sheet');
    s.className = 'ask';
    s.innerHTML = '<div class="card"><h2>' + esc(title) + '</h2>' + body + '<button class="primary" data-a="yes">' + esc(yes) + '</button><button data-a="closeSheet">Cancel</button></div>';
    s.hidden = false;
  }
  let printJob = null;
  function preview(title, html, label) {
    printJob = { title, html };
    const s = $('#sheet');
    s.className = '';
    s.innerHTML = '<div class="title">PDF preview: ' + label + '</div><div class="paper">' + html + '</div><button class="primary big" data-a="print">Save as PDF or print</button>' + (B ? '' : '<button class="big" data-a="sharePdf">Share PDF</button>') + '<button class="ghost" data-a="closeSheet">Close</button>';
    s.hidden = false;
    fitPreview();
  }
  // The preview is the printed content itself, shrunk to the width of the screen.
  function fitPreview() {
    const paper = $('#sheet .paper');
    paper.firstChild.style.zoom = Math.min(1, paper.clientWidth / paper.firstChild.offsetWidth);
  }
  let exportRun = 0; // closing the sheet or leaving the screen cancels a PDF still being prepared
  // Closing a review turns the received file away. Names that must change stay up until saved.
  function closeSheet() {
    if (mustRename) return;
    if (review) { A.dropShared(review.token); review = null; }
    if (surpriseSheet) {
      surpriseSheet = false;
      if (view !== 'surprise') { surprise.open = false; keepSurprise(); }
    }
    if (leftoverSheet) {
      leftoverSheet = false;
      if (view !== 'leftovers') { leftovers.open = false; keepLeftovers(); }
    }
    $('#sheet').hidden = true;
    sheetYes = null;
    exportRun++;
  }
  function choose(title, body) {
    const s = $('#sheet');
    s.className = 'ask';
    s.innerHTML = '<div class="card"><h2>' + esc(title) + '</h2>' + body + '<button data-a="closeSheet">Cancel</button></div>';
    s.hidden = false;
  }

  // ---------- received recipes and unique names ----------
  function sheetCard(inner) {
    surpriseSheet = leftoverSheet = false;
    const s = $('#sheet');
    s.className = 'ask';
    s.innerHTML = '<div class="card">' + inner + '</div>';
    s.hidden = false;
  }
  const rename = (label, value) => '<label class="renaming">' + esc(label) + '<input data-n maxlength="120" value="' + esc(value) + '"></label>';
  const listing = (title, rows) => (rows.length ? '<h3>' + esc(title) + '</h3>' + rows.map((r) => '<div class="line"><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>').join('') : '');
  const typedNames = () => Array.from(document.querySelectorAll('#sheet input[data-n]')).filter((el) => !el.closest('[hidden]'));
  // Returns the names typed on the sheet, or null (and marks them) if any is empty or taken.
  function newNames(used) {
    const inputs = typedNames();
    const names = inputs.map((i) => i.value.replace(/\s+/g, ' ').trim());
    const bad = L.badNames(names, used);
    inputs.forEach((el, i) => el.classList.toggle('bad', bad.indexOf(i) >= 0));
    if (!bad.length) return names;
    toast('Give each marked recipe a name that is not already used.');
    return null;
  }

  // One changed version of a recipe of mine: what differs, and what to do about it. Nothing changes unless chosen.
  function updateCard(u, i) {
    const d = u.diff;
    const points = (title, list) => (list && list.length ? '<h4>' + esc(title) + '</h4><ul>' + list.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
    const swap = (title, pair) => (pair ? '<p>' + esc(title + ': ' + pair[0] + ' → ' + pair[1]) + '</p>' : '');
    const details = swap('Name', d.name) + swap('Meal type', d.category) + swap('Serves', d.serves) +
      (d.ingredients ? points('Ingredients only in yours', d.ingredients.mine) + points('Ingredients only in theirs', d.ingredients.theirs) : '') +
      (d.steps ? (d.steps.mine.length || d.steps.theirs.length ? points('Steps only in yours', d.steps.mine) + points('Steps only in theirs', d.steps.theirs) : '<p>The steps are in a different order.</p>') : '');
    const options = [['keep', 'Keep mine'], ['replace', 'Replace mine']].concat(u.renamed ? [] : [['both', 'Keep both']]);
    return '<div class="update"><strong>' + esc(u.mine.name) + '</strong>' +
      '<p class="muted">Different: ' + esc(d.what.join(', ')) + '</p>' +
      '<details><summary>See the changes</summary>' + details + '</details>' +
      '<div class="chips">' + options.map((o) => '<button data-a="importPick" data-v="' + o[0] + '" data-i="' + i + '" class="' + (o[0] === 'keep' ? 'on' : '') + '" aria-pressed="' + (o[0] === 'keep') + '">' + o[1] + '</button>').join('') + '</div>' +
      (u.mine.photo && u.recipe.photo ? '<button class="check wide" data-a="importPicture" data-i="' + i + '" data-when="replace" aria-pressed="false" hidden><span class="box"></span>Keep my picture</button>' : '') +
      (u.renamed ? '' : '<div data-when="both" hidden>' + rename('Save theirs as:', u.name) + '</div>') + '</div>';
  }
  // The main button says what will happen.
  function countImport() {
    const picked = (what) => review.picks.filter((p) => p.what === what).length;
    const add = review.plan.add.length + picked('both');
    const swap = picked('replace');
    const recipes = (n) => n + (n === 1 ? ' recipe' : ' recipes');
    $('#sheet [data-a=acceptImport]').textContent = add && swap ? 'Add ' + add + ' and replace ' + swap : add ? 'Add ' + recipes(add) : swap ? 'Replace ' + recipes(swap) : 'Done';
  }

  function showImport(found) {
    closeSheet();
    const p = L.planImport(found.recipes, db.recipes);
    const any = p.add.length || p.updates.length;
    const clashes = p.add.filter((a) => a.clash);
    const body = (p.updates.length ? '<h3>Changed versions of yours</h3><p class="muted">Choose for each recipe.</p>' + p.updates.map(updateCard).join('') : '') +
      (clashes.length ? '<h3>' + (clashes.length === 1 ? 'Needs a new name' : 'Need new names') + '</h3>' + clashes.map((a) => rename('“' + a.recipe.name + '” is already used. Save this one as:', a.name)).join('') : '') +
      listing('New', p.add.filter((a) => !a.clash).map((a) => [a.name, a.recipe.category])) +
      listing('Already in your list, so ignored', p.skipped.map((x) => [x.name, L.nameKey(x.name) === L.nameKey(x.as) ? '' : 'as ' + x.as])) +
      (p.unreadable ? '<p class="muted">' + p.unreadable + (p.unreadable === 1 ? ' entry' : ' entries') + ' in the file could not be read.</p>' : '');
    if (any) review = { token: found.token, plan: p, picks: p.updates.map(() => ({ what: 'keep', picture: false })) };
    else A.dropShared(found.token);
    sheetCard('<h2>' + (any ? 'Shared recipes' : 'Nothing new to add') + '</h2><div class="picks review">' + body + '</div>' +
      (any ? '<button class="primary" data-a="acceptImport"></button><button data-a="closeSheet">Cancel</button>' : '<button class="primary" data-a="closeSheet">Close</button>'));
    if (any) countImport();
  }

  // Every recipe in the list needs its own name (older versions and restores could leave two alike).
  function checkNames() {
    const clashes = L.nameClashes(db.recipes);
    if (!clashes.length) return;
    closeSheet();
    mustRename = clashes;
    sheetCard('<h2>Same recipe names</h2><p class="muted">Each recipe needs its own name.</p><div class="picks review">' +
      clashes.map((c) => rename('Another recipe is called “' + c.recipe.name + '”. Rename this ' + c.recipe.category.toLowerCase() + ' one:', c.name)).join('') +
      '</div><button class="primary" data-a="saveNames">Save names</button>');
  }

  // ---------- shared pieces ----------
  const nav = (on) => '<nav>' + [['recipes', 'Recipes'], ['plan', 'Plan'], ['shop', 'Shopping'], ['settings', 'Settings']].map((n) => '<button data-a="go" data-v="' + n[0] + '" class="' + (on === n[0] ? 'on' : '') + '">' + n[1] + '</button>').join('') + '</nav>';
  const head = (title, sub) => '<div class="head"><h1>' + esc(title) + '</h1>' + (sub ? '<p class="muted">' + esc(sub) + '</p>' : '') + '</div>';
  const backLink = (to) => '<button class="link" data-a="go" data-v="' + to + '">Back</button>';
  const chips = (list, on, action) => '<div class="chips">' + list.map((c) => '<button data-a="' + action + '" data-v="' + c + '" class="' + (c === on ? 'on' : '') + '" aria-pressed="' + (c === on) + '">' + c + '</button>').join('') + '</div>';

  // ---------- servings ----------
  const MOST = 50;
  // A meal starts at the number its recipe is written for (menus made since 2.8 have plan.own); a number set for the whole
  // menu overrides that, and so does a number set on one meal. Menus made earlier keep using the household.
  // "People to serve" on the Plan screen is a switch (plan.peopleOn). Menus saved by 2.8, which had only the number, count as on when it was set.
  const peopleOn = () => (plan.peopleOn === undefined ? !!plan.people : plan.peopleOn === true);
  const people = () => plan.people || settings.household;
  const servesFor = (slot) => slot.serves || (plan.own && !peopleOn() ? (recipe(slot.id) && recipe(slot.id).serves) || settings.household : people());
  const change = (n, delta) => Math.max(1, Math.min(MOST, n + Number(delta)));
  const stepper = (n, action, what, index, least = 1, most = MOST) => {
    const button = (delta, sign, word) => '<button class="step" data-a="' + action + '" data-v="' + delta + '"' + (index === undefined ? '' : ' data-i="' + index + '"') +
      ' aria-label="' + word + ' ' + what + '"' + ((delta < 0 ? n <= least : n >= most) ? ' disabled' : '') + '>' + sign + '</button>';
    return button(-1, '−', 'Fewer') + '<div class="count lora" aria-live="polite">' + n + '</div>' + button(1, '+', 'More');
  };
  const redraw = () => { const y = $('.scroll').scrollTop; render(); $('.scroll').scrollTop = y; };
  const listSign = (l) => l.map((s) => s.id).sort().join();
  const hasMenu = () => plan.slots.length > 0; // spaces left empty still belong to the menu
  // The Plan tab shows the current menu; the counts screen is only for starting one.
  const planView = (to) => (to === 'plan' || to === 'menu' ? (hasMenu() ? 'menu' : 'plan') : to);
  const menuSlots = () => plan.slots.filter((s) => s.id).map((s) => ({ cat: s.cat, id: s.id, serves: servesFor(s) }));
  // Puts new meals or numbers into the shopping list. Anything now needed in a bigger amount is unticked.
  // The same recipe may be on the menu more than once, so people are added up for each recipe.
  const wanted = (slots) => slots.reduce((t, s) => { t[s.id] = (t[s.id] || 0) + (s.serves || settings.household); return t; }, {});
  function updateShop(slots) {
    const had = wanted(shop.slots);
    const now = wanted(slots);
    Object.keys(now).forEach((id) => {
      const r = recipe(id);
      if (r && had[id] && now[id] > had[id]) r.ingredients.forEach((i) => { delete shop.ticks[L.itemKey(i.name)]; });
    });
    shop.slots = slots;
    keep('shop', shop);
  }
  function setMealServes(slot, n) {
    slot.serves = n;
    keep('plan', plan);
    if (shop.made && listSign(menuSlots()) === listSign(shop.slots)) updateShop(menuSlots());
  }

  // ---------- screens ----------
  const screens = {};

  // The most meals of one type on a menu. Earlier versions allowed up to 14, so saved numbers are trimmed.
  const mostOf = (c) => (c === 'Snacks' ? 20 : 10);
  const countOf = (c) => Math.min(plan.counts[c] || 0, mostOf(c));
  const setCount = (c, n) => { plan.counts[c] = Math.max(0, Math.min(mostOf(c), n)); keep('plan', plan); redraw(); };

  // On every page of the Plan tab.
  const newMenuButton = (cls) => '<button' + (cls ? ' class="' + cls + '"' : '') + ' data-a="newMenu">Start a new menu</button>';

  screens.plan = () => {
    let total = 0;
    const rows = L.PLAN_CATS.map((c) => {
      const all = db.recipes.filter((r) => r.category === c);
      const have = all.filter(L.plannable).length;
      const off = all.length - have; // ticked out of meal plans
      const n = countOf(c);
      total += Math.min(n, have);
      return '<div class="card item"><div class="bar" style="background:' + look().colors[c] + '"></div><div class="grow"><strong>' + c + '</strong><p class="muted">' + have + (have === 1 ? ' recipe' : ' recipes') + (off ? ', ' + off + ' left out' : '') + '</p></div>' +
        '<button class="step" data-a="less" data-v="' + c + '" aria-label="Fewer ' + c + '"' + (n ? '' : ' disabled') + '>−</button><div class="count lora" aria-live="polite">' + n + '</div>' +
        '<button class="step" data-a="more" data-v="' + c + '" aria-label="More ' + c + '"' + (n < mostOf(c) ? '' : ' disabled') + '>+</button></div>';
    }).join('');
    return head('What’s on?', 'Choose how many of each: up to 10, or 20 snacks.') + '<div class="scroll">' + newMenuButton() + '<div class="card item"><div class="grow"><strong>People to serve</strong><p class="muted">' + (peopleOn() ? 'Every meal is set to the number below.' : 'Each meal starts at the number its recipe is written for.') + ' You can change any meal later.</p></div><button class="small' + (peopleOn() ? ' primary' : '') + '" role="switch" aria-checked="' + peopleOn() + '" aria-label="Same number of people for every meal" data-a="planPeopleOn">' + (peopleOn() ? 'On' : 'Off') + '</button></div>' +
      (peopleOn() ? '<div class="card item"><strong class="grow">Number of people</strong>' + stepper(people(), 'planPeople', 'people') + '</div>' : '') + rows +
      (B ? (db.backup.due ? '<button class="dashed" data-a="go" data-v="settings">Back up your recipes</button>' : '')
        : db.backup.folder ? '' : '<button class="dashed" data-a="go" data-v="settings">Set up recipe backup</button>') +
      '<p class="muted center">Cocktails live in Recipes and aren’t planned.</p></div>' +
      '<div class="foot">' + (dev().on ? '<button class="option" data-a="smartStart"' + (total ? '' : ' disabled') + '>Make me a smart value menu<small>Take advantage of store specials to create a value menu</small></button>' : '') + '<button class="primary big" data-a="makeMenu"' + (total ? '' : ' disabled') + '>' + (db.recipes.length ? 'Make me a menu' : 'Add recipes first') + '</button></div>' + nav('plan');
  };

  // ---------- the menu ----------
  // Until it is accepted (or while a space is empty) meals can be removed, refilled and replaced.
  // Menus saved by earlier versions have no `accepted`, and count as accepted.
  const meals = () => plan.slots.filter((s) => recipe(s.id));
  const reviewing = () => plan.accepted === false || meals().length < plan.slots.length;
  function mealCard(s, i, open) {
    const r = recipe(s.id);
    const top = '<small style="color:' + look().ink[s.cat] + ';font-weight:700">' + s.cat + '</small>';
    const button = (action, label) => '<button class="small" data-a="' + action + '" data-v="' + i + '"' + (r ? ' aria-label="' + label + ' ' + esc(r.name) + '"' : '') + '>' + label + '</button>';
    if (!r) return '<div class="card meal empty" data-slot="' + i + '"><div>' + top + '<div class="muted">Empty space</div></div><button class="dashed" data-a="choose" data-v="' + i + '">Choose a recipe</button></div>';
    const sp = (smart.specials && smart.specials[r.id]) || [];
    const onSpecial = sp.length ? '<div class="special"><small>On special: ' + sp.map((x) => esc(L.specialText(x))).join('; ') + '</small></div>' : '';
    return '<div class="card meal" data-slot="' + i + '"><div class="row"><div class="grow" data-a="openMeal" data-v="' + i + '">' + top + '<div><strong>' + esc(r.name) + '</strong></div>' + onSpecial + '</div>' +
      (open ? button('removeMeal', 'Remove') : '') + '</div>' +
      '<div class="row"><span class="grow muted">' + (open ? 'People' : 'People to serve') + '</span>' + stepper(servesFor(s), 'mealPeople', 'people for ' + esc(r.name), i) + (open ? button('choose', 'Replace') : '') + '</div></div>';
  }
  screens.menu = () => {
    const open = reviewing();
    const gaps = plan.slots.length - meals().length;
    // breakfast arrives first and moves down as the others come in, so the list reads from the last type to the first
    const cards = plan.slots.map((s, i) => mealCard(s, i, open)).reverse().join('');
    const sub = reveal ? 'Making your menu…' : !open ? 'Menu set. Ready to print or shop.' :
      gaps ? gaps + (gaps === 1 ? ' empty space.' : ' empty spaces.') + ' Refill, or choose your own.' : 'Happy with it? Accept, or change any meal.';
    const foot = reveal ? '<p class="muted center skip">Tap to show it all</p>' : open ?
      '<div class="row"><button class="grow big" data-a="refill"' + (gaps ? '' : ' disabled') + '>Refill</button><button class="grow big primary" data-a="accept"' + (meals().length ? '' : ' disabled') + '>Accept menu</button></div>' :
      '<button class="big" data-a="exportMenu">Export to PDF</button><button class="primary big" data-a="makeList">Make shopping list</button>';
    return head('Your menu', sub) + '<div class="scroll"><div class="row">' + (open ? '' : '<button class="grow" data-a="changeMenu">Change menu</button>') +
      newMenuButton('grow') + '</div>' + cards + '</div><div class="foot">' + foot + '</div>' + nav('plan');
  };

  // A new menu slides on one meal at a time from the right, then moves down to make room for the next.
  const SHIFT = 180;
  const SLIDE = 300;
  const PAUSE = 120;
  const calm = () => !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slideIn = (card, pace) => card.animate([{ transform: 'translateX(110%)' }, { transform: 'none' }], { duration: SLIDE * (pace || 1), easing: 'cubic-bezier(.2,.8,.3,1)' });
  function startReveal() {
    if (calm()) return;
    reveal = true;
    render();
    const cards = Array.from(document.querySelectorAll('.meal')).reverse(); // first meal type first
    cards.forEach((c) => { c.hidden = true; });
    const pace = Math.max(0.3, Math.min(1, 10 / cards.length)); // long menus arrive faster
    const next = (n) => {
      if (n === cards.length) { endReveal(); return; }
      const earlier = cards.slice(0, n);
      const from = earlier.map((c) => c.getBoundingClientRect().top);
      cards[n].hidden = false;
      cards[n].style.visibility = 'hidden';
      earlier.forEach((c, i) => c.animate([{ transform: 'translateY(' + (from[i] - c.getBoundingClientRect().top) + 'px)' }, { transform: 'none' }], { duration: SHIFT * pace, easing: 'ease-in-out' }));
      reveal = setTimeout(() => {
        cards[n].style.visibility = '';
        slideIn(cards[n], pace);
        reveal = setTimeout(() => next(n + 1), (SLIDE + PAUSE) * pace);
      }, n ? SHIFT * pace : 0);
    };
    next(0);
  }
  function endReveal() {
    clearTimeout(reveal);
    reveal = null;
    render();
  }
  // Meals taken off while this menu is being planned. Refill uses them only when nothing else is free.
  const passed = () => (Array.isArray(plan.passed) ? plan.passed : []);
  function changeSlot(slot, id) {
    if (slot.id && slot.id !== id) plan.passed = passed().filter((x) => x !== slot.id).concat(slot.id);
    slot.id = id;
    if (plan.own) delete slot.serves; // the new recipe starts at its own number of people
    delete slot.locked; // a choice made by an earlier version's Lock button
    plan.accepted = false;
    keep('plan', plan);
  }

  // Choosing a recipe by hand. Any recipe may go in, including one already on the menu, and one ticked out of
  // meal plans: the tick only stops it being picked at random.
  function choices() {
    const q = choosing.search.trim().toLowerCase();
    const list = db.recipes.filter((r) => r.category !== 'Cocktails' && (choosing.cat === 'All' || r.category === choosing.cat) &&
      (!q || r.name.toLowerCase().indexOf(q) >= 0));
    if (!list.length) return '<p class="muted">No matching recipes.</p>';
    return list.map((r) => {
      const times = plan.slots.filter((s) => s.id === r.id).length;
      return '<button class="shop pickable" data-a="pickRecipe" data-v="' + esc(r.id) + '"><span class="grow">' + esc(r.name) + '</span><small>' +
        (times ? 'On menu' + (times > 1 ? ' ×' + times : '') : r.category + (L.plannable(r) ? '' : ', by hand only')) + '</small></button>';
    }).join('');
  }
  screens.choose = () => {
    const slot = plan.slots[choosing.slot];
    const r = recipe(slot.id);
    return '<div class="head">' + backLink('menu') + '<h1>Choose a recipe</h1><p class="muted">' + esc(r ? 'In place of ' + r.name : 'For an empty ' + slot.cat + ' space') + '</p></div>' +
      '<div class="scroll">' + newMenuButton() + '<input data-f="find" placeholder="Search recipes" aria-label="Search recipes" value="' + esc(choosing.search) + '">' +
      chips(L.PLAN_CATS.concat('All'), choosing.cat, 'chooseCat') + '<div id="choices">' + choices() + '</div></div>' + nav('plan');
  };

  // ---------- menu and recipes PDF ----------
  const cookKey = (slot) => slot.id + '|' + servesFor(slot);
  // One recipe as the PDF wants it. A single recipe and the menu's recipes are laid out the same way.
  const printed = (r, serves, cat, key) => ({ key, cat, name: r.name, serves, photo: r.photo ? photoUrl(r.photo) : null, steps: r.steps, note: asWritten(r, serves),
    ingredients: r.ingredients.map((i) => [i.name, amount(r, i, serves)]) });
  const mealPage = (slot) => printed(recipe(slot.id), servesFor(slot), slot.cat, cookKey(slot));
  const exportBook = (title, slots, parts) => makePdf(title, slots.map(mealPage), parts);
  function makePdf(title, meals, parts) {
    closeSheet();
    const run = exportRun;
    toast('Preparing the PDF…');
    // The recipe card unless Settings asks for text only.
    Book.build(meals, Object.assign({ plain: settings.plainPdf === true }, parts)).then((book) => {
      if (run !== exportRun) return;
      $('#toast').hidden = true;
      preview(title, book.html, book.pages + (book.pages === 1 ? ' A4 page' : ' A4 pages'));
    }).catch(() => toast('Could not make the PDF.'));
  }

  function shopItems() { return L.shoppingItems(shop.slots, db.recipes, settings.household, settings.staples); }
  const shopRow = (key, name, qty, removable) => '<div class="row"><button class="shop' + (shop.ticks[key] ? ' on' : '') + '" data-a="tick" data-v="' + esc(key) + '" aria-pressed="' + !!shop.ticks[key] + '"><span class="tick"></span><span class="grow">' + esc(name) + '</span><small>' + esc(qty) + '</small></button>' +
    (removable ? '<button class="step" data-a="removeExtra" data-v="' + esc(key) + '" aria-label="Remove ' + esc(name) + '">×</button>' : '') + '</div>';
  // A staple is taken to be in the pantry (ticked) until the owner unticks it, which puts it on the list.
  // Those unticked are kept in `shop.need`; `shop.ticks` still means "ticked off the list".
  const needed = (key) => !!(shop.need && shop.need[key] === true);
  const haveRow = (i) => '<div class="row"><button class="shop check have' + (needed(i.key) ? '' : ' on') + '" role="checkbox" aria-checked="' + !needed(i.key) + '" data-a="have" data-v="' + esc(i.key) + '"><span class="box"></span><span class="grow">' + esc(i.name) + '</span><small>' + esc(i.qty) + '</small></button></div>';
  screens.shop = () => {
    const items = shopItems();
    const buy = L.toBuy(items, shop.need);
    const staples = items.filter((i) => i.staple);
    const total = buy.length + shop.extras.length;
    const ticked = buy.filter((i) => shop.ticks[i.key]).length + shop.extras.filter((e) => shop.ticks[e.id]).length;
    const group = (title, kind, rows, note) => rows.length ? '<h2 class="group" style="color:var(--group-' + kind + ')">' + title + '</h2>' + (note ? '<p class="muted under">' + note + '</p>' : '') + rows.join('') : '';
    let body = L.AISLES.map((a) => group(a, 'aisle', buy.filter((i) => i.aisle === a).map((i) => shopRow(i.key, i.name, i.qty)))).join('');
    body += group('Check you have', 'staple', staples.map(haveRow), 'Untick anything you don’t have – I’ll add them to the shopping list');
    body += group('Added by you', 'added', shop.extras.map((e) => shopRow(e.id, e.name, e.qty, true)));
    const sub = total ? ticked + ' of ' + total + ' ticked. Tick what you already have.' : staples.length ? 'Nothing to buy so far.' : 'Accept a menu, then tap “Make shopping list”.';
    return head('Shopping list', sub) +
      '<div class="scroll">' + body + '<button class="dashed" data-a="addItem">Add other items to your shopping list</button></div><div class="foot">' + (dev().on && total ? '<button class="big" data-a="priceStart">Generate price and product list</button>' + (pricing.result ? '<button class="ghost" data-a="priceOpen">Open the last priced list</button>' : '') : '') + '<button class="primary big" data-a="shopPdf"' + (total ? '' : ' disabled') + '>Export to PDF</button></div>' + nav('shop');
  };

  // ---------- priced list (Claude Desktop developer setting) ----------
  const pricedPlan = () => {
    const r = pricing.result;
    return r && L.planShopping(r.items, L.fitPacks(r.items, r.lines), r.stores, r.saving);
  };
  const productLine = (r) => (r.packs > 1 ? r.packs + ' × ' : '') + L.productText(r);
  const today = () => new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' });
  const storePlace = (store) => { const r = pricing.result; return (r && r.places && r.places[store]) || (store + ' ' + dev().suburb + ' ' + dev().postcode); };
  screens.priced = () => {
    const r = pricing.result;
    const plan2 = pricedPlan();
    if (!plan2) return head('Priced list') + '<div class="scroll"><p class="muted">Nothing priced yet.</p></div><div class="foot"><button class="primary big" data-a="go" data-v="shop">Back to shopping list</button></div>' + nav('shop');
    const total = plan2.sections.reduce((t, x) => t + x.total, 0);
    let why;
    if (r.stores.length === 1) why = 'Priced at ' + r.stores[0] + '.';
    else if (plan2.split) why = 'Shopping at both stores saves ' + L.money(plan2.gain) + ' compared with ' + plan2.best + ' alone, which is at least your ' + L.money(plan2.saving) + ' limit.';
    else why = 'Going to both stores would save ' + L.money(plan2.gain) + ', under your ' + L.money(plan2.saving) + ' limit. Everything is at ' + plan2.best + ', the cheapest overall.';
    const body = plan2.sections.map((sec) => '<h2 class="group">' + esc(storePlace(sec.store)) + ' <small>' + L.money(sec.total) + '</small></h2>' + sec.aisles.map((a) => '<h3>' + esc(a.name) + '</h3>' +
      a.lines.map((l) => '<div class="line"><span>' + esc(productLine(l)) + (l.special ? ' (special)' : '') + '</span><span>' + L.money(l.cost) + '</span></div>').join('')).join('')).join('');
    return head('Priced list', 'Total ' + L.money(total) + ' for ' + plan2.sections.reduce((t, x) => t + x.count, 0) + ' items. ' + why) + '<div class="scroll">' + body +
      '<div class="line total"><span>Total</span><span>' + L.money(total) + '</span></div>' +
      (plan2.unpriced.length ? '<h3>' + (plan2.missingAt ? 'Not sold at ' + esc(plan2.missingAt) + ' (or not found)' : 'Not found in these stores') + '</h3><p class="muted">' + esc(plan2.unpriced.join(', ')) + '</p>' : '') +
      (r.notes ? '<p class="muted">' + esc(r.notes) + '</p>' : '') + '</div>' +
      '<div class="foot"><button class="primary big" data-a="pricedPdf">Export to PDF</button><button data-a="priceStart">Price the list again</button><button class="ghost" data-a="go" data-v="shop">Back to shopping list</button></div>' + nav('shop');
  };

  function cards() {
    const q = search.trim().toLowerCase();
    const list = db.recipes.filter((r) => (filter === 'All' || r.category === filter) && (!main || L.mainsOf(r).indexOf(main) >= 0) && (!q || (r.name + ' ' + r.ingredients.map((i) => i.name).join(' ')).toLowerCase().indexOf(q) >= 0));
    if (!list.length) return '<p class="muted">' + (db.recipes.length ? 'No matching recipes.' : 'No recipes yet. Add your first one below.') + '</p>';
    return '<div class="grid">' + list.map((r) => '<button class="tile" data-a="open" data-v="' + esc(r.id) + '"><div class="pic" style="background:' + look().colors[r.category] + '">' + (r.photo ? '<img alt="" src="' + photoUrl(r.photo) + '">' : Art.icon(r.category, settings.theme)) + '</div><div class="words">' + esc(r.name) + '<small>' + r.category + '</small></div></button>').join('') + '</div>';
  }
  // Recipes with a chosen main ingredient. Only those in the list are offered, with how many there are.
  function mainPicker() {
    const counts = {};
    db.recipes.filter((r) => filter === 'All' || r.category === filter).forEach((r) => { L.mainsOf(r).forEach((m) => { counts[m] = (counts[m] || 0) + 1; }); });
    const offered = L.MAIN_NAMES.filter((m) => counts[m] || m === main);
    return '<label class="row mainpick">Main ingredient<select data-f="main"><option value="">Any</option>' +
      offered.map((m) => '<option value="' + m + '"' + (m === main ? ' selected' : '') + '>' + m + ' (' + (counts[m] || 0) + ')</option>').join('') + '</select></label>';
  }

  const findButton = (action, name, about, found) => '<button class="option" ' + action + '>' + name + '<small>' + about + '</small>' +
    (found && found.length ? '<small>' + found.length + ' waiting to check</small>' : '') + '</button>';
  const waiting = () => [finder.found, surprise.found, hasLeftovers() ? [1] : null].reduce((t, f) => t + (f && f.length ? 1 : 0), 0);
  screens.recipes = () => head('Recipes') +
    '<div class="scroll"><input data-f="search" placeholder="Search recipes" aria-label="Search recipes" value="' + esc(search) + '">' + chips(['All'].concat(L.CATS), filter, 'filter') + mainPicker() +
    (filter === 'Cocktails' ? '<p class="muted">Cocktails are never planned or added to shopping lists.</p>' : '') + '<div id="cards">' + cards() + '</div></div>' +
    '<div class="foot tight"><button class="primary big" data-a="newRecipe">Add a recipe' + (waiting() ? ' <small>(' + waiting() + ' waiting to check)</small>' : '') + '</button>' +
    '<div class="duo"><button data-a="openShare"' + (db.recipes.length ? '' : ' disabled') + '>Share</button><button data-a="importFile">Import</button></div></div>' + nav('recipes');

  screens.share = () => {
    const n = db.recipes.filter((r) => picked.has(r.id)).length;
    const all = n === db.recipes.length;
    return '<div class="head">' + backLink('recipes') + '<h1>Share recipes</h1><p class="muted">Tick the ones to send.</p></div><div class="scroll">' +
      '<button data-a="pickAll">' + (all ? 'Clear all' : 'Select all') + '</button>' +
      db.recipes.map((r) => '<button class="shop choose' + (picked.has(r.id) ? ' on' : '') + '" data-a="pickShare" data-v="' + esc(r.id) + '" aria-pressed="' + picked.has(r.id) + '"><span class="tick"></span><span class="grow">' + esc(r.name) + '</span><small>' + r.category + '</small></button>').join('') +
      '</div><div class="foot"><button class="primary big" data-a="sendShare"' + (n ? '' : ' disabled') + '>' + (n ? 'Share ' + n + (n === 1 ? ' recipe' : ' recipes') : 'Share recipes') + '</button></div>' + nav('recipes');
  };

  // ---------- dietary needs: ticked in either finder or Leftovers, and kept for all until unticked ----------
  const dietNow = () => L.cleanDiet(settings.diet);
  const dietChoices = () => '<div class="diet" role="group" aria-label="Dietary needs"><strong>Dietary needs</strong><div class="ticks">' + L.DIETS.map((d) => {
    const on = dietNow().indexOf(d.id) >= 0;
    return '<button class="check' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-a="diet" data-v="' + d.id + '"><span class="box"></span>' + d.name + '</button>';
  }).join('') + '</div></div>';
  const dietNames = (diet) => L.DIETS.filter((d) => L.cleanDiet(diet).indexOf(d.id) >= 0).map((d) => d.name).join(', ');
  const dietNote = (diet) => (L.cleanDiet(diet).length ? '<p class="muted">Asked for: ' + dietNames(diet) + '. The app only checks ingredient names, so read product labels too, especially for allergies.</p>' : '');
  const dietFlag = (f, diet) => {
    const p = L.dietProblems(f.recipe, diet);
    return p ? '<div class="flag">May not be ' + p.needs.join(' or ') + '. Check: ' + esc(p.items.join(', ')) + '.</div>' : '';
  };
  // A recipe's source. Any web address in it opens in the phone's browser.
  const sourceLine = (source) => '<p class="muted source">Source: ' + L.sourceParts(source).map((p) => (p.url ?
    '<span class="web" role="link" tabindex="0" data-a="openLink" data-v="' + esc(p.url) + '">' + esc(p.text) + '</span>' : esc(p.text))).join(' ') + '</p>';

  // ---------- recipes from Claude: name meals, send, paste the reply, check, save ----------
  const MOST_MEALS = 10;
  function finderForm() {
    return '<div class="head">' + backLink('recipes') + '<h1>Recipe wizard</h1><p class="muted">Claude finds a recipe for each meal you name.</p></div><div class="scroll">' +
      '<label for="meals">Meals, one per line</label><textarea id="meals" data-f="meals" placeholder="Chicken parmigiana&#10;Pumpkin soup">' + esc(finder.text) + '</textarea>' +
      '<div class="card"><div class="row"><strong class="grow">Limit ingredients</strong><button class="small' + (settings.limitOn ? ' primary' : '') + '" role="switch" aria-checked="' + !!settings.limitOn + '" aria-label="Limit ingredients" data-a="limitOn">' + (settings.limitOn ? 'On' : 'Off') + '</button></div>' +
      (settings.limitOn ? '<div class="row"><span class="grow muted">This many or fewer</span>' + stepper(settings.limit, 'limit', 'ingredients') + '</div>' : '') + '</div>' +
      '<div class="card">' + dietChoices() + '</div>' +
      '<div class="card"><ol><li>Tap Send to Claude. Turn on web search there so sources can be checked.</li><li>Copy Claude’s reply.</li><li>Come back and tap Paste reply.</li></ol></div></div>' +
      '<div class="foot pair" style="flex-direction:row"><button class="grow big primary" data-a="askClaude">Send to Claude</button><button class="grow big" data-a="pasteFound">Paste reply</button></div>' + nav('recipes');
  }
  const isOver = (f) => finder.limit > 0 && L.ingredientCount(f.recipe) > finder.limit;
  // ---------- menu pictures ----------
  // How a found recipe is shown and saved: a cocktail is one drink, also when its meal type is changed here.
  const asSaved = (f) => L.oneDrink(f.recipe);
  const scaledNote = (was) => 'Changed from ' + was + ' serves to 1. Check any amounts in the method.';
  const picture = (f) => '<div class="art" aria-hidden="true">' + Plates.draw(f.recipe, f.art) + '</div>';
  // The picture as a JPEG, the same kind of file as a dish photo. '' if it could not be drawn.
  const drawPicture = (f) => new Promise((done) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 900;
          canvas.height = 480;
          canvas.getContext('2d').drawImage(img, 0, 0, 900, 480);
          done(canvas.toDataURL('image/jpeg', 0.9));
        } catch (e) { done(''); }
      };
      img.onerror = () => done('');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Plates.draw(f.recipe, f.art, 900));
    } catch (e) { done(''); }
  });
  // Any recipe without a photo (typed in, dictated, imported or from an earlier version) is given a picture, one at
  // a time. A photo is never replaced, and the recipe keeps its date, so this does not count as an edit.
  let filling = false;
  const unpictured = new Set(); // could not be drawn or kept; tried again next time the app starts
  function fillPictures() {
    if (filling || typeof A.addPicture !== 'function') return;
    let added = false;
    const next = () => {
      const r = db.recipes.find((x) => !x.photo && !unpictured.has(x.id));
      if (!r) {
        filling = false;
        if (added && view === 'recipes') $('#cards').innerHTML = cards();
        return;
      }
      drawPicture({ recipe: r }).then((data) => {
        const photo = (data && A.savePicture(data)) || null;
        const now = recipe(r.id);
        if (!photo || !A.addPicture(r.id, photo)) unpictured.add(r.id);
        else if (now) {
          now.photo = photo;
          added = true;
          if (view === 'recipe' && recipeId === r.id) redraw();
        }
        next();
      }).catch(() => { unpictured.add(r.id); next(); });
    };
    filling = true;
    next();
  }
  // Saves found recipes one at a time, each with its picture. `each` runs after every one saved;
  // `done` is told how many were. A recipe whose picture fails is saved without one.
  function saveNew(list, each, done) {
    saving = true;
    let n = 0;
    let ended = false;
    const end = () => { if (ended) return; ended = true; saving = false; done(n); };
    const next = () => {
      if (n === list.length) { end(); return; }
      const f = list[n];
      drawPicture(f).then((data) => {
        const photo = (data && A.savePicture(data)) || null;
        if (!A.saveRecipe(JSON.stringify(Object.assign({}, asSaved(f), { id: newId(), name: f.name, photo, raw: '' })))) { end(); return; }
        n++;
        each(f);
        next();
      }).catch(end);
    };
    next();
  }
  const artNames = () => ({ layouts: Plates.LAYOUT_IDS.map((id) => id + ' (' + Plates.layoutName(id).toLowerCase() + ')'), items: Plates.INGREDIENT_IDS });
  // The part of a found recipe's card that both finders share.
  const foundWords = (f, unnamed) => {
    const r = asSaved(f);
    const count = L.ingredientCount(r);
    return '<div>' + (unnamed ? '' : '<strong>' + esc(r.name) + '</strong>') + '<p class="muted">Serves ' + r.serves + '. ' + count + (count === 1 ? ' ingredient.' : ' ingredients.') + '</p>' +
      (r.serves !== f.recipe.serves ? '<p class="muted">' + scaledNote(f.recipe.serves) + '</p>' : '') +
      (f.note ? '<p class="muted">Claude: ' + esc(f.note) + '</p>' : '') +
      (r.source ? sourceLine(r.source) : '<p class="muted source">No source given, so treat it as unchecked.</p>') + '</div>';
  };
  const fullRecipe = (f) => (f.show ? '<div><h3>Ingredients</h3>' + ingredientRows(asSaved(f), asSaved(f).serves) + method(f.recipe) + '</div>' : '');
  const overFlag = (f, limit) => '<div class="flag">Over your limit: ' + L.ingredientCount(f.recipe) + ' ingredients (limit ' + limit + ')</div>';

  function foundCard(f, i) {
    const r = f.recipe;
    const toggle = (action, label) => '<button class="small" data-a="' + action + '" data-v="' + i + '" aria-label="' + label + ' ' + esc(f.name) + '">' + label + '</button>';
    if (f.removed) return '<div class="card found off"><div class="row"><span class="grow muted">' + esc(f.name) + ' (removed)</span>' + toggle('keepFound', 'Keep') + '</div></div>';
    const doubt = dietFlag(f, finder.diet);
    return '<div class="card found' + (isOver(f) || doubt ? ' over' : '') + '">' + picture(f) + (isOver(f) ? overFlag(f, finder.limit) : '') + doubt + foundWords(f) +
      (f.clash ? '<label class="renaming">That name is already used. Save as:<input data-f="foundName" data-i="' + i + '" maxlength="120" value="' + esc(f.name) + '"></label>' : '') +
      '<label class="row">Meal type<select data-f="foundCat" data-i="' + i + '">' + L.CATS.map((c) => '<option' + (c === r.category ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>' +
      fullRecipe(f) +
      '<div class="row"><button class="grow small" data-a="showFound" data-v="' + i + '" aria-expanded="' + !!f.show + '">' + (f.show ? 'Hide recipe' : 'See recipe') + '</button>' + toggle('dropFound', 'Remove') + '</div></div>';
  }
  function finderReview() {
    const kept = finder.found.filter((f) => !f.removed);
    const over = finder.found.filter(isOver).length;
    const missing = L.unanswered(finder.asked, finder.found);
    return '<div class="head"><div class="row between">' + backLink('recipes') + '<button class="link strong" data-a="dropAll">Start over</button></div><h1>Check the recipes</h1><p class="muted">Remove any you don’t want to save.</p></div><div class="scroll">' + dietNote(finder.diet) +
      (over ? '<div class="flag">' + over + ' of ' + finder.found.length + (over === 1 ? ' is' : ' are') + ' over your ' + finder.limit + '-ingredient limit.</div>' : '') +
      (missing.length ? '<div class="flag">No recipe came back for: ' + esc(missing.join(', ')) + '.</div>' : '') +
      (finder.unreadable ? '<p class="muted">Part of the reply could not be read.</p>' : '') +
      finder.found.map(foundCard).join('') + '</div><div class="foot"><button class="primary big" data-a="saveFound"' + (kept.length ? '' : ' disabled') + '>' +
      (kept.length ? 'Save ' + kept.length + (kept.length === 1 ? ' recipe' : ' recipes') : 'Nothing to save') + '</button></div>' + nav('recipes');
  }
  screens.finder = () => (finder.found ? finderReview() : finderForm());

  // ---------- a recipe from a web page: give the address, send, paste the reply, then check and save as usual ----------
  screens.web = () => '<div class="head">' + backLink('recipes') + '<h1>From the web</h1><p class="muted">Claude turns a web page into a recipe.</p></div><div class="scroll">' +
    '<label for="url">Web address of the recipe</label><input id="url" type="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" data-f="url" placeholder="https://" value="' + esc(web.url) + '">' +
    (web.problem ? '<div class="flag" role="alert">Claude couldn’t use that page: ' + esc(web.problem) + ' Try another address, or copy the recipe’s text and use “Add my own recipe”.</div>' : '') +
    '<div class="card"><ol><li>Tap Send to Claude. If you see a web search switch there, turn it on.</li><li>Copy Claude’s reply.</li><li>Come back and tap Paste reply.</li></ol></div></div>' +
    '<div class="foot pair" style="flex-direction:row"><button class="grow big primary" data-a="askWeb">Send to Claude</button><button class="grow big" data-a="pasteWeb">Paste reply</button></div>' + nav('recipes');

  // ---------- Surprise me: choose in a pop-up, send to Claude, paste the reply, delete any, add the rest ----------
  const sheetHead = (title) => '<div class="row between"><h2>' + title + '</h2><button class="close" data-a="closeSheet" aria-label="Close">×</button></div>';
  function ideasFor() {
    const drinks = surprise.types.indexOf('Cocktails') >= 0;
    if (drinks && surprise.types.length === 1) return L.IDEAS + ' ideas, each for one drink.';
    return L.IDEAS + ' ideas for each type, for ' + settings.household + (settings.household === 1 ? ' person' : ' people') + '.' + (drinks ? ' Cocktails are for one.' : '');
  }
  function showSurprise() {
    surprise.open = true;
    keepSurprise();
    let body;
    if (surprise.asked) {
      body = '<ol><li>In Claude, turn on web search so sources can be checked.</li><li>Copy Claude’s reply.</li><li>Come back and tap Paste reply.</li></ol>' +
        '<p class="muted">Asked for ' + L.IDEAS + ' each of: ' + surprise.asked.types.join(' and ') + (surprise.asked.limit ? ', ' + surprise.asked.limit + ' ingredients or fewer' : '') + '.' +
        (L.cleanDiet(surprise.asked.diet).length ? ' ' + dietNames(surprise.asked.diet) + '.' : '') + '</p>' +
        '<button class="primary big" data-a="pasteSurprise">Paste reply</button><button data-a="sendSurprise">Send to Claude again</button><button data-a="surpriseChange">Change choices</button>';
    } else {
      body = '<p class="muted">Meal types: choose up to ' + L.MOST_TYPES + '.</p>' +
        '<div class="chips">' + L.CATS.map((c) => { const on = surprise.types.indexOf(c) >= 0; return '<button data-a="surpriseType" data-v="' + c + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + c + '</button>'; }).join('') + '</div>' +
        '<div class="row"><strong class="grow">Limit ingredients</strong><button class="small' + (surprise.limitOn ? ' primary' : '') + '" role="switch" aria-checked="' + !!surprise.limitOn + '" aria-label="Limit ingredients" data-a="surpriseLimitOn">' + (surprise.limitOn ? 'On' : 'Off') + '</button></div>' +
        (surprise.limitOn ? '<div class="row"><span class="grow muted">Maximum number of ingredients</span>' + stepper(surprise.limit, 'surpriseLimit', 'ingredients') + '</div>' : '') + dietChoices() +
        '<p class="muted">' + ideasFor() + '</p>' +
        '<button class="primary big find" data-a="sendSurprise"' + (surprise.types.length ? '' : ' disabled') + '>Find me something delicious</button>';
    }
    sheetCard(sheetHead('Surprise me') + body);
    surpriseSheet = true;
  }
  const ideaOver = (f) => !!surprise.asked && surprise.asked.limit > 0 && L.ingredientCount(f.recipe) > surprise.asked.limit;
  function ideaCard(f, i) {
    const toggle = (action, label) => '<button class="small" data-a="' + action + '" data-v="' + i + '" aria-label="' + label + ' ' + esc(f.name) + '">' + label + '</button>';
    if (f.removed) return '<div class="card found off"><div class="row"><span class="grow muted">' + esc(f.name) + ' (deleted)</span>' + toggle('keepIdea', 'Undo') + '</div></div>';
    const doubt = dietFlag(f, surprise.asked && surprise.asked.diet);
    return '<div class="card found' + (ideaOver(f) || doubt ? ' over' : '') + '">' + picture(f) + (ideaOver(f) ? overFlag(f, surprise.asked.limit) : '') + doubt + foundWords(f) + fullRecipe(f) +
      '<div class="row"><button class="grow small" data-a="showIdea" data-v="' + i + '" aria-expanded="' + !!f.show + '">' + (f.show ? 'Hide recipe' : 'See recipe') + '</button>' + toggle('dropIdea', 'Delete') + '</div></div>';
  }
  screens.surprise = () => {
    const found = surprise.found || [];
    const types = surprise.asked ? surprise.asked.types : [];
    const kept = found.filter((f) => !f.removed);
    const groups = types.map((t) => {
      const cards = found.map((f, i) => (f.recipe.category === t ? ideaCard(f, i) : '')).join('');
      const got = found.filter((f) => f.recipe.category === t).length;
      return '<h2 class="group">' + t + '</h2>' + (got < L.IDEAS && !surprise.partSaved ? '<p class="muted">' + (got ? 'Only ' + got + ' new ' + (got === 1 ? 'idea' : 'ideas') + ' came back.' : 'No new ideas came back.') + '</p>' : '') + cards;
    }).join('');
    const leftOut = surprise.known + surprise.other;
    return '<div class="head"><div class="row between"><button class="link" data-a="leaveSurprise">Close</button><button class="link strong" data-a="surpriseAgain">Start over</button></div><h1>Surprise me</h1><p class="muted">Delete any you don’t want.</p></div><div class="scroll">' + dietNote(surprise.asked && surprise.asked.diet) +
      (surprise.known ? '<p class="muted">Left out ' + surprise.known + ' you already have.</p>' : '') +
      (surprise.other ? '<p class="muted">Left out ' + surprise.other + ' of a meal type you did not choose.</p>' : '') +
      (surprise.tooMany ? '<p class="muted">Left out ' + surprise.tooMany + ' that used more than ' + surprise.asked.limit + ' ingredients.</p>' : '') +
      (surprise.unreadable ? '<p class="muted">Part of the reply could not be read.</p>' : '') + (leftOut && !found.length ? '<p class="muted">Tap Start over to ask again.</p>' : '') + groups + '</div>' +
      '<div class="foot"><button class="primary big" data-a="addIdeas"' + (kept.length ? '' : ' disabled') + '>Add recipes</button></div>' + nav('recipes');
  };

  // ---------- Leftovers: say what is left over, send to Claude, paste the reply, tick recipes and save them ----------
  const hasLeftovers = () => !!((leftovers.found && leftovers.found.length) || (leftovers.own && leftovers.own.some((o) => recipe(o.id))));
  function showLeftovers() {
    const card = leftoverSheet && $('#sheet .card');
    const y = card ? card.scrollTop : 0;
    leftovers.open = true;
    keepLeftovers();
    let body;
    if (leftovers.asked) {
      const max = leftovers.asked.max;
      body = '<ol><li>In Claude, turn on web search so sources can be checked.</li><li>Copy Claude’s reply.</li><li>Come back and tap Paste reply.</li></ol>' +
        '<p class="muted">Asked for recipes needing ' + (max ? 'up to ' + max + ' extra ' + (max === 1 ? 'ingredient' : 'ingredients') : 'no extra ingredients') + '.' +
        (L.cleanDiet(leftovers.asked.diet).length ? ' ' + dietNames(leftovers.asked.diet) + '.' : '') + '</p>' +
        '<button class="primary big" data-a="pasteLeftovers">Paste reply</button><button data-a="sendLeftovers">Send to Claude again</button><button data-a="leftoverChange">Change choices</button>';
    } else {
      body = '<p>Tell me about some ingredients you have left over and I’ll try to find a recipe for you.</p>' +
        (leftovers.none ? '<div class="flag" role="alert">No recipe found. ' + (leftovers.max < L.MOST_EXTRAS ? 'Try increasing the number of extra ingredients to buy.' : 'Try adding more of your leftover ingredients.') + '</div>' : '') +
        '<label for="have">Your leftover ingredients</label><textarea id="have" data-f="have" maxlength="1000" placeholder="Cooked chicken, half a pumpkin, cream">' + esc(leftovers.text) + '</textarea>' +
        '<div><strong>Number of extra ingredients to buy</strong><p class="muted">Set the maximum number of extra ingredients needed for a recipe suggestion. Pantry staples aren’t counted.</p></div>' +
        '<div class="row amount">' + stepper(leftovers.max, 'leftoverMax', 'extra ingredients', undefined, 0, L.MOST_EXTRAS) + '</div>' + dietChoices() +
        '<button class="primary big find" data-a="sendLeftovers"' + (leftovers.text.trim() ? '' : ' disabled') + '>Find me a recipe</button>' +
        '<button data-a="ownLeftovers"' + (leftovers.text.trim() ? '' : ' disabled') + '>Search my recipes only<small>No Claude needed</small></button>';
    }
    sheetCard(sheetHead('Leftovers') + body);
    $('#sheet').classList.add('top'); // keeps the typing box clear of the keyboard
    $('#sheet .card').scrollTop = y;
    leftoverSheet = true;
  }
  // what has to be bought for a recipe, one ingredient to a line with its amount
  function extraList(f, names) {
    if (!names.length) return '<div class="extras"><h3>No extra ingredients to buy</h3></div>';
    const r = asSaved(f);
    return '<div class="extras"><h3>Extra ingredients to buy (' + names.length + ')</h3>' + names.map((name) => {
      const lines = r.ingredients.filter((x) => L.itemKey(x.name) === L.itemKey(name));
      return '<div class="line"><span>' + esc(lines.length ? lines[0].name : name) + '</span><span>' + esc(lines.map((x) => amount(r, x, r.serves)).join(' + ')) + '</span></div>';
    }).join('') + '</div>';
  }
  function leftoverCard(f, i) {
    const max = leftovers.asked ? leftovers.asked.max : leftovers.max;
    const extras = Array.isArray(f.extras) ? f.extras : [];
    const over = extras.length > max;
    const doubt = dietFlag(f, leftovers.asked && leftovers.asked.diet);
    return '<div class="card found' + (over || doubt ? ' over' : '') + '">' +
      '<button class="check wide keeper' + (f.ticked ? ' on' : '') + '" role="checkbox" aria-checked="' + !!f.ticked + '" data-a="tickLeftover" data-v="' + i + '"><span class="box"></span><strong class="grow">' + esc(f.name) + '</strong></button>' +
      extraList(f, extras) + (over ? '<div class="flag">May need more than your ' + max + ' extra ' + (max === 1 ? 'ingredient' : 'ingredients') + '.</div>' : '') + doubt + picture(f) +
      (f.clash ? '<p class="muted">You already have a recipe with this name, so a number is added.</p>' : '') + foundWords(f, true) + fullRecipe(f) +
      '<button class="small" data-a="showLeftover" data-v="' + i + '" aria-expanded="' + !!f.show + '" aria-label="' + (f.show ? 'Hide recipe' : 'See recipe') + ' ' + esc(f.name) + '">' + (f.show ? 'Hide recipe' : 'See recipe') + '</button></div>';
  }
  // a recipe already saved that uses up the leftovers
  function ownCard(o) {
    const r = recipe(o.id);
    if (!r) return '';
    const names = o.extras || [];
    const extras = names.length ? '<div class="extras"><h3>Extra ingredients to buy (' + names.length + ')</h3>' + names.map((name) => {
      const lines = r.ingredients.filter((x) => L.itemKey(x.name) === L.itemKey(name));
      return '<div class="line"><span>' + esc(lines.length ? lines[0].name : name) + '</span><span>' + esc(lines.map((x) => amount(r, x, r.serves)).join(' + ')) + '</span></div>';
    }).join('') + '</div>' : '<div class="extras"><h3>No extra ingredients to buy</h3></div>';
    return '<div class="card found"><div class="row"><strong class="grow">' + esc(r.name) + '</strong><small class="muted">' + esc(r.category) + '</small></div>' +
      '<p class="muted">Uses: ' + esc((o.uses || []).join(', ')) + '</p>' + extras +
      '<button class="small" data-a="open" data-v="' + esc(r.id) + '" aria-label="Open ' + esc(r.name) + '">Open recipe</button></div>';
  }
  screens.leftovers = () => {
    const found = leftovers.found || [];
    const own = (leftovers.own || []).filter((o) => recipe(o.id));
    return '<div class="head"><div class="row between"><button class="link" data-a="leaveLeftovers">Close</button><button class="link strong" data-a="leftoversAgain">Start over</button></div><h1>Leftovers</h1><p class="muted">' + (found.length ? 'Tick the new recipes you want to keep.' : 'Your recipes that use up your leftovers.') + '</p></div><div class="scroll">' +
      dietNote(leftovers.asked && leftovers.asked.diet) +
      (own.length ? '<h2 class="group">From your recipes</h2>' + own.map(ownCard).join('') : '') +
      (found.length ? '<h2 class="group">New ideas</h2><p class="muted">Extras are worked out from the ingredient names, so check them against what you have.</p>' : '') +
      (leftovers.unreadable ? '<p class="muted">Part of the reply could not be read.</p>' : '') + found.map(leftoverCard).join('') + '</div>' +
      (found.length ? '<div class="foot"><button class="primary big" data-a="saveLeftovers"' + (found.some((f) => f.ticked) ? '' : ' disabled') + '>Save recipes</button></div>' : '') + nav('recipes');
  };

  const amount = (r, i, serves) => L.formatQty(L.scaleQty(i.qty, i.unit, r.serves, serves), i.unit) || 'to taste';
  const ingredientRows = (r, serves) => r.ingredients.map((i) => '<div class="line"><span>' + esc(i.name) + '</span><span>' + esc(amount(r, i, serves)) + '</span></div>').join('');
  const method = (r) => r.steps.length ? '<h3>Method</h3><ol>' + r.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>' : '';
  const mealOpen = () => (viewSlot !== null && plan.slots[viewSlot] && plan.slots[viewSlot].id === recipeId ? plan.slots[viewSlot] : null);
  const shownServes = (r) => (mealOpen() ? servesFor(mealOpen()) : viewServes || r.serves);
  const asWritten = (r, serves) => (serves !== r.serves && r.steps.length ? 'Any amounts in the method are as written, for ' + r.serves + '.' : '');
  screens.recipe = () => {
    const r = recipe(recipeId);
    if (!r) return screens.recipes();
    const serves = shownServes(r);
    return '<div class="head">' + backLink(mealOpen() ? 'menu' : 'recipes') + '<h1>' + esc(r.name) + '</h1><p class="muted">' + r.category + '. Written for ' + r.serves + '.</p></div><div class="scroll">' +
      (r.photo ? '<img class="photo" alt="Finished dish" src="' + photoUrl(r.photo) + '">' : '') +
      '<div class="card item"><div class="grow"><strong>People to serve</strong>' + (mealOpen() ? '<p class="muted">For this meal on your menu</p>' : '') + '</div>' + stepper(serves, 'recipePeople', 'people') + '</div>' +
      (r.category === 'Cocktails' ? '' : '<div class="card"><button class="check wide' + (L.plannable(r) ? '' : ' on') + '" role="checkbox" aria-checked="' + !L.plannable(r) + '" data-a="noPlan"><span class="box"></span>Don’t add this to my meal plans</button></div>') +
      '<div class="card" style="display:block"><h3 style="margin-top:0">Ingredients</h3>' + ingredientRows(r, serves) + method(r) +
      (asWritten(r, serves) ? '<p class="muted">' + asWritten(r, serves) + '</p>' : '') +
      (typeof r.source === 'string' && r.source ? sourceLine(r.source) : '') + '</div></div>' +
      '<div class="foot" style="flex-direction:row"><button class="grow big" data-a="edit">Edit</button><button class="grow big primary" style="flex:2" data-a="recipePdf">Export to PDF</button></div>';
  };

  // Add and edit
  const blank = () => ({ open: true, step: 'capture', id: null, category: 'Dinner', text: '', photo: null, name: '', serves: settings.household, ingText: '', stepsText: '', aisles: {} });
  const saveDraft = () => keep('draft', draft);
  const draftServes = () => Math.max(1, Math.min(MOST, Math.round(Number(draft.serves)) || settings.household));
  const photoBlock = () => (draft.photo ? '<img class="photo" alt="Finished dish" src="' + photoUrl(draft.photo) + '">' : '') +
    '<div class="row"><button class="grow dashed" data-a="takePhoto">Take photo</button><button class="grow dashed" data-a="pickPhoto">Choose photo</button></div>' +
    (draft.photo ? '<button class="link" data-a="removePhoto">Remove photo</button>' : '');
  // ---------- checking an edited recipe with Claude: send, paste the reply, accept or keep your own ----------
  const asTyped = () => JSON.stringify([draft.name, draft.ingText, draft.stepsText, draftServes(), draft.category]);
  // a check only counts while the recipe is still as it was sent
  const checking = () => (draft && draft.id && draft.check && draft.check.sent === asTyped() ? draft.check : null);
  const bullets = (list) => '<ul>' + list.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const adviceCard = (list) => (list && list.length ? '<div class="card advice"><h3>Claude suggests you check</h3>' + bullets(list) + '</div>' : '');
  const side = (cls, title, list) => (list.length ? '<div class="' + cls + '"><strong>' + title + '</strong>' + bullets(list) + '</div>' : '');
  const changeCard = (title, was, now) => (was.length || now.length ? '<div class="card change"><h3>' + title + '</h3>' + side('was', 'Yours', was) + side('now', 'Claude’s', now) + '</div>' : '');
  function checkScreen(check) {
    const top = '<div class="head"><div class="row between"><button class="link" data-a="closeCheck">Back</button></div><h1>Check with Claude</h1><p class="muted">' + esc(draft.name) + '</p></div>';
    const got = check.reply;
    if (!got) {
      return top + '<div class="scroll"><div class="card"><ol><li>Copy Claude’s reply.</li><li>Come back and tap Paste reply.</li><li>Look over any changes. Nothing changes unless you accept it.</li></ol></div></div>' +
        '<div class="foot pair" style="flex-direction:row"><button class="grow big" data-a="resendCheck">Send again</button><button class="grow big primary" data-a="pasteCheck">Paste reply</button></div>';
    }
    const c = L.compareCheck(draft, got, draft.aisles);
    if (!c.changed) {
      return top + '<div class="scroll"><div class="card"><h2>Nothing to change</h2><p>Claude’s check suggests no changes to this recipe.</p></div>' + adviceCard(got.check) + '</div>' +
        '<div class="foot"><button class="primary big" data-a="keepMine">Back to my recipe</button></div>';
    }
    return top + '<div class="scroll"><p class="muted">Compare the amounts before you accept.</p>' +
      (c.count.was !== c.count.now ? '<div class="flag" role="alert">The ingredient count changes from ' + c.count.was + ' to ' + c.count.now + '. Check nothing is added or lost.</div>' : '') +
      (got.changes.length ? '<div class="card advice"><h3>What Claude says it changed</h3>' + bullets(got.changes) + '</div>' : '') +
      (c.name ? changeCard('Name', [c.name.was], [c.name.now]) : '') +
      changeCard('Ingredients', c.ingredients.was, c.ingredients.now) +
      changeCard('Method', c.steps.was, c.steps.now) +
      (c.moves.length ? '<div class="card change"><h3>Shopping list aisle</h3>' + bullets(c.moves.map((m) => m.name + ': ' + m.from + ' to ' + m.to)) + '</div>' : '') +
      adviceCard(got.check) + '</div>' +
      '<div class="foot pair" style="flex-direction:row"><button class="grow big" data-a="keepMine">Keep mine</button><button class="grow big primary" data-a="useCheck">Use changes</button></div>';
  }
  // back to the edit screen, keeping anything Claude asked the owner to look at
  function endCheck() {
    if (draft.check && draft.check.reply) draft.advice = draft.check.reply.check;
    delete draft.check;
    saveDraft();
    render();
  }

  screens.add = () => {
    if (checking()) return checkScreen(checking());
    const top = '<div class="head"><div class="row between"><button class="link" data-a="leaveAdd">Back</button><button class="link strong" data-a="discard">' + (draft.id ? 'Discard changes' : 'Start over') + '</button></div><h1>' + (draft.id ? 'Edit recipe' : draft.step === 'capture' ? 'New recipe' : 'Check and save') + '</h1></div>';
    const from = draft.source ? '<div class="card"><p class="muted">Check this against the web page before saving.</p>' +
      (draft.scaled > 1 ? '<p class="muted">' + scaledNote(Number(draft.scaled)) + '</p>' : '') +
      (draft.note ? '<p class="muted">Claude: ' + esc(draft.note) + '</p>' : '') + sourceLine(draft.source) + '</div>' : '';
    if (draft.step === 'capture') {
      return top + '<div class="scroll">' + chips(L.CATS, draft.category, 'draftCat') +
        (B ? '<p class="muted">To speak: tap in the box below, then the microphone on your keyboard.</p>'
          : '<button class="mic" data-a="speak" aria-label="Dictate recipe">' + Art.mic + '</button><p class="muted center">Tap to speak. Tap again to add more.</p>') +
        '<label for="words">Your words</label><textarea id="words" data-f="text" placeholder="Name, ingredients, then method. Speak or type.">' + esc(draft.text) + '</textarea>' + photoBlock() +
        '<button class="link strong" data-a="manual">Fill in the fields myself instead</button></div>' +
        '<div class="foot pair" style="flex-direction:row"><button class="grow big primary" data-a="send">Send to Claude</button><button class="grow big" data-a="paste">Paste reply</button></div>';
    }
    return top + '<div class="scroll">' + from + (draft.id ? adviceCard(draft.advice) : '') + '<label for="name">Name</label><input id="name" data-f="name" value="' + esc(draft.name) + '">' + chips(L.CATS, draft.category, 'draftCat') +
      '<div class="card item"><div class="grow"><strong>Servings</strong><p class="muted">What the amounts below make</p></div>' + stepper(draftServes(), 'draftPeople', 'servings') + '</div>' +
      '<label for="ing">Ingredients, one per line</label><textarea id="ing" data-f="ingText" style="min-height:190px" placeholder="150 g arborio rice">' + esc(draft.ingText) + '</textarea>' +
      '<label for="steps">Method, one step per line</label><textarea id="steps" data-f="stepsText" style="min-height:190px">' + esc(draft.stepsText) + '</textarea>' + photoBlock() +
      (draft.id ? '<button class="link danger" data-a="remove">Delete this recipe</button>' : '') + '</div>' +
      (draft.id ? '<div class="foot pair" style="flex-direction:row"><button class="grow big" data-a="checkRecipe">Check with Claude</button><button class="grow big primary" data-a="save">Save recipe</button></div>'
        : '<div class="foot"><button class="primary big" data-a="save">Save recipe</button></div>');
  };

  const themeChoices = (action, chosen) => '<div class="card" role="radiogroup" aria-label="Theme" style="padding:0;border:0;gap:8px">' +
    Object.keys(Art.THEMES).map((id) => {
      const t = Art.THEMES[id];
      const on = id === settings.theme;
      return '<button class="style-choice' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-a="' + action + '" data-v="' + id + '"><span class="swatch">' +
        t.swatch.map((colour) => '<i style="background:' + colour + '"></i>').join('') + '</span><span class="grow">' + t.name + '<br><small>' + (on ? chosen : t.about) + '</small></span></button>';
    }).join('') + '</div>';
  const stylePicker = () => '<div class="card"><h2>Theme</h2>' + themeChoices('theme', 'In use') + '</div>';

  const exportPicker = () => {
    const on = settings.plainPdf === true;
    return '<div class="card"><button class="check wide two' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-a="plainPdf"><span class="box"></span>' +
      '<span class="grow">Text only recipe exports<small class="muted">No fancy colours or graphics</small></span></button></div>';
  };

  const lastBackup = (b) => '<div style="color:var(--ok)">' + esc(b.last ? 'Last backup: ' + b.last : 'No backup yet') + '</div>' +
    (b.error ? '<div style="color:var(--bad)">' + esc(b.error) + '</div>' : '');
  const folderBackup = (b) => '<p class="muted">Saves automatically after changes, outside the app. Pick or create a folder such as Documents / MealPrepr. If you already use Documents / MealPlanner, keep it.</p>' +
    '<div>Folder: <strong>' + esc(b.folder || 'not chosen') + '</strong></div>' + lastBackup(b) +
      '<button class="' + (b.folder ? '' : 'primary') + '" data-a="folder">' + (b.folder ? 'Change folder' : 'Choose backup folder') + '</button>' +
      (b.folder ? '<button class="primary" data-a="backup">Back up now</button><button data-a="restoreLatest">Restore latest from folder</button>' : '') +
    '<button data-a="restoreFile">Restore from a file</button><button data-a="share">Share a copy off this phone</button>';
  const fileBackup = (b) => '<p class="muted">Your recipes are kept only on this phone, and are not saved anywhere else by themselves. Save a backup after adding recipes. Removing the app from your Home Screen can delete its recipes.</p>' +
    lastBackup(b) + '<button class="primary" data-a="share">Save a backup</button><button data-a="restoreFile">Restore from a file</button>';

  const dev = () => L.cleanDev(settings.dev);
  function devSection() {
    const d = dev();
    let out = '<button class="option" data-a="devOpen" aria-expanded="' + devShown + '">Developer settings<small>' + (d.on ? 'Claude Desktop is on' : 'Claude Desktop is off') + '</small></button>';
    if (!devShown) return out;
    out += '<div class="card"><div class="row"><strong class="grow">Claude Desktop enabled</strong><button class="small' + (d.on ? ' primary' : '') + '" role="switch" aria-checked="' + d.on + '" aria-label="Claude Desktop enabled" data-a="devOn">' + (d.on ? 'On' : 'Off') + '</button></div>' +
      '<p class="muted">Enable this developer feature only if you have Claude Desktop running. This feature enables shopping list pricing and shopping cart population.</p></div>';
    if (!d.on) return out;
    out += '<div class="card"><label for="devPostcode">Australian postcode</label><input id="devPostcode" data-f="devPostcode" inputmode="numeric" maxlength="4" autocomplete="off" value="' + esc(d.postcode) + '">' +
      '<label for="devSuburb">Suburb</label><input id="devSuburb" data-f="devSuburb" maxlength="40" autocomplete="off" value="' + esc(d.suburb) + '"></div>' +
      '<div class="card"><strong>Which stores do you want to price check with?</strong>' + L.PRICE_STORES.map((n) => {
        const on = d.stores.indexOf(n) >= 0;
        return '<div class="row"><button class="check' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" data-a="devStore" data-v="' + n + '"><span class="box"></span><span class="grow">' + n + '</span></button></div>';
      }).join('') + '</div>' +
      '<div class="card"><label for="devNotes">Optional grocery shopping instructions</label><p class="muted" id="devNotesNote">Type your shopping instructions/preferences if you have any. E.g. only select free-range eggs.</p><textarea id="devNotes" data-f="devNotes" maxlength="600" aria-describedby="devNotesNote">' + esc(d.notes) + '</textarea></div>' +
      '<div class="card"><label for="devSaving">Savings value worth going to multiple stores for ($)</label><input id="devSaving" data-f="devSaving" inputmode="decimal" autocomplete="off" value="' + esc(d.saving) + '"></div>';
    return out;
  }
  screens.settings = () => {
    const b = db.backup;
    return head('Settings') + '<div class="scroll">' + stylePicker() + exportPicker() + '<div class="card"><h2>Recipe backup</h2>' + (B ? fileBackup(b) : folderBackup(b)) + '</div>' +
      '<div class="card item"><strong class="grow">Household size</strong>' + stepper(settings.household, 'people', 'people') + '</div>' +
      '<div class="card"><label for="staples">Pantry staples, separated by commas</label><p class="muted" id="staplesNote">Special versions of these in a recipe (such as white pepper when pepper is listed) may not show up on your shopping list. Check the “Check you have” section before you shop.</p><textarea id="staples" data-f="staples" aria-describedby="staplesNote">' + esc(settings.staples.join(', ')) + '</textarea></div>' +
      devSection() +
      '<p class="muted center">Version ' + esc(db.version) + (B ? ' for iPhone' : '') + '</p></div>' + nav('settings');
  };

  function render() {
    document.documentElement.setAttribute('data-view', view);
    $('#app').innerHTML = screens[view]();
  }
  function go(to) {
    clearTimeout(reveal);
    reveal = null;
    view = planView(to);
    if (finder.open !== (view === 'finder')) { finder.open = view === 'finder'; keepFinder(); }
    if (surprise.open !== (view === 'surprise')) { surprise.open = view === 'surprise'; keepSurprise(); }
    if (web.open !== (view === 'web')) { web.open = view === 'web'; keepWeb(); }
    if (leftovers.open !== (view === 'leftovers')) { leftovers.open = view === 'leftovers'; keepLeftovers(); }
    closeSheet();
    render();
  }

  function leaveAdd() {
    const wasEdit = draft && draft.id;
    if (wasEdit) recipeId = wasEdit;
    if (draft) { draft.open = false; saveDraft(); }
    go(wasEdit ? 'recipe' : 'recipes');
  }

  function showSaved(n, word) {
    load();
    filter = 'All';
    search = '';
    main = '';
    go('recipes');
    toast(word + ' ' + n + (n === 1 ? ' recipe.' : ' recipes.'));
  }

  const actions = {
    go: (v) => go(v),
    none: () => {},
    yes: () => { const f = sheetYes; const s = $('#sheet'); const values = Array.from(s.querySelectorAll('input')).map((i) => i.value); closeSheet(); if (f) f(values); },
    closeSheet,
    claudeTold: () => { settings.claudeTold = true; keep('settings', settings); closeSheet(); offerBackup(); },
    sharePdf: () => A.sharePdf(printJob.title, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="print.css"><body>' + printJob.html + '</body>'),
    print: () => A.printHtml(printJob.title, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="print.css"><body>' + printJob.html + '</body>'),
    less: (c) => setCount(c, countOf(c) - 1),
    more: (c) => setCount(c, countOf(c) + 1),
    makeMenu: () => {
      L.PLAN_CATS.forEach((c) => { plan.counts[c] = countOf(c); });
      const short = L.PLAN_CATS.filter((c) => (plan.counts[c] || 0) > db.recipes.filter((r) => r.category === c && L.plannable(r)).length);
      plan.slots = L.fillSlots(L.makeSlots(plan.counts, plan.slots, db.recipes), db.recipes);
      plan.own = true;
      plan.accepted = false;
      delete plan.passed;
      keep('plan', plan);
      go('menu');
      startReveal();
      if (short.length) toast('Not enough recipes for ' + short.join(', ') + ', so fewer meals there.');
    },
    removeMeal: (i) => {
      const slot = plan.slots[i];
      slot.was = slot.id; // so Refill tries something else first
      changeSlot(slot, null);
      redraw();
    },
    refill: () => {
      const before = plan.slots.map((s) => s.id);
      const off = passed().concat(plan.slots.map((s) => s.was).filter(Boolean));
      plan.slots = L.fillSlots(plan.slots, db.recipes, passed());
      plan.accepted = false;
      keep('plan', plan);
      redraw();
      const fresh = plan.slots.filter((s, i) => s.id !== before[i]);
      if (!calm()) plan.slots.forEach((s, i) => { if (s.id !== before[i]) slideIn($('.meal[data-slot="' + i + '"]')); });
      const among = (list) => L.PLAN_CATS.filter((c) => list.some((s) => s.cat === c));
      const back = among(fresh.filter((s) => off.indexOf(s.id) >= 0));
      const left = among(plan.slots.filter((s) => !recipe(s.id)));
      const notes = [];
      if (back.length) notes.push('No unused ' + back.join(' or ') + ' recipe, so a removed one is back.');
      if (left.length) notes.push('No other ' + left.join(' or ') + ' recipe to use. Tap “Choose a recipe”.');
      if (notes.length) toast(notes.join(' '));
    },
    accept: () => {
      const had = plan.slots.length;
      plan.slots = meals();
      plan.slots.forEach((s) => { delete s.was; });
      delete plan.passed;
      plan.accepted = true;
      keep('plan', plan);
      viewSlot = null;
      go('menu');
      if (had > plan.slots.length) toast('Empty spaces were left off.');
    },
    changeMenu: () => { plan.accepted = false; keep('plan', plan); redraw(); },
    choose: (i) => {
      const n = Number(i);
      const cat = plan.slots[n].cat;
      choosing = { slot: n, cat: L.PLAN_CATS.indexOf(cat) >= 0 ? cat : 'All', search: '', scroll: $('.scroll').scrollTop };
      go('choose');
    },
    chooseCat: (c) => { choosing.cat = c; render(); },
    pickRecipe: (id) => {
      const slot = plan.slots[choosing.slot];
      delete slot.was;
      changeSlot(slot, id);
      go('menu');
      $('.scroll').scrollTop = choosing.scroll;
    },
    newMenu: () => ask('Start a new menu?', '<p class="muted">This clears your chosen meals and the whole shopping list, including items you added. Your recipes are kept.</p>', 'Start a new menu', () => {
      const plan0 = plan; // the people setting is kept
      plan = { counts: {}, slots: [] };
      if (plan0.peopleOn !== undefined) plan.peopleOn = plan0.peopleOn;
      if (plan0.people) plan.people = plan0.people;
      smart = { asked: null, specials: {}, places: {}, notes: '' };
      keepSmart();
      shop = { made: false, slots: [], ticks: {}, extras: [] };
      keep('plan', plan);
      keep('shop', shop);
      viewSlot = null;
      go('plan');
      toast('Menu and shopping list cleared.');
    }),
    makeList: () => {
      const slots = menuSlots();
      if (!shop.made || listSign(slots) !== listSign(shop.slots)) {
        // like an item added by hand, a staple still to be bought stays on the list; one ticked off is had again
        Object.keys(shop.need || {}).forEach((k) => { if (shop.ticks[k]) delete shop.need[k]; });
        shop.extras = shop.extras.filter((e) => !shop.ticks[e.id]);
        shop.ticks = {};
        shop.slots = [];
      }
      shop.made = true;
      updateShop(slots);
      go('shop');
    },
    tick: (k) => { if (shop.ticks[k]) delete shop.ticks[k]; else shop.ticks[k] = true; keep('shop', shop); const y = $('.scroll').scrollTop; render(); $('.scroll').scrollTop = y; },
    have: (k) => {
      // the box stays under the finger, though a row has come or gone further up the list
      const top = () => Array.from(document.querySelectorAll('[data-a=have]')).find((b) => b.dataset.v === k).getBoundingClientRect().top;
      const was = top();
      shop.need = Object.assign({}, shop.need);
      if (needed(k)) delete shop.need[k]; else shop.need[k] = true;
      delete shop.ticks[k]; // newly on the list, it is still to be bought
      keep('shop', shop);
      redraw();
      $('.scroll').scrollTop += top() - was;
    },
    addItem: () => ask('Add an item', '<input placeholder="Item" aria-label="Item"><input placeholder="Amount (optional)" aria-label="Amount">', 'Add', (v) => {
      if (!v[0].trim()) return;
      shop.extras.push({ id: 'x-' + newId(), name: v[0].trim(), qty: v[1].trim() });
      keep('shop', shop);
      render();
    }),
    removeExtra: (id) => { shop.extras = shop.extras.filter((e) => e.id !== id); delete shop.ticks[id]; keep('shop', shop); render(); },
    shopPdf: () => {
      const groups = L.pdfGroups(shopItems(), shop.extras, shop.ticks, shop.need);
      const n = groups.reduce((t, g) => t + g.items.length, 0);
      const run = exportRun;
      Book.list('Shopping list', n + (n === 1 ? ' item' : ' items') + ' to buy. Ticked items and staples you have are left out.', groups).then((b) => {
        if (run === exportRun) preview('Shopping list', b.html, b.pages + (b.pages === 1 ? ' A4 page' : ' A4 pages'));
      }, () => toast('Could not make the PDF.'));
    },
    devOpen: () => { devShown = !devShown; redraw(); },
    devOn: () => { const d = dev(); settings.dev = Object.assign({}, d, { on: !d.on }); keep('settings', settings); devShown = true; redraw(); },
    devStore: (n) => {
      const d = dev();
      const stores = d.stores.indexOf(n) >= 0 ? d.stores.filter((x) => x !== n) : L.PRICE_STORES.filter((x) => x === n || d.stores.indexOf(x) >= 0);
      if (!stores.length) { toast('Keep at least one store ticked.'); return; }
      settings.dev = Object.assign({}, d, { stores });
      keep('settings', settings);
      redraw();
    },
    priceStart: () => {
      const d = dev();
      const items = [];
      items.push.apply(items, L.pricingItems(L.pdfGroups(shopItems(), shop.extras, shop.ticks, shop.need)));
      if (!items.length) { toast('Nothing to price: everything is ticked.'); return; }
      pricing.asked = { items, stores: d.stores.slice(), saving: d.saving };
      keepPricing();
      sheetCard('<h2>Price the list</h2><p>The request is copied. Paste it into Claude Desktop, wait for the reply, copy the reply, then come back and tap Paste Claude’s reply.</p>' +
        '<button class="primary" data-a="pricePaste">Paste Claude’s reply</button><button data-a="priceAgain">Copy the request again</button><button data-a="closeSheet">Cancel</button>');
      A.shareToClaude(L.pricingPrompt(d, items, settings.household));
    },
    priceAgain: () => { const a = pricing.asked; if (a) A.shareToClaude(L.pricingPrompt(dev(), a.items, settings.household)); },
    pricePaste: () => paste((text) => {
      const a = pricing.asked;
      if (!a) return;
      try {
        const got = L.parsePricing(text, a.items.map((i) => i.id), a.stores);
        if (!Object.keys(got.lines).length) throw new Error('No prices found in that reply.');
        pricing.result = { items: a.items, stores: a.stores, saving: a.saving, lines: got.lines, notes: got.notes, places: got.places };
        keepPricing();
        go('priced');
      } catch (err) { toast(err.message); }
    }),
    priceOpen: () => go('priced'),
    smartStart: () => {
      const d = dev();
      const counts = {};
      L.PLAN_CATS.forEach((c) => { counts[c] = countOf(c); });
      const groups = L.valueGroups(db.recipes, counts, settings.staples, L.PLAN_CATS);
      if (!groups.length) { toast('Choose how many meals first, and add recipes.'); return; }
      smart.asked = { counts, groups, stores: d.stores.slice() };
      keepSmart();
      sheetCard('<h2>Smart value menu</h2><p>The request is copied. Paste it into a Claude chat that is linked to your computer (Claude Desktop), wait for the reply, copy the reply, then come back and tap Paste Claude’s reply.</p>' +
        '<button class="primary" data-a="smartPaste">Paste Claude’s reply</button><button data-a="smartAgain">Copy the request again</button><button data-a="closeSheet">Cancel</button>');
      A.shareToClaude(L.valuePrompt(d, groups, settings.household));
    },
    smartAgain: () => { const a = smart.asked; if (a) A.shareToClaude(L.valuePrompt(dev(), a.groups, settings.household)); },
    smartPaste: () => paste((text) => {
      const a = smart.asked;
      if (!a) return;
      try {
        const got = L.parseValueMenu(text, a.groups, a.stores);
        if (!got.picks.length) throw new Error('No recipes were chosen in that reply.');
        const slots = [];
        a.groups.forEach((g) => {
          const mine = got.picks.filter((p) => p.cat === g.cat);
          mine.forEach((p) => slots.push({ cat: g.cat, id: p.id, locked: false }));
          for (let i = mine.length; i < g.count; i++) slots.push({ cat: g.cat, id: null, locked: false });
        });
        L.PLAN_CATS.forEach((c) => { plan.counts[c] = a.counts[c] || 0; });
        plan.slots = L.fillSlots(slots, db.recipes);
        plan.own = true;
        plan.accepted = false;
        delete plan.passed;
        smart.specials = {};
        got.picks.forEach((p) => { if (p.specials.length) smart.specials[p.id] = p.specials; });
        smart.places = got.places;
        smart.notes = got.notes;
        keepSmart();
        keep('plan', plan);
        const short = a.groups.reduce((t, g) => t + Math.max(0, g.count - got.picks.filter((p) => p.cat === g.cat).length), 0);
        go('menu');
        startReveal();
        toast(short ? 'Claude chose ' + got.picks.length + ' meals; ' + short + ' filled at random.' : 'Value menu ready.');
      } catch (err) { toast(err.message); }
    }),
    pricedPdf: () => {
      const plan2 = pricedPlan();
      if (!plan2) return;
      const groups = [];
      plan2.sections.forEach((sec) => sec.aisles.forEach((a, n) => groups.push({ store: n ? '' : storePlace(sec.store), storeNote: n ? '' : today(), name: a.name, items: a.lines.map((l) => ({ name: productLine(l), qty: L.money(l.cost) })) })));
      const total = plan2.sections.reduce((t, x) => t + x.total, 0);
      groups.push({ name: '', items: [{ name: 'Total', qty: L.money(total), bold: true }] });
      const run = exportRun;
      Book.list('', '', groups).then((b) => {
        if (run === exportRun) preview('Priced shopping list', b.html, b.pages + (b.pages === 1 ? ' A4 page' : ' A4 pages'));
      }, () => toast('Could not make the PDF.'));
    },
    exportMenu: () => {
      const option = (action, name, about) => '<button class="option" data-a="' + action + '">' + name + '<small>' + about + '</small></button>';
      choose('Export to PDF', option('exportFull', 'Full itinerary', 'Menu page, then every recipe') +
        option('exportPage', 'Menu page only', 'What’s on the menu') +
        option('exportPick', 'Recipes only', 'Choose which recipes'));
    },
    exportFull: () => exportBook('Menu and recipes', meals(), { menu: true, recipes: true }),
    exportPage: () => exportBook('Menu', meals(), { menu: true }),
    exportPick: () => choose('Recipes to include', '<div class="picks">' + meals().filter((s, i, all) => all.findIndex((o) => cookKey(o) === cookKey(s)) === i).map((s) => {
      const twice = meals().some((o) => o.id === s.id && cookKey(o) !== cookKey(s));
      return '<label class="pick"><input type="checkbox" checked value="' + esc(cookKey(s)) + '"><span>' + esc(recipe(s.id).name + (twice ? ' (for ' + servesFor(s) + ')' : '')) + '</span></label>';
    }).join('') + '</div>' +
      '<button class="primary" data-a="exportChosen">Preview recipes</button>'),
    exportChosen: () => {
      const keys = Array.from(document.querySelectorAll('#sheet .pick input:checked')).map((i) => i.value);
      if (!keys.length) { toast('Tick at least one recipe.'); return; }
      exportBook('Recipes', meals().filter((s) => keys.indexOf(cookKey(s)) >= 0), { recipes: true });
    },
    openShare: () => { picked = new Set(); go('share'); },
    pickShare: (id) => { if (!picked.delete(id)) picked.add(id); redraw(); },
    pickAll: () => {
      picked = new Set(db.recipes.every((r) => picked.has(r.id)) ? [] : db.recipes.map((r) => r.id));
      redraw();
    },
    sendShare: () => A.shareRecipes(JSON.stringify(db.recipes.filter((r) => picked.has(r.id)).map((r) => r.id))),
    importFile: () => A.importFile(),
    importPick: (what, i) => {
      if (!review) return;
      review.picks[i].what = what;
      const card = document.querySelectorAll('#sheet .update')[i];
      card.querySelectorAll('[data-a=importPick]').forEach((b) => { const on = b.dataset.v === what; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      card.querySelectorAll('[data-when]').forEach((el) => { el.hidden = el.dataset.when !== what; });
      countImport();
    },
    importPicture: (v, i) => {
      if (!review) return;
      const on = (review.picks[i].picture = !review.picks[i].picture);
      const tick = document.querySelectorAll('#sheet .update')[i].querySelector('[data-a=importPicture]');
      tick.classList.toggle('on', on);
      tick.setAttribute('aria-pressed', on);
    },
    acceptImport: () => {
      if (!review) return;
      const p = review.plan;
      const picks = review.picks;
      const swap = L.replacements(p, picks, db.recipes);
      const names = newNames(swap.used);
      if (!names) return;
      // the name boxes are in the order shown: both kept first, then new recipes whose names are taken
      let next = 0;
      const both = p.updates.filter((u, i) => picks[i].what === 'both').map((u) => Object.assign({}, u.recipe, { id: newId(), name: names[next++] }));
      const added = p.add.map((a) => Object.assign({}, a.recipe, { id: newId(), name: a.clash ? names[next++] : a.name }));
      const list = added.concat(both, swap.list);
      if (!list.length) { closeSheet(); toast('Your recipes are unchanged.'); return; }
      const token = review.token;
      review = null; // accepted, so closing must not throw the file away
      closeSheet();
      // a half-done edit of a recipe being replaced would bring the old one back
      if (draft && swap.list.some((r) => r.id === draft.id)) {
        draft = null;
        saveDraft();
        if (view === 'add') go('recipes');
      }
      toast('Saving…');
      A.addShared(token, JSON.stringify(list));
    },
    saveNames: () => {
      const ids = mustRename.map((c) => c.recipe.id);
      const names = newNames(db.recipes.filter((r) => ids.indexOf(r.id) < 0).map((r) => r.name));
      if (!names) return;
      if (!mustRename.every((c, i) => A.saveRecipe(JSON.stringify(Object.assign({}, c.recipe, { name: names[i] }))))) { toast('Could not save. Try again.'); return; }
      mustRename = null;
      closeSheet();
      load();
      render();
      const found = waitingImport;
      waitingImport = null;
      if (found) showImport(found);
    },
    limitOn: () => { settings.limitOn = !settings.limitOn; keep('settings', settings); redraw(); },
    limit: (d) => { settings.limit = change(settings.limit, d); keep('settings', settings); redraw(); },
    diet: (id) => {
      const now = dietNow();
      settings.diet = L.cleanDiet(now.indexOf(id) >= 0 ? now.filter((x) => x !== id) : now.concat(id));
      keep('settings', settings);
      if (surpriseSheet) showSurprise();
      else if (leftoverSheet) { leftovers.none = false; showLeftovers(); }
      else redraw();
    },
    openLink: (url) => A.openLink(url),
    firstTheme: (id) => { settings.theme = id; keep('settings', settings); applyTheme(); render(); askTheme(); },
    themeDone: () => { settings.themeAsked = true; firstTheme = settings.theme; keep('settings', settings); welcome(); },
    askClaude: () => {
      const names = L.mealNames(finder.text);
      if (!names.length) { toast('Name at least one meal.'); return; }
      if (names.length > MOST_MEALS) { toast('Ask for up to ' + MOST_MEALS + ' meals at a time.'); return; }
      finder.asked = names;
      finder.limit = settings.limitOn ? settings.limit : 0;
      finder.diet = dietNow();
      keepFinder();
      A.shareToClaude(L.finderPrompt(names, settings.household, finder.limit, artNames(), finder.diet));
    },
    pasteFound: () => paste((text) => {
      try {
        const got = L.parseFound(text);
        // pasted without sending from here: check against what is on the screen now
        if (!finder.asked.length) { finder.asked = L.mealNames(finder.text); finder.limit = settings.limitOn ? settings.limit : 0; finder.diet = dietNow(); }
        finder.found = L.nameFound(got.found, db.recipes);
        finder.unreadable = got.unreadable;
        keepFinder();
        render();
      } catch (e) { toast(e.message); }
    }),
    showFound: (i) => { finder.found[i].show = !finder.found[i].show; keepFinder(); redraw(); },
    dropFound: (i) => { finder.found[i].removed = true; keepFinder(); redraw(); },
    keepFound: (i) => { finder.found[i].removed = false; keepFinder(); redraw(); },
    dropAll: () => ask('Start over?', '<p class="muted">These recipes have not been saved. The meal names you typed are kept.</p>', 'Start over', () => {
      finder = Object.assign(noFinder(), { open: true, text: finder.text });
      keepFinder();
      render();
    }),
    saveFound: () => {
      const kept = finder.found.filter((f) => !f.removed);
      const names = kept.map((f) => f.name.replace(/\s+/g, ' ').trim());
      const bad = L.badNames(names, db.recipes.map((r) => r.name));
      if (bad.length) {
        bad.forEach((n) => { kept[n].clash = true; });
        keepFinder();
        redraw();
        bad.forEach((n) => { $('[data-f=foundName][data-i="' + finder.found.indexOf(kept[n]) + '"]').classList.add('bad'); });
        $('input.bad').scrollIntoView({ block: 'center' });
        toast('Give each marked recipe a name that is not already used.');
        return;
      }
      const list = kept.map((f, i) => Object.assign({}, f, { name: names[i], from: f }));
      toast('Saving…');
      saveNew(list, () => {}, (saved) => {
        if (saved < kept.length) {
          // what was saved leaves the list, so trying again cannot save it twice
          finder.found = finder.found.filter((f) => kept.indexOf(f) < 0 || kept.indexOf(f) >= saved);
          keepFinder();
          load();
          render();
          toast('Could not save them all. The rest are still here.');
          return;
        }
        finder = noFinder();
        keepFinder();
        showSaved(saved, 'Saved');
      });
    },
    surprise: () => {
      if (surprise.found && surprise.found.length) { go('surprise'); return; }
      if (surprise.found) Object.assign(surprise, { found: null, asked: null }); // nothing was left of the last ideas
      showSurprise();
    },
    surpriseType: (c) => {
      const at = surprise.types.indexOf(c);
      if (at >= 0) surprise.types.splice(at, 1);
      else if (surprise.types.length >= L.MOST_TYPES) { toast('Choose up to ' + L.MOST_TYPES + ' meal types.'); return; }
      else surprise.types = L.CATS.filter((x) => x === c || surprise.types.indexOf(x) >= 0);
      showSurprise();
    },
    surpriseLimitOn: () => { surprise.limitOn = !surprise.limitOn; showSurprise(); },
    surpriseLimit: (d) => { surprise.limit = change(surprise.limit, d); showSurprise(); },
    sendSurprise: () => {
      if (!surprise.asked) {
        if (!surprise.types.length) { toast('Choose a meal type.'); return; }
        surprise.asked = { types: surprise.types.slice(), limit: surprise.limitOn ? surprise.limit : 0, diet: dietNow() };
      }
      showSurprise();
      A.shareToClaude(L.surprisePrompt(surprise.asked.types, settings.household, surprise.asked.limit, db.recipes.map((r) => r.name), artNames(), surprise.asked.diet));
    },
    surpriseChange: () => { surprise.asked = null; showSurprise(); },
    pasteSurprise: () => paste((text) => {
      try {
        const got = L.parseFound(text);
        const fresh = L.newIdeas(got.found, surprise.asked.types, db.recipes, surprise.asked.limit, surprise.asked.diet);
        Object.assign(surprise, { found: fresh.ideas, known: fresh.known, other: fresh.other, tooMany: fresh.tooMany || 0, unreadable: got.unreadable, partSaved: false });
        keepSurprise();
        go('surprise');
      } catch (e) { toast(e.message); }
    }),
    leaveSurprise: () => go('recipes'),
    showIdea: (i) => { surprise.found[i].show = !surprise.found[i].show; keepSurprise(); redraw(); },
    dropIdea: (i) => { surprise.found[i].removed = true; keepSurprise(); redraw(); },
    keepIdea: (i) => { surprise.found[i].removed = false; keepSurprise(); redraw(); },
    surpriseAgain: () => {
      const start = () => {
        surprise = Object.assign(noSurprise(), { types: surprise.types, limitOn: surprise.limitOn, limit: surprise.limit });
        go('recipes');
        showSurprise();
      };
      if (!surprise.found.length) start();
      else ask('Start over?', '<p class="muted">These ideas have not been added to your recipes and will be cleared.</p>', 'Start over', start);
    },
    addIdeas: () => {
      const kept = surprise.found.filter((f) => !f.removed);
      if (!kept.length) return;
      // a name taken since the ideas arrived gets a number
      const taken = new Set(db.recipes.map((r) => L.nameKey(r.name)));
      const list = kept.map((f) => {
        const name = taken.has(L.nameKey(f.name)) ? L.freeName(f.name, taken) : f.name;
        taken.add(L.nameKey(name));
        return Object.assign({}, f, { name, from: f });
      });
      toast('Adding…');
      saveNew(list, (f) => {
        // each leaves the list as it is saved, so it cannot be added twice
        surprise.found = surprise.found.filter((x) => x !== f.from);
        surprise.partSaved = true;
        keepSurprise();
      }, (saved) => {
        if (saved < kept.length) {
          load();
          render();
          toast('Could not add them all. The rest are still here.');
          return;
        }
        surprise = Object.assign(noSurprise(), { types: surprise.types, limitOn: surprise.limitOn, limit: surprise.limit });
        keepSurprise();
        showSaved(saved, 'Added');
      });
    },
    leftovers: () => {
      if (hasLeftovers()) { go('leftovers'); return; }
      showLeftovers();
    },
    leftoverMax: (d) => { leftovers.max = Math.max(0, Math.min(L.MOST_EXTRAS, leftovers.max + Number(d))); leftovers.none = false; showLeftovers(); },
    sendLeftovers: () => {
      if (!leftovers.asked) {
        if (!leftovers.text.trim()) { toast('Add some ingredients first.'); return; }
        leftovers.asked = { text: leftovers.text, max: leftovers.max, diet: dietNow() };
        leftovers.own = L.ownLeftovers(db.recipes, leftovers.text, settings.staples, leftovers.max, leftovers.asked.diet);
        leftovers.none = false;
      }
      showLeftovers();
      const a = leftovers.asked;
      A.shareToClaude(L.leftoversPrompt(a.text, a.max, settings.staples, settings.household, artNames(), a.diet));
    },
    leftoverChange: () => { leftovers.asked = null; showLeftovers(); },
    ownLeftovers: () => {
      if (!leftovers.text.trim()) { toast('Add some ingredients first.'); return; }
      const asked = { text: leftovers.text, max: leftovers.max, diet: dietNow() };
      const own = L.ownLeftovers(db.recipes, asked.text, settings.staples, asked.max, asked.diet);
      if (!own.length) { toast('None of your recipes fit. Try more ingredients or more extras.'); return; }
      Object.assign(leftovers, { asked, own, found: [], none: false, unreadable: 0 });
      keepLeftovers();
      go('leftovers');
    },
    pasteLeftovers: () => paste((text) => {
      if (!leftovers.asked) return;
      try {
        const got = L.parseLeftovers(text);
        if (!got.found.length && leftovers.own && leftovers.own.some((o) => recipe(o.id))) {
          // no new ideas, but saved recipes fit
          Object.assign(leftovers, { found: [], unreadable: 0, none: false });
          keepLeftovers();
          go('leftovers');
          return;
        }
        if (!got.found.length) {
          // nothing fits: back to the choices, with everything typed still there
          Object.assign(leftovers, { asked: null, found: null, own: [], none: true });
          showLeftovers();
          return;
        }
        const a = leftovers.asked;
        Object.assign(leftovers, { found: L.leftoverIdeas(got.found, db.recipes, a.text, settings.staples, a.max), unreadable: got.unreadable, none: false });
        keepLeftovers();
        go('leftovers');
      } catch (e) { toast(e.message); }
    }),
    tickLeftover: (i) => { leftovers.found[i].ticked = !leftovers.found[i].ticked; keepLeftovers(); redraw(); },
    showLeftover: (i) => { leftovers.found[i].show = !leftovers.found[i].show; keepLeftovers(); redraw(); },
    leaveLeftovers: () => go('recipes'),
    leftoversAgain: () => ask('Start over?', '<p class="muted">These recipes have not been saved and will be cleared.</p>', 'Start over', () => {
      leftovers = Object.assign(noLeftovers(), { text: leftovers.text, max: leftovers.max });
      go('recipes');
      showLeftovers();
    }),
    saveLeftovers: () => {
      const kept = leftovers.found.filter((f) => f.ticked);
      if (!kept.length) return;
      // a name taken since the recipes arrived gets a number
      const taken = new Set(db.recipes.map((r) => L.nameKey(r.name)));
      const list = kept.map((f) => {
        const name = taken.has(L.nameKey(f.name)) ? L.freeName(f.name, taken) : f.name;
        taken.add(L.nameKey(name));
        return Object.assign({}, f, { name, from: f });
      });
      toast('Saving…');
      saveNew(list, (f) => {
        // each leaves the list as it is saved, so it cannot be saved twice
        leftovers.found = leftovers.found.filter((x) => x !== f.from);
        keepLeftovers();
      }, (saved) => {
        if (saved < kept.length) {
          load();
          render();
          toast('Could not save them all. The rest are still here.');
          return;
        }
        leftovers = Object.assign(noLeftovers(), { max: leftovers.max });
        keepLeftovers();
        showSaved(saved, 'Saved');
      });
    },
    filter: (c) => { filter = c; render(); },
    open: (id) => { recipeId = id; viewServes = null; viewSlot = null; go('recipe'); },
    openMeal: (i) => { viewSlot = Number(i); recipeId = plan.slots[viewSlot].id; viewServes = null; go('recipe'); },
    planPeople: (d) => { plan.people = change(people(), d); keep('plan', plan); redraw(); },
    planPeopleOn: () => { plan.peopleOn = !peopleOn(); if (plan.peopleOn && !plan.people) plan.people = settings.household; keep('plan', plan); redraw(); },
    mealPeople: (d, i) => { setMealServes(plan.slots[i], change(servesFor(plan.slots[i]), d)); redraw(); },
    recipePeople: (d) => {
      const n = change(shownServes(recipe(recipeId)), d);
      if (mealOpen()) setMealServes(mealOpen(), n); else viewServes = n;
      redraw();
    },
    noPlan: () => {
      const r = recipe(recipeId);
      const next = Object.assign({}, r);
      if (L.plannable(r)) next._noPlan = true; else delete next._noPlan;
      if (!A.saveRecipe(JSON.stringify(next))) { toast('Could not save. Try again.'); return; }
      db.recipes[db.recipes.indexOf(r)] = next;
      redraw();
      if (next._noPlan && plan.slots.some((s) => s.id === r.id)) toast('It stays on your current menu unless you change it.');
    },
    draftPeople: (d) => { draft.serves = change(draftServes(), d); saveDraft(); redraw(); },
    recipePdf: () => {
      const r = recipe(recipeId);
      makePdf(r.name, [printed(r, shownServes(r), r.category, r.id)], { recipes: true });
    },
    newRecipe: () => {
      const option = (action, name, about) => '<button class="option" data-a="' + action + '">' + name + '<small>' + about + '</small></button>';
      const found = (list) => (list && list.length ? '<small>' + list.length + ' waiting to check</small>' : '');
      choose('Add a recipe', option('fromWeb', 'Add a recipe from the web', B ? 'Paste a web address' : 'Paste or share a web address') +
        option('ownRecipe', 'Add my own recipe', 'Speak or type it') +
        '<button class="option" data-a="go" data-v="finder">Recipe wizard<small>Automated recipe finder</small>' + found(finder.found) + '</button>' +
        '<button class="option" data-a="surprise">Surprise me<small>Instant recipe ideas</small>' + found(surprise.found) + '</button>' +
        '<button class="option" data-a="leftovers">' + Art.drumstick + 'Leftovers<small>Recipes from what you have</small></button>');
    },
    fromWeb: () => { web.problem = ''; keepWeb(); go('web'); },
    askWeb: () => {
      const url = L.webAddress(web.url);
      if (!url) { toast('Enter the web address of the recipe.'); return; }
      Object.assign(web, { url, asked: url, problem: '' });
      keepWeb();
      render();
      A.shareToClaude(L.webPrompt(url));
    },
    pasteWeb: () => {
      // pasted without sending from here: the address on the screen is the source
      const url = web.asked || L.webAddress(web.url);
      if (!url) { toast('Enter the web address of the recipe first.'); return; }
      paste((text) => {
        let r;
        try { r = L.parseWeb(text); } catch (e) {
          if (!e.refused) { toast(e.message); return; }
          web.problem = /[.!?]$/.test(e.message) ? e.message : e.message + '.';
          keepWeb();
          render();
          return;
        }
        const use = () => {
          const aisles = {};
          r.ingredients.forEach((i) => { aisles[L.itemKey(i.name)] = i.aisle; });
          draft = Object.assign(blank(), { step: 'form', name: r.name, category: r.category || 'Dinner', serves: r.serves, ingText: r.ingredients.map(L.formatIngredient).join('\n'), stepsText: r.steps.join('\n'), aisles, source: url, note: r.note, scaled: r.was });
          saveDraft();
          Object.assign(web, { url, asked: url, problem: '' });
          keepWeb();
          go('add');
        };
        if (draft && !draft.id && (draft.text || draft.name || draft.ingText || draft.photo)) {
          ask('Replace your unfinished recipe?', '<p class="muted">Using this one discards the new recipe you have not saved.</p>', 'Use the web recipe', use);
        } else use();
      });
    },
    ownRecipe: () => {
      if (!draft || draft.id) draft = blank();
      draft.open = true;
      saveDraft();
      go('add');
    },
    edit: () => {
      const r = recipe(recipeId);
      const start = () => {
        const aisles = {};
        r.ingredients.forEach((i) => { aisles[L.itemKey(i.name)] = i.aisle; });
        draft = Object.assign(blank(), { step: 'form', id: r.id, category: r.category, name: r.name, serves: r.serves, photo: r.photo, text: r.raw || '', ingText: r.ingredients.map(L.formatIngredient).join('\n'), stepsText: r.steps.join('\n'), aisles });
        saveDraft();
        go('add');
      };
      if (draft && draft.id === r.id) { draft.open = true; saveDraft(); go('add'); } else if (draft && !draft.id && (draft.text || draft.name)) {
        ask('Replace your unfinished recipe?', '<p class="muted">Editing this one discards the new recipe you have not saved.</p>', 'Edit this recipe', start);
      } else start();
    },
    leaveAdd,
    discard: () => ask('Discard?', '<p class="muted">Anything not saved will be lost.</p>', 'Discard', () => {
      const id = draft.id;
      const page = draft.source; // a web recipe goes back to its address, ready to try again
      draft = id ? null : blank();
      saveDraft();
      go(id ? 'recipe' : page ? 'web' : 'add');
    }),
    draftCat: (c) => { draft.category = c; saveDraft(); const y = $('.scroll').scrollTop; render(); $('.scroll').scrollTop = y; },
    speak: () => A.speak(),
    takePhoto: () => A.takePhoto(),
    pickPhoto: () => A.pickPhoto(),
    removePhoto: () => { draft.photo = null; saveDraft(); render(); },
    manual: () => {
      draft.step = 'form';
      if (!draft.stepsText) draft.stepsText = draft.text;
      saveDraft();
      render();
    },
    send: () => {
      if (!draft.text.trim()) { toast('Speak or type the recipe first.'); return; }
      A.shareToClaude(L.buildPrompt(draft.text.trim(), draft.category));
    },
    paste: () => paste((text) => {
      try {
        const r = L.parseReply(text);
        const aisles = {};
        r.ingredients.forEach((i) => { aisles[L.itemKey(i.name)] = i.aisle; });
        Object.assign(draft, { step: 'form', name: r.name, category: r.category || draft.category, serves: r.serves, ingText: r.ingredients.map(L.formatIngredient).join('\n'), stepsText: r.steps.join('\n'), aisles });
        saveDraft();
        render();
      } catch (e) { toast(e.message); }
    }),
    checkRecipe: () => {
      if (!draft.name.trim() || !draft.ingText.split('\n').map(L.parseIngredient).some((i) => i && i.name)) { toast('Add a name and at least one ingredient.'); return; }
      draft.check = { ref: newId(), sent: asTyped(), reply: null };
      delete draft.advice;
      saveDraft();
      render();
      actions.resendCheck();
    },
    resendCheck: () => A.shareToClaude(L.checkPrompt(Object.assign({}, draft, { serves: draftServes() }), draft.check.ref)),
    pasteCheck: () => paste((text) => {
      try { draft.check.reply = L.parseCheck(text, draft.check.ref); } catch (e) { toast(e.message); return; }
      saveDraft();
      render();
    }),
    closeCheck: () => endCheck(),
    keepMine: () => endCheck(),
    useCheck: () => {
      const got = draft.check.reply;
      const c = L.compareCheck(draft, got, draft.aisles);
      Object.keys(got.aisles).forEach((k) => { if (!draft.aisles[k]) draft.aisles[k] = got.aisles[k]; });
      c.moves.forEach((m) => { draft.aisles[m.key] = m.to; });
      draft.moves = c.moves.reduce((t, m) => { t[m.key] = m.to; return t; }, Object.assign({}, draft.moves));
      if (c.name) draft.name = c.name.now;
      draft.ingText = c.ingredients.text;
      draft.stepsText = c.steps.text;
      endCheck();
      toast('Changes added. Tap Save recipe to keep them.');
    },
    save: () => {
      const ingredients = draft.ingText.split('\n').map(L.parseIngredient).filter((i) => i && i.name);
      ingredients.forEach((i) => { i.aisle = draft.aisles[L.itemKey(i.name)] || i.aisle; });
      const name = draft.name.replace(/\s+/g, ' ').trim();
      if (!name || !ingredients.length) { toast('Add a name and at least one ingredient.'); return; }
      const twin = db.recipes.find((x) => x.id !== draft.id && L.nameKey(x.name) === L.nameKey(name));
      if (twin) {
        const field = $('#name');
        field.classList.add('bad');
        $('.scroll').scrollTop = 0;
        toast('You already have a recipe called “' + twin.name + '”. Choose a different name.');
        return;
      }
      const r = L.applyEdit(draft.id && recipe(draft.id), { id: draft.id || newId(), name, category: draft.category, serves: draftServes(), ingredients, steps: draft.stepsText.split('\n').map((s) => s.trim()).filter(Boolean), photo: draft.photo, raw: draft.text });
      if (draft.source) r.source = draft.source;
      // aisle changes accepted from a check also apply to lines that were otherwise left as they were
      if (draft.moves) r.ingredients = r.ingredients.map((i) => { const to = draft.moves[L.itemKey(i.name)]; return to && to !== i.aisle ? Object.assign({}, i, { aisle: to }) : i; });
      if (!A.saveRecipe(JSON.stringify(r))) { toast('Could not save. Your text is still here.'); return; }
      if (draft.source && draft.source === web.asked) { web = noWeb(); keepWeb(); } // done with that address
      draft = null;
      saveDraft();
      load();
      recipeId = r.id;
      viewServes = null;
      go('recipe');
      toast('Saved');
    },
    remove: () => ask('Delete this recipe?', '<p class="muted">It will be removed from your recipes.</p>', 'Delete', () => {
      A.deleteRecipe(draft.id);
      draft = null;
      saveDraft();
      load();
      go('recipes');
    }),
    folder: () => A.chooseBackupFolder(),
    backup: () => A.backupNow(),
    restoreLatest: () => ask('Restore latest backup?', '<p class="muted">Adds back missing recipes and takes newer versions. Nothing is deleted.</p>', 'Restore', () => A.restoreLatest()),
    restoreFile: () => A.restoreFile(),
    share: () => A.shareCopy(),
    plainPdf: () => {
      if (settings.plainPdf === true) delete settings.plainPdf; else settings.plainPdf = true;
      keep('settings', settings);
      redraw();
    },
    theme: (id) => { firstTheme = null; settings.theme = id; keep('settings', settings); applyTheme(); const y = $('.scroll').scrollTop; render(); $('.scroll').scrollTop = y; },
    people: (d) => {
      settings.household = change(settings.household, d);
      delete plan.people; // the plan screen follows the household again
      keep('plan', plan);
      keep('settings', settings);
      redraw();
    }
  };

  document.addEventListener('click', (e) => {
    if (saving) return;
    // a tap while the menu is sliding on shows the rest at once (the bottom bar still works)
    if (reveal && !e.target.closest('nav')) { endReveal(); return; }
    const el = e.target.closest('[data-a]');
    if (el && !el.disabled) actions[el.dataset.a](el.dataset.v, el.dataset.i);
  });
  document.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    if (f === 'search') { search = e.target.value; $('#cards').innerHTML = cards(); return; }
    if (f === 'main') { main = e.target.value; $('#cards').innerHTML = cards(); return; }
    if (f === 'find') { choosing.search = e.target.value; $('#choices').innerHTML = choices(); return; }
    if (f === 'have') {
      Object.assign(leftovers, { text: e.target.value, none: false });
      keepLeftovers();
      $('#sheet [data-a=sendLeftovers]').disabled = !leftovers.text.trim();
      return;
    }
    if (f === 'url') { Object.assign(web, { url: e.target.value, asked: '', problem: '' }); keepWeb(); return; }
    if (f === 'meals') { finder.text = e.target.value; finder.asked = []; keepFinder(); return; }
    if (f === 'foundName') { finder.found[e.target.dataset.i].name = e.target.value; keepFinder(); return; }
    if (f === 'foundCat') { finder.found[e.target.dataset.i].recipe.category = e.target.value; keepFinder(); redraw(); return; }
    if (f === 'devPostcode' || f === 'devSuburb' || f === 'devSaving') {
      const v = e.target.value.trim();
      const ok = f === 'devPostcode' ? /^\d{4}$/.test(v) : f === 'devSuburb' ? v.length > 0 : Number(v) > 0 && Number(v) <= 1000;
      e.target.classList.toggle('bad', !ok);
      if (ok) { settings.dev = Object.assign({}, dev(), { [f === 'devPostcode' ? 'postcode' : f === 'devSuburb' ? 'suburb' : 'saving']: f === 'devSaving' ? Number(v) : v }); keep('settings', settings); }
      return;
    }
    if (f === 'devNotes') { settings.dev = Object.assign({}, dev(), { notes: e.target.value }); keep('settings', settings); return; }
    if (f === 'staples') { settings.staples = e.target.value.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean); keep('settings', settings); return; }
    draft[f] = e.target.value;
    saveDraft();
  });

  // A required field left empty or wrong goes back to the last good value.
  document.addEventListener('change', (e) => {
    if (e.target.classList && e.target.classList.contains('bad') && /^dev/.test(e.target.dataset.f || '')) redraw();
  });

  // Called from Java.
  window.App = {
    back: () => {
      if (saving) return true;
      if (mustRename) return false; // leaves the app; the question is still there on return
      if (!$('#sheet').hidden) { closeSheet(); return true; }
      if (reveal) { endReveal(); return true; }
      if (view === 'plan' || view === 'menu') return false;
      if (view === 'add' && checking()) endCheck();
      else if (view === 'add') leaveAdd();
      else if (view === 'choose') go('menu');
      else if (view === 'recipe') go(mealOpen() ? 'menu' : 'recipes');
      else if (view === 'priced') go('shop');
      else if (view === 'share' || view === 'finder' || view === 'surprise' || view === 'web' || view === 'leftovers') go('recipes');
      else go('plan');
      return true;
    },
    onSpeech: (text) => {
      if (!draft) return;
      draft.text = (draft.text ? draft.text.trim() + '\n' : '') + text;
      saveDraft();
      if (view === 'add') render();
    },
    onPhoto: (name) => {
      if (!draft) return;
      draft.photo = name;
      saveDraft();
      if (view === 'add') { const y = $('.scroll').scrollTop; render(); $('.scroll').scrollTop = y; }
    },
    onBackup: (info, message) => {
      db.backup = info;
      if (view === 'settings' || view === 'plan') render();
      if (message) toast(message);
    },
    onFolder: (info, found) => {
      window.App.onBackup(info, 'Backup folder set');
      if (found && !db.recipes.length) ask('Backup found', '<p class="muted">This folder holds an earlier backup. Bring your recipes back?</p>', 'Restore', () => A.restoreLatest());
    },
    onRestored: (message) => {
      load();
      if (firstTheme) {
        Object.assign(settings, { theme: firstTheme, themeAsked: true });
        firstTheme = null;
        keep('settings', settings);
        applyTheme();
      }
      go(view);
      toast(message);
      checkNames();
    },
    // a web page shared to the app, from a browser or elsewhere
    onLink: (text) => {
      const url = L.webAddress(text);
      if (!url) { toast('No web address found in what was shared.'); return; }
      Object.assign(web, { url, asked: '', problem: '' });
      keepWeb();
      if (saving) return;
      if (view === 'add' && draft) { draft.open = false; saveDraft(); }
      go('web');
      if (!settings.claudeTold) welcome(); // first-start questions still come first
    },
    onImport: (found) => {
      if (!mustRename) { showImport(found); return; }
      if (waitingImport) A.dropShared(waitingImport.token);
      waitingImport = found;
    },
    onImported: (message) => {
      load();
      if (view === 'add' && draft) { draft.open = false; saveDraft(); }
      filter = 'All';
      search = '';
      main = '';
      go('recipes');
      toast(message);
      checkNames();
    },
    toast
  };

  function askTheme() {
    sheetCard('<h2>Choose a look</h2><p class="muted">You can change it later in Settings.</p>' + themeChoices('firstTheme', 'Selected') +
      '<button class="primary" data-a="themeDone">Continue</button>');
  }
  // First start: the theme, then the Claude notice (until it has been read once); then, on an empty app, the backup question.
  function welcome() {
    if (settings.claudeTold) { offerBackup(); return; }
    if (!settings.themeAsked) { askTheme(); return; }
    sheetCard('<h2>Before you start</h2><p>To add recipes with Claude, you need the <strong>Claude app</strong> installed on this phone, signed in to a Claude account. A free account or any paid plan works.</p>' +
      (B ? '<p class="muted">When the share menu opens, choose Claude. If it isn’t there, choose Copy and paste the message into Claude.</p>' : '') +
      '<p class="muted">Without it you can still type recipes in yourself, or import ones shared with you.</p><button class="primary" data-a="claudeTold">Got it</button>');
  }
  function offerBackup() {
    if (!B && !db.recipes.length && !db.backup.folder) ask('Keep your recipes safe', '<p class="muted">Choose a backup folder, such as Documents / MealPrepr. If you have used this app before (also as Meal Planner), pick the same folder to bring your recipes back.</p>', 'Choose folder', () => A.chooseBackupFolder());
  }

  load();
  view = draft && draft.open ? 'add' : web.open ? 'web' : finder.open ? 'finder' : surprise.open && surprise.found ? 'surprise' : leftovers.open && leftovers.found ? 'leftovers' : surprise.open || leftovers.open ? 'recipes' : planView(view);
  render();
  checkNames();
  A.ready();
  if (!mustRename) welcome();
  // the app may have been closed while the owner was in Claude: bring the pop-up back
  if (!mustRename && settings.claudeTold && view === 'recipes' && surprise.open) showSurprise();
  else if (!mustRename && settings.claudeTold && view === 'recipes' && leftovers.open) showLeftovers();
})();
