// Original food artwork and the selectable styles, matching the design mock-ups.
(function (root) {
  'use strict';
  const O = ' stroke="#8A5A40" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const p = (d, fill, extra) => '<path d="' + d + '" fill="' + fill + '"' + (extra === undefined ? O : extra) + '/>';
  const c = (x, y, r, fill, extra) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (extra || '') + '/>';

  const FOOD = {
    tomato: p('M0 30C-34 8 -30 -22 -10 -20Q0 -19 0 -14Q0 -19 10 -20C30 -22 34 8 0 30Z', '#D9604C') +
      p('M-18 -20L-4 -16L0 -30L6 -16L20 -20L8 -10L-8 -10Z', '#6F9A5C') +
      [[-13, -4], [0, 2], [13, -4], [-7, 11], [8, 12], [0, 20]].map((q) => c(q[0], q[1], 1.8, '#FFE59A')).join(''),
    bread: p('M-48 20V-4C-62 -34 -22 -36 0 -34C22 -36 62 -34 48 -4V20Q48 28 40 28H-40Q-48 28 -48 20Z', '#D99A5B') +
      p('M-24 -26l10 18M0 -29l10 18M24 -26l10 18', 'none', ' stroke="#F6D9A8" stroke-width="6" stroke-linecap="round"'),
    bowl: p('M-24 -40q-12 -12 0 -24t0 -22M4 -42q-12 -12 0 -24t0 -22M30 -40q-12 -12 0 -24', 'none', ' stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"') +
      p('M-40 -6Q-30 -34 0 -32T40 -6Z', '#FFFDF5') + p('M-46 -8H46Q42 34 0 36T-46 -8Z', '#9CC3E0') +
      p('M-38 8Q0 20 38 8', 'none', ' stroke="#FFFAF0" stroke-width="4"') + c(-8, -18, 7, '#F2C265') + c(14, -15, 6, '#B5CF8A'),
    jar: p('M0 -32Q8 -32 14 -22L34 14Q42 30 24 30H-24Q-42 30 -34 14L-14 -22Q-8 -32 0 -32Z', '#FFFDF5') + p('M-13 8H13V30H-13Z', '#3F5C40')
  };
  const put = (name, x, y, r, s) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')">' + FOOD[name] + '</g>';

  function ghibliScene() {
    let cloth = '';
    for (let i = 0; i < 8; i++) cloth += '<rect x="' + i * 52 + '" y="672" width="26" height="180" fill="#E8927C" opacity=".16"/>';
    [698, 750, 802].forEach((y) => { cloth += '<rect x="-10" y="' + y + '" width="410" height="26" fill="#E8927C" opacity=".16"/>'; });
    const clouds = [[330, 560, 40], [366, 548, 34], [298, 576, 26], [386, 584, 36]].map((q) => c(q[0], q[1], q[2], '#fff', ' opacity=".6"')).join('');
    return '<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + clouds +
      p('M-10 668Q50 650 100 666T200 662T300 668T400 654V850H-10Z', '#FFF4E0', '') + cloth +
      put('bread', 58, 658, -8, 0.9) + put('bowl', 334, 662, 0, 0.9) + put('tomato', 24, 735, 18, 0.8) + put('jar', 366, 738, 10, 0.7) + '</svg>';
  }

  // ---------- Kurzgesagt-inspired: flat, bright food floating in a starry sky ----------
  const flat = (d, fill) => '<path d="' + d + '" fill="' + fill + '"/>';
  const at = (x, y, r, s, body) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')">' + body + '</g>';
  const spot = (radius, deg) => {
    const a = deg * Math.PI / 180;
    return (radius * Math.cos(a)).toFixed(1) + ' ' + (radius * Math.sin(a)).toFixed(1);
  };
  function citrus(r, rind, pith, flesh) {
    let out = c(0, 0, r, rind) + c(0, 0, (r * 0.88).toFixed(1), pith);
    const inner = r * 0.78;
    for (let i = 0; i < 8; i++) {
      out += flat('M0 0L' + spot(inner, i * 45 + 4) + 'A' + inner.toFixed(1) + ' ' + inner.toFixed(1) + ' 0 0 1 ' + spot(inner, i * 45 + 41) + 'Z', flesh);
    }
    return out + c(0, 0, (r * 0.1).toFixed(1), pith);
  }
  function donut() {
    const sprinkles = [['#FFC93C', -34, -14, 30], ['#20E3C2', -10, -37, -20], ['#FFFFFF', 24, -30, 50], ['#38C6FF', 37, 2, -60], ['#FFC93C', 22, 31, 15], ['#FFFFFF', -14, 35, -40], ['#A8F25A', -36, 16, 70]];
    return '<circle r="38" fill="none" stroke="#E8A45C" stroke-width="30"/><circle r="37" fill="none" stroke="#FF5C8A" stroke-width="22"/>' +
      sprinkles.map((q) => '<rect x="-6" y="-2" width="12" height="4" rx="2" fill="' + q[0] + '" transform="translate(' + q[1] + ' ' + q[2] + ') rotate(' + q[3] + ')"/>').join('');
  }
  const SPACE_FOOD = {
    avocado: () => flat('M0 -44C18 -44 18 -18 28 -2C44 24 26 46 0 46S-44 24 -28 -2C-18 -18 -18 -44 0 -44Z', '#2E8B57') +
      flat('M0 -36C12 -36 13 -14 21 0C34 22 20 38 0 38S-34 22 -21 0C-13 -14 -12 -36 0 -36Z', '#D6F27A') + c(0, 14, 15, '#A8663A') + c(-5, 9, 4, '#D08A55'),
    pizza: () => flat('M0 46L-34 -24Q0 -44 34 -24Z', '#FFC93C') + flat('M-36 -26Q0 -50 36 -26L32 -18Q0 -38 -32 -18Z', '#E8873C') +
      c(-10, -12, 9, '#FF4F5E') + c(13, -5, 7, '#FF4F5E') + c(0, 17, 7, '#FF4F5E'),
    broccoli: () => '<rect x="-8" y="0" width="16" height="30" rx="6" fill="#8FD14F"/>' + c(-17, -2, 15, '#1FA66A') + c(17, -2, 15, '#1FA66A') + c(0, -14, 19, '#2FC47E'),
    tomato: () => c(0, 0, 20, '#FF4F5E') + flat('M0 -20A20 20 0 0 1 0 20A14 20 0 0 0 0 -20Z', '#D9344F') + flat('M-10 -19L-2 -17L0 -27L4 -17L12 -19L4 -12H-4Z', '#20E3C2')
  };
  function kurzScene() {
    let stars = '';
    for (let i = 0; i < 46; i++) {
      stars += c((4 + 97 * i) % 383, (8 + 151 * i) % 760, [1, 1.7, 2.4][i % 3], '#fff', ' opacity="' + [0.35, 0.5, 0.65, 0.8][i % 4] + '"');
    }
    // the top fruit is anchored to the top corner so tall and short screens both show it
    const sun = '<svg class="sun" viewBox="-40 -40 80 80" aria-hidden="true">' + c(0, 0, 36, '#FFC93C', ' opacity=".22"') + citrus(26, '#FFC93C', '#FFF6C8', '#FFE14D') + '</svg>';
    return '<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + stars +
      at(390, 725, 12, 1, citrus(92, '#FF9F5A', '#FFE3C2', '#FF8A2A')) + at(34, 680, 0, 0.75, donut()) + at(92, 738, -22, 0.7, SPACE_FOOD.avocado()) +
      at(318, 650, 28, 0.5, SPACE_FOOD.pizza()) + at(24, 590, -15, 0.4, SPACE_FOOD.broccoli()) + at(372, 598, 0, 0.5, SPACE_FOOD.tomato()) + '</svg>' + sun;
  }

  // ---------- Meal Prepr main theme: the logo's happy bowl and menu calendar ----------
  const PLUM = '#3A2A3F';
  const line = (width) => ' stroke="' + PLUM + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round"';
  // eyes, smile and rosy cheeks, centred on (x, y)
  const face = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + c(-10, 0, 2.8, PLUM) + c(10, 0, 2.8, PLUM) +
    p('M-7 5Q0 12 7 5', 'none', line(2.8)) + c(-17, 5, 3, '#FF6F61', ' opacity=".7"') + c(17, 5, 3, '#FF6F61', ' opacity=".7"') + '</g>';
  // the bowl as drawn in the logo (make_icon.py), centred on its rim
  const happyBowl = () => '<g transform="translate(-50 -50)">' +
    p('M39 32C35 28.5 42.5 25.5 39 22M50 30C45.5 26.5 54 23.5 50 20M61 32C57 28.5 64.5 25.5 61 22', 'none', ' stroke="#6CC4DC" stroke-width="3.6" stroke-linecap="round"') +
    c(34, 48, 9, '#6BBF59', line(2.4)) + c(66, 47, 8, '#E5533D', line(2.4)) + c(50, 46, 12, '#fff', line(2.4)) + c(50, 45, 5, '#FFC93C', line(2.4)) +
    p('M20 50H80C80 68 67 80 50 80C33 80 20 68 20 50Z', '#FF9F45', line(2.4)) + face(50, 61, 1) + '</g>';
  const calendar = () => p('M-36 -24Q-36 -34 -26 -34H26Q36 -34 36 -24V24Q36 34 26 34H-26Q-36 34 -36 24Z', '#FFF9EF', line(2.5)) +
    p('M-36 -18V-24Q-36 -34 -26 -34H26Q36 -34 36 -24V-18Z', '#2D3B33', line(2.5)) +
    p('M-18 -40V-28M18 -40V-28', 'none', ' stroke="#FFF9EF" stroke-width="6" stroke-linecap="round"') +
    [-6, 8, 22].map((y) => [-20, -6, 8, 22].map((x) => c(x - 1, y - 2, 3.5, '#E8604C')).join('')).join('');
  function preprScene() {
    return '<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      p('M-10 676Q60 650 140 672T290 668T400 656V850H-10Z', '#E8604C', '') +
      at(50, 668, -12, 0.95, calendar()) + at(326, 650, 6, 1.35, happyBowl()) +
      at(28, 742, 16, 0.7, FOOD.tomato) + at(368, 736, -14, 1, c(0, 0, 22, '#fff', line(2.5)) + c(0, 0, 10, '#FFC93C', line(2.5))) + '</svg>';
  }
  const P = line(2.5);
  const q = (d, fill) => p(d, fill, P);
  const oval = (y, rx, fill) => '<ellipse cx="32" cy="' + y + '" rx="' + rx + '" ry="8" fill="' + fill + '"' + P + '/>';
  const steam = (d) => p(d, 'none', ' stroke="#fff" stroke-width="3.5" stroke-linecap="round"');
  const HAPPY = {
    Breakfast: oval(48, 25, '#F2A65A') + oval(36, 24, '#FFC27A') + q('M25 24H40V34H25Z', '#FFF3A8') + face(32, 47, 0.65),
    Lunch: q('M7 42L32 8L57 42Z', '#FFF0CF') + q('M7 42H57V48H7Z', '#6BBF59') + q('M9 48H55V57Q55 60 51 60H13Q9 60 9 57Z', '#FFF0CF') + face(32, 29, 0.65),
    Dinner: steam('M22 18q-6 -5 0 -11M32 17q-6 -5 0 -11M42 18q-6 -5 0 -11') + q('M14 34Q20 20 32 22T50 34Z', '#fff') + q('M6 34H58Q56 58 32 58T6 34Z', '#FF9F45') + face(32, 43, 0.75),
    Snacks: c(32, 33, 25, '#FFE0A8', P) + [[20, 20], [36, 15], [48, 26], [17, 43], [45, 48]].map((d) => c(d[0], d[1], 2.6, '#8A5A40')).join('') + face(32, 31, 0.85),
    Dessert: q('M15 36H49L44 59H20Z', '#FF9F45') + q('M12 37Q7 27 18 25Q17 15 32 15T46 25Q57 27 52 37Z', '#FFF1F4') + c(32, 11, 5, '#E5533D', P) + face(32, 45, 0.65),
    Cocktails: q('M16 18H48L43 52Q42 57 36 57H28Q22 57 21 52Z', '#E6F7FF') + p('M19 31H45L42 51Q41 54 36 54H28Q23 54 22 51Z', '#FFC93C', '') + q('M38 18L46 5', 'none') + c(19, 17, 8, '#6BBF59', P) + face(32, 39, 0.65)
  };

  // ---------- styles ----------
  const CATS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Dessert', 'Cocktails'];
  const byCat = (list) => CATS.reduce((o, cat, i) => { o[cat] = list[i]; return o; }, {});
  // colors: category tiles and bars. ink: category text on the background. top/dock: phone's status and navigation bars.
  const THEMES = {
    prepr: {
      name: 'MealPrepr Main Theme', about: 'The happy bowl and menu calendar', top: '#E8604C', dock: '#E8604C', swatch: ['#E8604C', '#FFF9EF', '#FF9F45'],
      colors: byCat(['#FFC93C', '#8FD17F', '#E8604C', '#6CC4DC', '#FF9DB0', '#B9A6E0']),
      ink: byCat(['#855700', '#2F6B27', '#B03020', '#1F6578', '#A62F55', '#59428F'])
    },
    ghibli: {
      name: 'Cartoon theme', about: 'Soft sky and picnic cloth', top: '#D6ECF1', dock: '#2E3A2E', swatch: ['#D6ECF1', '#F2C265', '#E8927C'],
      colors: byCat(['#F2C265', '#8FC3B5', '#E8927C', '#B9ACDC', '#EDAFBD', '#9CC3E0']),
      ink: byCat(['#775000', '#235F52', '#8E3A27', '#4F4285', '#87364F', '#285C82'])
    },
    kurz: {
      name: 'Dark theme', about: 'Bright food in a night sky', top: '#15133C', dock: '#1D1A4D', swatch: ['#15133C', '#FFC93C', '#FF5C8A'],
      colors: byCat(['#FFC93C', '#20E3C2', '#FF5C8A', '#9D8CFF', '#FF7BD0', '#38C6FF']),
      ink: byCat(['#FFC93C', '#20E3C2', '#FF7BA0', '#B9ACFF', '#FF9ADB', '#6FD3FF'])
    },
    light: {
      name: 'Light theme', about: 'Plain and clean', top: '#F1F2F7', dock: '#FFFFFF', swatch: ['#F1F2F7', '#FFB224', '#171924'],
      colors: byCat(['#FFB224', '#3FD0C0', '#FF6B57', '#9B8CFF', '#FF7EB6', '#5AB0FF']),
      ink: byCat(['#8A5200', '#006B5F', '#B83220', '#4F3FC0', '#A8215E', '#1D5FA8'])
    }
  };
  const themeId = (id) => (Object.prototype.hasOwnProperty.call(THEMES, id) ? id : 'ghibli');
  const scene = (id) => ({ prepr: preprScene, ghibli: ghibliScene, kurz: kurzScene, light: () => '' })[themeId(id)]();

  const K = ' stroke="#2B1B12" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const k = (d, fill) => p(d, fill, K);
  const ell = (y, rx, fill) => '<ellipse cx="32" cy="' + y + '" rx="' + rx + '" ry="8" fill="' + fill + '"' + K + '/>';
  const ICONS = {
    Breakfast: ell(48, 24, '#E8A45C') + ell(38, 23, '#F2BD72') + ell(28, 22, '#F8D08C') + k('M26 19H39V29H26Z', '#FFF3A8'),
    Lunch: k('M8 40L32 10L56 40Z', '#F8DDA8') + k('M8 40H56V46H8Z', '#7FC95A') + k('M10 46H54V51H10Z', '#E8604C') + k('M8 51H56V55Q56 58 52 58H12Q8 58 8 55Z', '#F8DDA8'),
    Dinner: k('M22 22q-6 -6 0 -12M32 22q-6 -6 0 -12M42 22q-6 -6 0 -12', 'none') + k('M12 34Q18 22 32 24T52 34Z', '#FFF8E1') + k('M8 34H56Q52 56 32 56T8 34Z', '#fff'),
    Snacks: k('M10 16L40 10L46 40L16 46Z', '#F2C265') + c(40, 42, 16, '#F8D9A0', K) + p('M36 40h.1M45 37h.1M40 49h.1M20 24h.1M30 22h.1', 'none', ' stroke="#2B1B12" stroke-width="4" stroke-linecap="round"'),
    Dessert: k('M16 34H48L43 57H21Z', '#FFE3A3') + k('M13 35Q8 25 19 23Q18 13 32 13T45 23Q56 25 51 35Z', '#FFF1F4') + c(32, 11, 5, '#E8483C', K),
    Cocktails: k('M10 12H54L32 36Z', '#E6F7FF') + k('M32 36V54M20 56H44', 'none') + k('M25 20L44 6', 'none') + c(29, 20, 5, '#9CCB4A', K)
  };
  const PLATE = '<svg width="52" height="52" viewBox="0 0 52 52" fill="none" stroke="#17130A" stroke-width="2" aria-hidden="true"><circle cx="26" cy="26" r="22"/><circle cx="26" cy="26" r="13"/></svg>';
  const icon = (cat, theme) => {
    if (theme === 'light') return PLATE;
    const set = theme === 'prepr' ? HAPPY : ICONS;
    return '<svg width="68" height="68" viewBox="0 0 64 64" aria-hidden="true">' + (set[cat] || set.Dinner) + '</svg>';
  };
  const mic = '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#17130A" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  // the Leftovers button: a chicken wing
  const wing = '<svg class="wing" viewBox="0 0 32 32" aria-hidden="true"><path fill="#FFF6E0" stroke="#2B1B12" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" d="M9.5 17.2 6.2 16.4C6.4 14.6 5 13.4 3.6 13.9 1.9 14.5 1.7 16.7 3.2 17.6 1.9 18.8 2.3 21 4.1 21.3 5.7 21.6 6.8 20.4 6.7 19.2L9.8 20.8Z"/><path fill="#E8933A" stroke="#2B1B12" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" d="M8.4 16.8C11.5 13.9 15.3 14.6 17.6 15.2 19.1 15.5 19.8 14.6 19.5 13.1 18.9 10.2 17 8.6 12.6 4.2 16.8 3.4 19.3 2.2 22.6 3.1 27 4.4 29.6 9.2 29.5 15.4 29.4 23.2 25.6 28.3 20 28.5 14.6 28.7 9.4 25.2 8.2 20.6 7.8 19 7.8 17.6 8.4 16.8Z"/><path fill="none" stroke="#2B1B12" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" d="M19.5 15c2.2 1.4 3.9 3.4 4.3 5.8M19.3 7.6c2 .2 3.6 1 4.8 2.4"/><path fill="#F6C163" d="M11.2 19.8c1-2.1 3.2-3.1 5.8-2.8-1.6 1.1-3.2 2.4-4.2 4.1-1 .4-1.9-.3-1.6-1.3Z"/></svg>';

  root.Art = { THEMES, themeId, scene, icon, mic, wing };
})(this);
