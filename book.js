// Every PDF: two half-page columns on A4, all in the same type sizes. Shopping list, menu and recipes.
// Pages are laid out here, not left to the printer, so recipes stay whole and sit side by side.
// Recipes print as recipe cards (picture and colour), or text only when `parts.plain` is set.
(function (root) {
  'use strict';
  const L = root.Logic;
  const MM = 96 / 25.4; // CSS pixels in a millimetre
  const TALL = 270; // millimetres of content on one page, clear of printer margins
  const GAP = 6.5; // between two recipes stacked in a column
  const SIZES = [{ name: '', photo: 45 }, { name: 'tight', photo: 36 }, { name: 'tighter', photo: 28 }];
  const WIDE = 91; // recipe width inside its half page

  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const line = (left, right) => '<div class="line"><span>' + esc(left) + '</span><span>' + esc(right) + '</span></div>';
  const page = (left, right) => '<div class="a4"><div class="cols"><div class="col">' + left + '</div><div class="col">' + right + '</div></div></div>';
  const book = (pages) => ({ html: '<div class="book">' + pages.join('') + '</div>', pages: pages.length });

  // The size of a photo is needed before its recipe can be measured.
  function loadPhoto(url) {
    return new Promise((done) => {
      if (!url) { done(null); return; }
      const img = new Image();
      const timer = setTimeout(() => done(null), 8000);
      img.onload = () => { clearTimeout(timer); done(img.naturalHeight ? { url, shape: img.naturalWidth / img.naturalHeight } : null); };
      img.onerror = () => { clearTimeout(timer); done(null); };
      img.src = url;
    });
  }
  const loadFonts = () => Promise.all(['400 10pt Nunito', '700 10pt Nunito', '700 12pt Lora'].map((f) => document.fonts.load(f))).catch(() => {});

  // Height in millimetres of some content, laid out exactly as it will print.
  function measurer() {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden';
    document.body.appendChild(host);
    return {
      height: (kind, html) => {
        host.innerHTML = '<div class="book"><div class="' + kind + '">' + html + '</div></div>';
        return host.firstChild.firstChild.getBoundingClientRect().height / MM;
      },
      done: () => host.remove()
    };
  }

  // A recipe as a list of pieces that may be separated if it cannot fit one column.
  // Text only: no pictures, colour or shapes.
  const plain = {
    kind: 'recipe',
    pieces(meal) {
      const list = [{ part: 'top', html: '<h2>' + esc(meal.name) + '</h2><div class="sub">' + esc(meal.cat + '. Serves ' + meal.serves + '.') + '</div>' }];
      meal.ingredients.forEach((i, n) => list.push({ part: 'ing', html: (n ? '' : '<h3>Ingredients</h3>') + line(i[0], i[1]) }));
      meal.steps.forEach((s, n) => list.push({ part: 'step', html: (n ? '' : '<h3>Method</h3>') + '<ol start="' + (n + 1) + '"><li>' + esc(s) + '</li></ol>' }));
      if (meal.note) list.push({ part: 'note', html: '<div class="sub note">' + esc(meal.note) + '</div>' });
      return list;
    },
    continued: (meal) => ({ part: 'top', html: '<h2>' + esc(meal.name) + '</h2><div class="sub">Continued</div>' }),
    render: (list) => list.map((p) => p.html).join('')
  };

  // A landscape picture fills the top of the card. A square or tall one is shown whole, so the dish is not cut off.
  function banner(photo, height) {
    if (!photo) return '';
    return '<div class="pc-pic" style="height:' + height + 'mm"><img alt="" class="' + (photo.shape >= 1.15 ? 'fill' : 'whole') + '" src="' + esc(photo.url) + '"></div>';
  }

  // The recipe card: picture, labels, name, ingredients on a tinted panel, numbered method.
  const card = {
    kind: 'recipe carded',
    pieces(meal, photo, size) {
      const chips = '<div class="pc-chips"><span class="pc-type">' + esc(meal.cat) + '</span><span class="pc-serves">' + esc('Serves ' + meal.serves) + '</span></div>';
      const list = [{ part: 'top', picture: banner(photo, size.photo + 3), html: chips + '<h2>' + esc(meal.name) + '</h2>' }];
      meal.ingredients.forEach((i, n) => list.push({ part: 'ing', html: (n ? '' : '<h3>Ingredients</h3>') + line(i[0], i[1]) }));
      meal.steps.forEach((s, n) => list.push({ part: 'step', html: (n ? '' : '<h3>Method</h3>') + '<div class="pc-step"><span class="pc-num">' + (n + 1) + '</span><span>' + esc(s) + '</span></div>' }));
      if (meal.note) list.push({ part: 'note', html: '<div class="sub note">' + esc(meal.note) + '</div>' });
      return list;
    },
    continued: (meal) => ({ part: 'top', html: '<h2>' + esc(meal.name) + '</h2><div class="sub">Continued</div>' }),
    render(list) {
      const of = (part) => list.filter((p) => p.part === part).map((p) => p.html).join('');
      const ing = of('ing');
      return '<div class="pc">' + (list[0].picture || '') + '<div class="pc-pad">' + of('top') + (ing ? '<div class="pc-box">' + ing + '</div>' : '') + of('step') + of('note') + '</div></div>';
    }
  };

  // Splits pieces into runs that each fit the page height. next() starts each later run.
  function runs(list, fits, next) {
    const out = [];
    let run = [];
    list.forEach((piece) => {
      if (run.length && !fits(run.concat(piece))) {
        out.push(run);
        run = [next(), piece];
      } else run.push(piece);
    });
    out.push(run);
    return out;
  }

  // Full size if it fits one column; otherwise smaller; only then carried over to the next column.
  function recipeBlocks(meal, photo, style, m) {
    const named = (size) => (style.kind + ' ' + size.name).trim();
    for (let i = 0; i < SIZES.length; i++) {
      const kind = named(SIZES[i]);
      const html = style.render(style.pieces(meal, photo, SIZES[i]));
      const height = m.height(kind, html);
      if (height <= TALL) return [{ kind, html, height }];
    }
    const kind = named(SIZES[1]);
    const parts = runs(style.pieces(meal, photo, SIZES[1]), (run) => m.height(kind, style.render(run)) <= TALL, () => style.continued(meal));
    return parts.map((run) => { const html = style.render(run); return { kind, html, height: m.height(kind, html), fresh: true }; });
  }

  function recipePages(meals, photos, style, m) {
    const blocks = [];
    meals.forEach((meal, i) => { recipeBlocks(meal, photos[i], style, m).forEach((b) => blocks.push(b)); });
    const columns = L.packColumns(blocks, TALL, GAP);
    const pages = [];
    for (let i = 0; i < columns.length; i += 2) {
      const html = [columns[i], columns[i + 1] || []].map((c) => c.map((n) => '<div class="' + blocks[n].kind + '">' + blocks[n].html + '</div>').join(''));
      pages.push(page(html[0], html[1]));
    }
    return pages;
  }

  // A list runs in order down the left half of a page, then down the right half, then onto the next page.
  function listPages(title, subtitle, groups, m) {
    const columns = [];
    let column = title ? '<h2>' + esc(title) + '</h2><div class="sub">' + esc(subtitle) + '</div>' : '';
    let rows = 0;
    groups.forEach((group) => group.items.forEach((item, n) => {
      const row = item.bold ? '<div class="line total"><span>' + esc(item.name) + '</span><span>' + esc(item.qty) + '</span></div>' : line(item.name, item.qty);
      const piece = (n || !group.name ? '' : (group.store ? '<h2 class="store">' + esc(group.store) + '</h2>' + (group.storeNote ? '<div class="sub">' + esc(group.storeNote) + '</div>' : '') : '') + '<h3>' + esc(group.name) + '</h3>') + row;
      if (rows && m.height('list', column + piece) > TALL) {
        columns.push(column);
        column = (group.name ? '<h3>' + esc(group.name + (n ? ' (continued)' : '')) + '</h3>' : '') + row;
        rows = 1;
      } else {
        column += piece;
        rows++;
      }
    }));
    columns.push(column);
    const pages = [];
    const wrap = (c) => (c ? '<div class="list">' + c + '</div>' : '');
    for (let i = 0; i < columns.length; i += 2) pages.push(page(wrap(columns[i]), wrap(columns[i + 1])));
    return pages;
  }

  // The menu is a list too: the meals under their type, in menu order.
  function menuPages(meals, m) {
    const groups = [];
    meals.forEach((meal) => {
      if (!groups.length || groups[groups.length - 1].name !== meal.cat) groups.push({ name: meal.cat, items: [] });
      groups[groups.length - 1].items.push({ name: meal.name, qty: 'Serves ' + meal.serves });
    });
    return listPages('On the menu', meals.length + (meals.length === 1 ? ' meal' : ' meals'), groups, m);
  }

  // Measuring needs the print fonts, so each layout waits for them.
  function layOut(make) {
    const m = measurer();
    try {
      return book(make(m));
    } finally {
      m.done();
    }
  }
  // groups: [{name,items:[{name,qty}]}]
  const list = (title, subtitle, groups) => loadFonts().then(() => layOut((m) => listPages(title, subtitle, groups, m)));

  // meals: [{key,cat,name,serves,photo,ingredients:[[name,amount]],steps,note}]
  // The menu page lists every meal; a recipe is printed once for each number of people it is cooked for.
  // Text only exports have no pictures, so none are loaded.
  function build(meals, parts) {
    const cooks = parts.recipes ? meals.filter((meal, i) => meals.findIndex((o) => o.key === meal.key) === i) : [];
    const style = parts.plain ? plain : card;
    return Promise.all([loadFonts(), Promise.all(cooks.map((meal) => loadPhoto(parts.plain ? null : meal.photo)))]).then((loaded) =>
      layOut((m) => (parts.menu ? menuPages(meals, m) : []).concat(parts.recipes ? recipePages(cooks, loaded[1], style, m) : [])));
  }

  root.Book = { build, list };
})(this);
