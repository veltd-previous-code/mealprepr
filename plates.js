// Menu pictures made by the app: a table-top view put together from a layout and a few ingredients.
// Original artwork in the main theme's colours. Used to give a found recipe a picture; nothing here is stored.
(function (root) {
  'use strict';
  const PLUM = '#3A2A3F';
  const CREAM = '#FFF9EF';
  const CAT = { Breakfast: '#FFC93C', Lunch: '#8FD17F', Dinner: '#E8604C', Snacks: '#6CC4DC', Dessert: '#FF9DB0', Cocktails: '#B9A6E0' };

  // ---------- shapes ----------
  const edge = (w, c) => (w ? ' stroke="' + (c || PLUM) + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"' : '');
  const n1 = (v) => Math.round(v * 10) / 10;
  const P = (d, fill, w, c) => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + edge(w === undefined ? 1.8 : w, c) + '/>';
  const C = (x, y, r, fill, w, c) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" fill="' + fill + '"' + edge(w === undefined ? 1.8 : w, c) + '/>';
  const E = (x, y, rx, ry, fill, w) => '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + edge(w === undefined ? 1.8 : w) + '/>';
  const R = (x, y, wide, tall, rx, fill, w) => '<rect x="' + x + '" y="' + y + '" width="' + wide + '" height="' + tall + '" rx="' + rx + '" fill="' + fill + '"' + edge(w === undefined ? 1.8 : w) + '/>';
  const at = (x, y, body, s, r) => '<g transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + n1(r || 0) + ') scale(' + (s || 1) + ')">' + body + '</g>';
  const dots = (list, r, fill) => list.map((p) => C(p[0], p[1], r, fill, 0)).join('');
  // a coloured line with an outline
  const cord = (d, fill, wide) => P(d, 'none', (wide || 3) + 3) + P(d, 'none', wide || 3, fill);

  // ---------- families of shapes ----------
  const chunk = (fill, mark) => () => P('M-8 -5Q-2 -11 6 -7Q12 -2 8 5Q2 10 -6 7Q-12 1 -8 -5Z', fill) + P('M-4 -2q3 -3 7 -1', 'none', 1.5, mark);
  const cube = (fill, mark) => () => R(-8, -8, 16, 16, 4, fill) + P('M-4 -3q2 -2 5 -2', 'none', 1.5, mark);
  const leafy = (fill) => () => P('M-11 7C-12 -9 4 -13 13 -9C12 4 2 13 -11 7Z', fill) + P('M-11 7Q0 0 8 -6', 'none', 1.4);
  const frill = (fill, rib) => () => P('M-11 3Q-15 -5 -7 -6Q-7 -13 1 -10Q8 -13 9 -6Q16 -3 10 3Q12 11 3 9Q-3 14 -7 8Q-14 9 -11 3Z', fill) + P('M-5 3Q1 0 5 -5', 'none', 1.4, rib);
  const berry = (fill, shine) => () => C(-5, 3, 5, fill, 1.5) + C(5, 2, 5, fill, 1.5) + C(0, -5, 5, fill, 1.5) + dots([[-6.5, 1.5], [3.5, .5], [-1.5, -6.5]], 1.1, shine);
  const slice = (rind, flesh, mark) => () => C(0, 0, 10, rind) + C(0, 0, 7, flesh, 0) + mark;
  const spokes = (c) => P('M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3', 'none', 1.3, c);
  const seeds = (c, r) => dots([[0, -r], [r * .87, -r / 2], [r * .87, r / 2], [0, r], [-r * .87, r / 2], [-r * .87, -r / 2]], 1, c);
  const wedge = (rind, flesh) => () => P('M-12 -3H12A12 12 0 0 1 -12 -3Z', rind) + P('M-8.5 -1H8.5A8.5 7.5 0 0 1 -8.5 -1Z', flesh, 0) + P('M0 -1V6M0 -1L-6 4M0 -1L6 4', 'none', 1.3, rind);
  const scoop = (fill, mark) => () => P('M-10 4Q-13 -11 0 -11T10 4Q7 8 4 5Q1 10 -3 6Q-7 9 -10 4Z', fill) + P('M-5 -4q2 -4 6 -4', 'none', 1.5, mark);
  const drizzle = (fill) => () => cord('M-11 -5Q-4 -9 0 -3T9 -1Q12 4 4 5T-6 8', fill, 2.6);
  const nuts = (fill, mark) => () => [[-5, -3, -30], [6, -1, 40], [-1, 6, 80]].map((q) => at(q[0], q[1], E(0, 0, 6, 3.8, fill, 1.4) + P('M-3 0h6', 'none', 1, mark), 1, q[2])).join('');
  const beans = (fill, shine) => () => [[-6, -3, -35], [5, -5, 20], [-2, 5, 10], [8, 4, 65]].map((q) => at(q[0], q[1], E(0, 0, 5, 3.4, fill, 1.3) + C(-1.5, -1, 1, shine, 0), 1, q[2])).join('');
  const peas = (fill) => () => dots([], 0, fill) + [[-6, -2], [1, -6], [7, 0], [-1, 3], [-7, 6], [6, 7]].map((q) => C(q[0], q[1], 3.6, fill, 1.3)).join('');
  const sprig = (fill) => () => P('M0 10V-8', 'none', 1.8) + [[-5, -5, -40], [5, -3, 40], [-5, 3, -40], [5, 5, 40], [0, -10, 0]].map((q) => at(q[0], q[1], E(0, 0, 3.2, 5, fill, 1.3), 1, q[2])).join('');
  const needles = (fill) => () => cord('M-9 9L9 -9', '#8A5A40', 1) + [-6, -1, 4].map((k) => cord('M' + k + ' ' + -k + 'l-6 -3M' + k + ' ' + -k + 'l3 6', fill, 2)).join('');
  const spear = (stalk, tip) => () => cord('M-11 8L7 -6', stalk, 3.5) + cord('M-9 12L10 1', stalk, 3.5) + E(8, -7, 4.5, 3, tip, 1.4) + E(11, 0, 4.5, 3, tip, 1.4);
  const strands = (fill) => () => ['M-14 -6q5 -6 10 0t10 0t9 0', 'M-14 2q5 -6 10 0t10 0t9 0', 'M-12 10q5 -6 10 0t10 0t7 0'].map((d) => cord(d, fill, 3)).join('');
  const grains = (fill) => () => P('M-13 3Q-14 -9 -2 -10Q12 -11 13 0Q14 10 0 10Q-12 11 -13 3Z', fill) + [[-7, -3, 30], [0, -5, -20], [6, -2, 50], [-4, 3, -40], [4, 4, 15]].map((q) => at(q[0], q[1], P('M-2 0h4', 'none', 1.4), 1, q[2])).join('');

  // ---------- ingredients, centred on 0,0: id -> [drawing, colour it gives a sauce or drink] ----------
  const ING = {
    // meat, fish and eggs
    chicken: [chunk('#F6C992', '#C98A4E')],
    drumstick: [() => at(8, 8, R(-2, -3, 12, 6, 3, CREAM) + C(11, -3, 3.4, CREAM) + C(11, 3, 3.4, CREAM), 1, 40) + P('M-14 -8C-8 -19 10 -16 12 -3C13 7 6 11 -1 9C-11 9 -19 0 -14 -8Z', '#E39A4B') + P('M-8 -8q6 -5 11 -2', 'none', 1.8, '#FFD9A0')],
    turkey: [() => P('M-13 2C-12 -10 8 -12 13 -3C14 6 -8 12 -13 2Z', '#E8C39E') + P('M-7 -2Q0 -6 8 -2M-5 3Q1 0 6 3', 'none', 1.4, '#B98B66')],
    duck: [() => P('M-13 -1C-8 -12 10 -10 13 0C9 11 -10 10 -13 -1Z', '#C8705A') + P('M-11 -4Q0 -12 11 -3', 'none', 3.4, '#E9A04C')],
    beef: [() => P('M-15 -2C-13 -13 6 -14 13 -7C19 2 10 12 -1 10C-11 11 -17 6 -15 -2Z', '#9C4A3C') + P('M-8 -5l8 12M0 -8l8 12M-11 1l5 7', 'none', 2, '#5E2C28')],
    mince: [() => [[-7, -2], [0, -6], [7, -1], [-2, 3], [-8, 6], [6, 6]].map((q) => C(q[0], q[1], 4.6, '#A9603F', 1.3)).join('')],
    meatball: [() => [[-6, 3], [6, 4], [0, -6]].map((q) => C(q[0], q[1], 6, '#9C5A3C') + C(q[0] - 2, q[1] - 2, 1.3, '#D79A74', 0)).join('')],
    sausage: [() => at(-1, -5, R(-13, -4, 26, 9, 4.5, '#B5623F') + P('M-6 -2l3 4M3 -2l3 4', 'none', 1.4, '#6E3522'), 1, -18) + at(2, 6, R(-13, -4, 26, 9, 4.5, '#C46E45') + P('M-6 -2l3 4M3 -2l3 4', 'none', 1.4, '#6E3522'), 1, -8)],
    bacon: [() => cord('M-12 -5q6 -6 12 0t12 0', '#C4473F', 5) + cord('M-12 6q6 -6 12 0t12 0', '#C4473F', 5) + P('M-12 -5q6 -6 12 0t12 0M-12 6q6 -6 12 0t12 0', 'none', 1.6, '#F9D5C4')],
    ham: [() => C(0, 0, 11, '#F29C9C') + P('M-11 0A11 11 0 0 1 11 0', 'none', 3.2, '#FFE9E0') + C(2, 3, 2, '#FFE9E0', 0)],
    pork: [() => P('M-12 -6C-3 -15 14 -9 13 2C11 13 -4 12 -10 7C-16 3 -15 -3 -12 -6Z', '#E7A98B') + P('M-10 -5C-2 -12 11 -8 11 1', 'none', 3, '#FFE6D5') + P('M-5 1l7 4', 'none', 1.5, '#A8664C')],
    lamb: [() => cord('M4 4L15 13', CREAM, 3) + P('M-13 -3C-11 -14 7 -13 10 -3C12 6 3 11 -4 8C-11 8 -14 3 -13 -3Z', '#B85A4A') + C(-3, -3, 3.4, '#F6D2C0', 1.3)],
    salmon: [() => P('M-16 3C-15 -11 9 -13 16 -2C17 4 13 8 7 8H-10C-14 8 -16 7 -16 3Z', '#FF8F6E') + P('M-8 -7q-4 7 -2 14M1 -9q-4 8 -2 17M10 -6q-4 6 -2 13', 'none', 1.8, '#FFD8CB')],
    fish: [() => P('M-16 2C-12 -11 8 -11 15 -3C18 3 10 9 0 9C-9 9 -17 8 -16 2Z', '#F2B84E') + dots([[-8, -2], [-1, -5], [5, 0], [-3, 3], [9, -3]], 1.2, '#C9832B')],
    tuna: [() => P('M-12 -8H9L13 8H-9Z', '#C4505A') + P('M-10 -2H11M-9 4H12', 'none', 1.5, '#EFA7A8')],
    prawn: [() => P('M10 -6C0 -14 -13 -7 -11 3C-9 11 2 13 8 8L3 4C-1 6 -5 4 -5 0C-4 -5 3 -6 7 -1Z', '#FF9A76') + P('M-8 -5l4 4M-10 2h5M-5 9l2 -5', 'none', 1.3, '#FFE0D2') + P('M10 -6l5 -2l-3 6Z', '#E5533D', 1.4)],
    mussel: [() => P('M-12 6C-9 -9 5 -14 12 -9C10 5 -1 13 -12 6Z', '#34405E') + P('M-7 4C-4 -4 3 -8 8 -7C6 1 -1 7 -7 4Z', '#F4A24C', 1.3)],
    calamari: [() => [[-6, -2], [6, 3]].map((q) => C(q[0], q[1], 7, '#FFF1E4') + C(q[0], q[1], 3, '#E9C7B4', 1.3)).join('')],
    crab: [() => P('M-10 -4l-5 -5M10 -4l5 -5M-10 3l-6 3M10 3l6 3M-7 7l-3 6M7 7l3 6', 'none', 2.4) + E(0, 1, 11, 8, '#E5533D') + C(-4, -2, 1.5, PLUM, 0) + C(4, -2, 1.5, PLUM, 0)],
    scallop: [() => C(-5, -2, 7.5, '#FFF3DC') + C(-5, -2, 4, '#E8A659', 0) + C(7, 5, 6.5, '#FFF3DC') + C(7, 5, 3.4, '#E8A659', 0)],
    friedegg: [() => P('M-13 2C-17 -10 -2 -14 6 -11C17 -8 15 7 6 10C-3 14 -11 11 -13 2Z', '#FFFFFF') + C(1, -1, 5.6, '#FFB224') + C(-1, -3, 1.5, '#FFE39A', 0)],
    boiledegg: [() => at(-6, 0, E(0, 0, 7, 9.5, '#FFFFFF') + C(0, 1, 4, '#FFC93C', 1.2), 1, -20) + at(7, 2, E(0, 0, 7, 9.5, '#FFFFFF') + C(0, 1, 4, '#FFC93C', 1.2), 1, 25)],
    tofu: [() => at(-4, -3, cube('#FFF0C9', '#D9B36A')(), .9, -12) + at(6, 6, cube('#F6D58E', '#B9862F')(), .8, 14)],
    falafel: [() => [[-6, 1], [6, 3], [0, -6]].map((q) => C(q[0], q[1], 6, '#B98A3E') + dots([[q[0] - 2, q[1] - 1], [q[0] + 2, q[1] + 2]], 1.1, '#6F9A3C')).join('')],
    // beans and lentils
    kidneybean: [beans('#A0342F', '#E58A80')],
    blackbean: [beans('#3E3047', '#9C8AA8')],
    whitebean: [beans('#FFF1D2', '#FFFFFF')],
    chickpea: [peas('#E8BE6A')],
    lentil: [() => [[-8, -2], [-2, -6], [5, -4], [-4, 2], [3, 3], [9, 2], [-8, 6], [-1, 8], [7, 8]].map((q) => C(q[0], q[1], 3, '#C77B34', 1.1)).join('')],
    // vegetables
    tomato: [() => C(0, 1, 10, '#E5533D') + P('M-7 -6L-2 -5L0 -11L2 -5L7 -6L3 -2L-3 -2Z', '#6BBF59', 1.4), '#E5533D'],
    cherrytomato: [() => [[-6, 2], [6, 4], [1, -7]].map((q) => C(q[0], q[1], 5.6, '#E5533D', 1.5) + C(q[0] - 2, q[1] - 2, 1.3, '#FFB4A6', 0)).join(''), '#E5533D'],
    onion: [() => C(-3, -2, 8.5, '#FFF3E2') + C(-3, -2, 4.5, 'none', 1.3, '#C9A26B') + C(6, 5, 6.5, '#FFF3E2') + C(6, 5, 3, 'none', 1.3, '#C9A26B')],
    redonion: [() => C(-3, -2, 8.5, '#F6E3F0') + C(-3, -2, 5, 'none', 2, '#A64D8C') + C(6, 5, 6.5, '#F6E3F0') + C(6, 5, 3.4, 'none', 1.8, '#A64D8C')],
    springonion: [() => cord('M-11 9L-2 1', '#F4F1DC', 3) + cord('M-2 1L11 -10', '#5BAE4C', 3) + cord('M-8 12L1 5', '#F4F1DC', 3) + cord('M1 5L12 -2', '#5BAE4C', 3)],
    leek: [() => C(-5, -1, 7.5, '#DCEBB0') + C(-5, -1, 4, '#F4F6DC', 1.2) + C(6, 4, 7, '#CFE39A') + C(6, 4, 3.4, '#F4F6DC', 1.2), '#B5CF6A'],
    garlic: [() => P('M0 -11Q3 -6 8 -2Q13 8 3 10H-3Q-13 8 -8 -2Q-3 -6 0 -11Z', '#FFF6E8') + P('M-2 -4Q-6 2 -4 9M2 -4Q6 2 4 9', 'none', 1.2, '#C9A88A')],
    ginger: [() => P('M-11 2Q-13 -6 -5 -5Q-4 -12 3 -8Q6 -3 11 -4Q14 3 6 4Q6 11 -2 8Q-9 10 -11 2Z', '#E2BA79') + P('M-4 -5q3 3 2 7', 'none', 1.2, '#A97C3E'), '#E2BA79'],
    carrot: [() => [[-5, -3, 7], [6, 4, 6]].map((q) => C(q[0], q[1], q[2], '#FF9F45') + C(q[0], q[1], 2.4, '#FFC98A', 0)).join(''), '#FF9F45'],
    potato: [() => at(-4, -2, E(0, 0, 9, 7, '#E8C06A') + dots([[-3, -1], [3, 2]], 1.1, '#A97C3E'), 1, -25) + at(6, 6, E(0, 0, 7.5, 5.5, '#F2D28A'), 1, 20), '#F2D28A'],
    chips: [() => [[-7, -22], [-2, -5], [3, 12], [8, 28]].map((q) => at(q[0], 0, R(-2.6, -11, 5.2, 22, 2, '#FFD257', 1.4), 1, q[1])).join('')],
    sweetpotato: [() => at(-4, -2, E(0, 0, 9, 7, '#E7822F') + C(-1, 0, 3, '#F6A85E', 0), 1, -25) + at(6, 6, E(0, 0, 7.5, 5.5, '#F29443'), 1, 20), '#E7822F'],
    pumpkin: [() => P('M-12 6Q-8 -12 10 -9L12 -3Q-1 -2 -5 10Z', '#FF8F2E') + P('M-11 5Q-7 -10 9 -8', 'none', 2.4, '#4E7A3A') + dots([[-3, 0], [2, -3]], 1.1, '#FFE0B0'), '#FF9A2E'],
    redcap: [() => cord('M-10 -3Q0 -12 10 -3', '#E5533D', 4.5) + cord('M-9 8Q1 -1 11 8', '#E5533D', 4.5), '#E5533D'],
    greencap: [() => cord('M-10 -3Q0 -12 10 -3', '#4FA24A', 4.5) + cord('M-9 8Q1 -1 11 8', '#4FA24A', 4.5), '#6BBF59'],
    yellowcap: [() => cord('M-10 -3Q0 -12 10 -3', '#FFC93C', 4.5) + cord('M-9 8Q1 -1 11 8', '#FFC93C', 4.5), '#FFC93C'],
    chilli: [() => P('M-10 -6Q-3 -9 2 -3Q7 4 13 5Q5 13 -3 6Q-10 1 -10 -6Z', '#D93A2B') + P('M-10 -6q-3 -2 -3 -5', 'none', 2.4, '#4FA24A'), '#D93A2B'],
    broccoli: [() => P('M-4 2H5L4 13H-3Z', '#A9D977') + C(-7, 0, 6.4, '#4FA24A') + C(8, 0, 6.4, '#4FA24A') + C(0, -6, 7.6, '#4FA24A') + C(1, 2, 5, '#4FA24A', 0), '#6BBF59'],
    cauliflower: [() => P('M-4 2H5L4 13H-3Z', '#B7D98A') + C(-7, 0, 6.4, '#FFF3D6') + C(8, 0, 6.4, '#FFF3D6') + C(0, -6, 7.6, '#FFF3D6') + C(1, 2, 5, '#FFF3D6', 0), '#F6E3B0'],
    zucchini: [slice('#3F7F38', '#E4F2C4', seeds('#9BBF6A', 3.6)), '#9CC36A'],
    cucumber: [slice('#4FA24A', '#DDF3CC', seeds('#8FC27C', 3.6))],
    eggplant: [() => at(0, 0, P('M-4 -8C8 -14 15 -2 9 6C2 15 -13 12 -12 3C-11 -3 -9 -5 -4 -8Z', '#6B3D8A') + P('M5 -10L12 -13L11 -5Z', '#4FA24A', 1.4) + P('M-8 2q0 -5 5 -7', 'none', 1.6, '#B592CC'))],
    mushroom: [() => P('M-3 1H4V10Q0 13 -3 10Z', '#FFF3DF') + P('M-12 2Q-11 -11 0 -11T12 2Q0 5 -12 2Z', '#C99C70') + dots([[-5, -4], [4, -6]], 1.3, '#EFD8BC'), '#C99C70'],
    corn: [() => at(0, 0, R(-13, -6, 26, 12, 6, '#FFD23F') + P('M-7 -5V5M-1 -6V6M5 -6V6M-12 0H12', 'none', 1, '#C99A12'), 1, -25), '#FFD23F'],
    peas: [peas('#7CC455'), '#7CC455'],
    greenbean: [() => cord('M-12 -4Q0 -11 11 -5', '#5BAE4C', 3.2) + cord('M-11 3Q0 -3 12 2', '#5BAE4C', 3.2) + cord('M-9 10Q2 5 11 9', '#5BAE4C', 3.2)],
    snowpea: [() => [[-3, -4, -20], [3, 5, 5]].map((q) => at(q[0], q[1], P('M-12 0Q0 -9 12 0Q0 6 -12 0Z', '#8BD060') + dots([[-4, -1], [1, -1.5], [6, -1]], 1.4, '#C6EBA6'), 1, q[2])).join('')],
    spinach: [() => at(-4, -2, leafy('#3F8F44')(), .9, -10) + at(6, 5, leafy('#4FA24A')(), .75, 50), '#5FA84A'],
    lettuce: [frill('#9BD65F', '#4E8A2E')],
    rocket: [() => cord('M-10 9Q0 -2 10 -10', '#3F8F44', 2) + cord('M-4 3q-8 -1 -8 -8M1 -3q-4 -6 0 -9M2 -1q7 1 9 -3M-2 3q4 5 8 3', '#4FA24A', 2.6)],
    cabbage: [frill('#CBE8A0', '#7FA352')],
    redcabbage: [frill('#9B5C9E', '#E3C3E4'), '#9B5C9E'],
    bokchoy: [() => P('M-4 12Q-8 2 -3 -2H3Q8 2 4 12Z', '#EFF6DA') + at(-5, -5, leafy('#3F8F44')(), .7, -40) + at(5, -5, leafy('#4FA24A')(), .7, 10)],
    kale: [frill('#2F6B3A', '#9CC98F')],
    avocado: [() => P('M0 -12C7 -12 7 -3 10 2C14 9 8 12 0 12S-14 9 -10 2C-7 -3 -7 -12 0 -12Z', '#4E7A33') + P('M0 -8C4 -8 4 -2 7 2C10 8 5 9 0 9S-10 8 -7 2C-4 -2 -4 -8 0 -8Z', '#D9EC8E', 0) + C(0, 3, 4, '#8A5A32', 1.4), '#B5CF5A'],
    beetroot: [slice('#7A1F4E', '#B8336F', C(0, 0, 4, 'none', 1.2, '#E78AB4')), '#B8336F'],
    radish: [slice('#E5446A', '#FFF3F5', seeds('#F2B7C4', 3.4))],
    asparagus: [spear('#7CB851', '#4F8A38'), '#8FC45A'],
    celery: [() => cord('M-11 6Q-2 -4 11 -7', '#BCDD8B', 5) + P('M-10 5Q-2 -3 10 -6', 'none', 1.2, '#6E9A45') + at(12, -9, leafy('#6BBF59')(), .45)],
    fennel: [() => P('M-8 3Q-10 -6 0 -4Q10 -6 8 3Q6 12 0 11Q-6 12 -8 3Z', '#EAF4D5') + cord('M-3 -5L-8 -13M3 -5L8 -13', '#7CB851', 2)],
    olive: [() => [[-6, -2, '#4A3A52'], [6, 3, '#7F8F35']].map((q) => E(q[0], q[1], 6, 7, q[2]) + C(q[0], q[1] - 2, 2, '#E5533D', 1.2)).join('')],
    // herbs
    basil: [leafy('#4FA24A'), '#6BA83E'],
    coriander: [() => cord('M0 11V0', '#5BAE4C', 1.5) + at(-5, -3, frill('#6BBF59', '#3F7F38')(), .55) + at(6, -2, frill('#6BBF59', '#3F7F38')(), .55) + at(0, -8, frill('#7CC455', '#3F7F38')(), .55)],
    parsley: [() => at(-4, -1, frill('#3F8F44', '#A7D79C')(), .7) + at(6, 3, frill('#4FA24A', '#A7D79C')(), .6)],
    mint: [() => at(-4, 2, leafy('#6BC98A')(), .75, -45) + at(5, -3, leafy('#52B573')(), .75, 15), '#7FD1A0'],
    rosemary: [needles('#3F7F5A')],
    thyme: [sprig('#6E9A5C')],
    // rice, pasta, bread
    rice: [grains('#FFFDF5')],
    noodles: [strands('#FFE08A')],
    spaghetti: [strands('#F6C95A')],
    penne: [() => [[-6, -4, -30], [6, -1, 25], [-1, 7, -8]].map((q) => at(q[0], q[1], P('M-7 -3.5H9L7 3.5H-9Z', '#F6C95A', 1.5) + P('M-4 -1H5M-5 1H4', 'none', 1, '#C99A2E'), 1, q[2])).join('')],
    gnocchi: [() => [[-6, -3], [6, 0], [-2, 7]].map((q) => E(q[0], q[1], 6, 4.6, '#F8DC8C') + P('M' + (q[0] - 2) + ' ' + (q[1] - 2) + 'v4M' + (q[0] + 2) + ' ' + (q[1] - 2) + 'v4', 'none', 1, '#C9A445')).join('')],
    couscous: [() => P('M-12 3Q-13 -9 0 -9T12 3Q0 11 -12 3Z', '#F6D77E') + dots([[-6, -2], [0, -4], [5, -1], [-3, 2], [3, 4], [-8, 3], [8, 3]], 1.2, '#C99A2E')],
    oats: [() => [[-6, -3, -30], [5, -4, 35], [-2, 5, 5], [8, 5, -50]].map((q) => at(q[0], q[1], E(0, 0, 5, 3.2, '#E9CF9C', 1.3) + P('M-3 0h6', 'none', 1, '#A98A52'), 1, q[2])).join(''), '#E9CF9C'],
    bread: [() => P('M-11 10V-3Q-15 -12 -3 -11H3Q15 -12 11 -3V10Z', '#E9AE5E') + P('M-7 7V-3Q-9 -8 -2 -7H2Q9 -8 7 -3V7Z', '#FFE4B0', 0)],
    tortilla: [() => C(0, 0, 11, '#F6DDA8') + dots([[-4, -3], [3, 2], [-1, 5], [5, -5]], 1.4, '#C99452')],
    dumpling: [() => P('M-12 6Q-11 -10 0 -10T12 6Q0 11 -12 6Z', '#FFF1D8') + P('M-6 -6l2 4M0 -9v4M6 -6l-2 4', 'none', 1.3, '#C9A573')],
    pastry: [() => P('M-12 8Q-6 -14 12 -8Q10 8 -12 8Z', '#EBAE52') + P('M-6 3Q-1 -6 8 -6', 'none', 1.5, '#A96F22')],
    // dairy
    cheese: [() => P('M-12 7V-2L10 -9L12 7Z', '#FFD23F') + dots([[-5, 2], [4, -2], [6, 4]], 1.8, '#E5A815'), '#FFD23F'],
    shreddedcheese: [() => cord('M-10 -4l8 3M0 -8l5 7M-7 6l9 -2M4 4l8 3M-2 0l3 7', '#FFD866', 1.8), '#FFD866'],
    feta: [() => at(-4, -3, R(-6, -6, 12, 12, 2, '#FFFDF3'), 1, -15) + at(6, 5, R(-5, -5, 10, 10, 2, '#FFF6DE'), 1, 20)],
    mozzarella: [() => C(-4, -2, 8, '#FFFDF5') + C(6, 5, 6.5, '#FFF8E8') + P('M-8 -4q1 -3 4 -3', 'none', 1.4, '#E3D6B8')],
    parmesan: [() => [[-6, -4, 20], [4, -2, -35], [-1, 6, 60], [8, 6, 5]].map((q) => at(q[0], q[1], P('M-5 -2L5 -3L1 4Z', '#FFE9A8', 1.3), 1, q[2])).join('')],
    cream: [() => P('M-11 3Q-14 -5 -5 -5Q-5 -13 3 -9Q12 -10 9 -2Q16 4 6 6Q3 12 -4 8Q-12 10 -11 3Z', '#FFF6EE') + P('M-4 -1q5 -5 8 0', 'none', 1.3, '#E3C9C0'), '#FFF1DE'],
    yoghurt: [() => E(0, 1, 12, 9, '#FFFDF7') + P('M-6 1q3 -6 9 -3q3 3 -2 5', 'none', 1.5, '#DDD2C2'), '#FFF3E6'],
    butter: [() => P('M-12 -2L-5 -8H12L6 -2Z', '#FFF3A8') + R(-12, -2, 18, 11, 2, '#FFE066') + P('M6 -2L12 -8V3L6 9Z', '#F2C94C')],
    icecream: [scoop('#FFF1C9', '#FFFFFF'), '#FFF1C9'],
    chocicecream: [scoop('#8A5A40', '#C99C82'), '#8A5A40'],
    berryicecream: [scoop('#FF9DB0', '#FFD3DC'), '#FF9DB0'],
    // fruit
    strawberry: [() => P('M0 12C-13 3 -12 -8 -5 -8Q0 -8 0 -5Q0 -8 5 -8C12 -8 13 3 0 12Z', '#E5533D') + P('M-6 -8L-1 -7L0 -12L1 -7L6 -8L2 -4H-2Z', '#6BBF59', 1.3) + dots([[-4, -1], [4, -1], [0, 3], [-2, 7], [3, 6]], .9, '#FFE59A'), '#F0657A'],
    blueberry: [berry('#5B6FC0', '#C9D2FF'), '#8A6FC0'],
    raspberry: [() => [[-5, -3], [1, -5], [6, -1], [-3, 3], [3, 3], [0, 8]].map((q) => C(q[0], q[1], 4, '#E0466A', 1.2)).join('') + dots([[-6, -4], [0, -6], [2, 2]], 1, '#FFB0C2'), '#E0466A'],
    blackberry: [() => [[-5, -3], [1, -5], [6, -1], [-3, 3], [3, 3], [0, 8]].map((q) => C(q[0], q[1], 4, '#4C2F63', 1.2)).join('') + dots([[-6, -4], [0, -6], [2, 2]], 1, '#A98AC4'), '#7A4A96'],
    banana: [() => [[-6, -4], [4, 0], [-3, 7]].map((q) => C(q[0], q[1], 6.2, '#FFEFA8') + dots([[q[0], q[1] - 1.8], [q[0] - 1.6, q[1] + 1], [q[0] + 1.6, q[1] + 1]], .9, '#B9963E')).join(''), '#FFE37A'],
    apple: [() => P('M0 -6Q9 -12 11 -1Q12 9 4 11Q0 9 -4 11Q-12 9 -11 -1Q-9 -12 0 -6Z', '#E5533D') + P('M0 -6Q0 -11 3 -13', 'none', 1.8) + at(7, -11, leafy('#6BBF59')(), .35), '#E9C46A'],
    pear: [() => P('M0 -10C5 -10 4 -3 8 1C14 8 7 12 0 12S-14 8 -8 1C-4 -3 -5 -10 0 -10Z', '#C8DC5A') + P('M0 -10l2 -4', 'none', 1.8), '#C8DC5A'],
    orange: [slice('#FF9F2E', '#FFC465', spokes('#FFF0D0')), '#FFA62E'],
    lemon: [wedge('#FFC93C', '#FFF3B0'), '#FFE14D'],
    lime: [wedge('#6BBF59', '#E4F7B0'), '#C6E85A'],
    mango: [() => P('M-12 6C-16 -8 -2 -16 9 -10C18 -4 12 11 0 12C-6 12 -10 10 -12 6Z', '#FFB224') + P('M5 -11C8 -17 14 -16 16 -15C15 -10 10 -8 5 -11Z', '#6BBF59', 1.4) + P('M-7 1q1 -7 8 -8', 'none', 2, '#FFE08A'), '#FFB224'],
    pineapple: [() => P('M-11 8L-6 -9H6L11 8Q0 13 -11 8Z', '#FFD23F') + P('M-7 -2L5 8M-2 -8L8 3M7 -2L-5 8M2 -8L-8 3', 'none', 1, '#C98F12'), '#FFD23F'],
    passionfruit: [() => C(0, 0, 10.5, '#6B2F63') + C(0, 0, 7.5, '#FFC93C', 1.2) + dots([[-3, -2], [2, -3], [3, 2], [-2, 3], [0, 0]], 1.5, '#3A2A3F'), '#FFB62E'],
    kiwi: [slice('#8A6A32', '#9BD65F', C(0, 0, 2.6, '#F4F8D8', 0) + seeds(PLUM, 4.4)), '#9BD65F'],
    peach: [() => C(0, 1, 10.5, '#FFA25E') + P('M0 -9Q-6 0 0 11', 'none', 1.4, '#D9663A') + at(5, -11, leafy('#6BBF59')(), .4), '#FFB27A'],
    watermelon: [() => P('M-14 -6H14A14 15 0 0 1 -14 -6Z', '#4FA24A') + P('M-11 -5H11A11 12 0 0 1 -11 -5Z', '#F25C6E', 0) + dots([[-5, -1], [1, 2], [6, -1]], 1.3, PLUM), '#F25C6E'],
    grape: [() => [[-6, -4], [2, -5], [8, 0], [-3, 2], [4, 5], [-1, 9]].map((q) => C(q[0], q[1], 4.4, '#8E5BA8', 1.3)).join(''), '#8E5BA8'],
    cherry: [() => cord('M-5 3Q-2 -9 5 -11M6 5Q7 -4 5 -11', '#5B8A3A', 1) + C(-6, 5, 5.6, '#C0243A') + C(7, 7, 5.6, '#C0243A'), '#C0243A'],
    coconut: [() => C(0, 0, 11, '#7A4A32') + C(0, 0, 7.5, '#FFFDF5', 1.3) + C(0, 0, 3, '#E9E2D2', 0), '#FFF6E4'],
    pomegranate: [() => [[-7, -2], [0, -6], [6, -1], [-3, 4], [4, 6], [-8, 7]].map((q) => at(q[0], q[1], P('M0 -5Q5 0 0 4Q-5 0 0 -5Z', '#C61F4A', 1.2), 1, q[0] * 6)).join(''), '#C61F4A'],
    dates: [() => at(-4, -3, E(0, 0, 9, 5.5, '#7A3F22') + P('M-5 -1q5 -3 9 0', 'none', 1.2, '#C9875A'), 1, -30) + at(5, 6, E(0, 0, 8, 5, '#8F4C29'), 1, 20), '#A8672F'],
    sultana: [beans('#C98A2E', '#F4CB7E')],
    // sweet things and extras
    chocolate: [() => R(-12, -10, 24, 20, 3, '#7A4A32') + P('M0 -10V10M-12 0H12', 'none', 1.5, '#B07A58'), '#7A4A32'],
    chocchip: [() => [[-6, -3], [5, -5], [-1, 4], [8, 5], [-8, 7]].map((q) => P('M' + q[0] + ' ' + (q[1] - 4) + 'Q' + (q[0] + 6) + ' ' + (q[1] + 3) + ' ' + q[0] + ' ' + (q[1] + 3) + 'Q' + (q[0] - 6) + ' ' + (q[1] + 3) + ' ' + q[0] + ' ' + (q[1] - 4) + 'Z', '#5E3522', 1.2)).join('')],
    biscuit: [() => C(0, 0, 10.5, '#D99A52') + dots([[-4, -3], [3, -5], [5, 3], [-2, 4], [0, -1]], 1.6, '#5E3522')],
    almond: [nuts('#C98F52', '#8A5A2E'), '#E3C08F'],
    peanut: [nuts('#E3B56A', '#A97C3E'), '#C99452'],
    walnut: [() => [[-5, -2], [6, 4]].map((q) => C(q[0], q[1], 7, '#B07A45') + P('M' + q[0] + ' ' + (q[1] - 6) + 'q-3 3 0 6t0 6M' + (q[0] - 4) + ' ' + q[1] + 'h3M' + (q[0] + 2) + ' ' + (q[1] - 2) + 'h3', 'none', 1.2, '#6E4522')).join('')],
    cashew: [() => [[-5, -3, 0], [6, 3, 130], [-3, 7, 250]].map((q) => at(q[0], q[1], cord('M-4 2Q-1 -5 5 -1', '#F2D7A0', 3.4), 1, q[2])).join('')],
    sesame: [() => [[-7, -4], [1, -7], [7, -2], [-3, 1], [4, 5], [-8, 6], [-1, 9]].map((q, i) => at(q[0], q[1], E(0, 0, 2.8, 1.7, '#FFF3D6', 1), 1, i * 50)).join('')],
    seeds: [nuts('#7FA352', '#E3F0C4')],
    honey: [drizzle('#FFB224'), '#FFC247'],
    syrup: [drizzle('#B5652D'), '#B5652D'],
    caramel: [drizzle('#D98C2E'), '#D98C2E'],
    chocsauce: [drizzle('#5E3522'), '#7A4A32'],
    jam: [() => P('M-11 2Q-12 -8 -2 -8Q10 -11 11 0Q12 9 0 8Q-10 11 -11 2Z', '#C0243A') + P('M-5 -2q2 -4 6 -3', 'none', 1.8, '#FF8A9A'), '#C0243A'],
    cinnamon: [() => at(0, -3, R(-13, -3.5, 26, 7, 3, '#A85A2A') + P('M-9 0H9', 'none', 1.2, '#E3A06A'), 1, -25) + at(1, 6, R(-12, -3.5, 24, 7, 3, '#B8662F'), 1, -8), '#C98452'],
    coffee: [() => [[-5, -3, -30], [6, 4, 35]].map((q) => at(q[0], q[1], E(0, 0, 6, 8, '#5E3522') + P('M0 -6q-3 3 0 6t0 6', 'none', 1.5, '#C9936A'), 1, q[2])).join(''), '#8A5A32'],
    cocoa: [() => dots([[-7, -4], [0, -7], [6, -2], [-3, 1], [4, 5], [-8, 6], [-1, 8], [9, 7]], 2, '#7A4A32'), '#8A5A40'],
    marshmallow: [() => at(-5, -2, R(-6, -6, 12, 12, 5, '#FFFDF8'), 1, -12) + at(6, 5, R(-5.5, -5.5, 11, 11, 4.5, '#FFD3DC'), 1, 18), '#FFEDEA'],
    sprinkles: [() => [[-7, -4, 20, '#E5533D'], [2, -7, -50, '#6CC4DC'], [7, 0, 70, '#FFC93C'], [-2, 2, -15, '#6BBF59'], [-8, 7, 55, '#FF9DB0'], [4, 8, 5, '#8E5BA8']].map((q) => at(q[0], q[1], cord('M-2.5 0h5', q[3], 1.8), 1, q[2])).join('')],
    popcorn: [() => [[-6, -2], [2, -6], [7, 2], [-2, 5]].map((q) => at(q[0], q[1], P('M-5 1Q-8 -5 -1 -4Q1 -9 5 -4Q9 -1 4 2Q4 7 -1 4Q-6 7 -5 1Z', '#FFF3C4', 1.3) + C(0, 0, 1.4, '#E5A815', 0))).join('')],
    cracker: [() => [[-4, -3, -15], [5, 5, 20]].map((q) => at(q[0], q[1], R(-8, -8, 16, 16, 3, '#F2C878') + dots([[-3, -3], [3, -3], [0, 0], [-3, 3], [3, 3]], 1, '#A97C3E'), 1, q[2])).join('')],
    pretzel: [() => cord('M-7 8Q-14 -9 -4 -8Q3 -6 5 8M7 8Q14 -9 4 -8Q-3 -6 -5 8', '#C98440', 2.4)],
    crisps: [() => [[-5, -3, -30], [6, 1, 40], [-1, 6, 5]].map((q) => at(q[0], q[1], E(0, 0, 8, 6, '#FFD966', 1.3) + P('M-4 -1q4 -3 8 0', 'none', 1, '#D9A422'), 1, q[2])).join('')],
    ice: [() => R(-8, -8, 16, 16, 4, '#DDF4FB') + P('M-4 -3q1 -2 4 -2', 'none', 1.8, '#FFFFFF')],
    sauce: [() => C(0, 0, 10.5, CREAM) + C(0, 0, 7, '#B5652D', 1.2)],
    pesto: [drizzle('#4F8A38'), '#7CA83E'],
    curry: [drizzle('#E39A1E'), '#E9A22B']
  };

  // ---------- table things ----------
  const fork = (x) => cord('M' + x + ' 36V80', CREAM, 2.4) + cord('M' + (x - 6) + ' 18V31Q' + (x - 6) + ' 38 ' + x + ' 38Q' + (x + 6) + ' 38 ' + (x + 6) + ' 31V18M' + x + ' 18V37', CREAM, 2);
  const spoon = (x) => cord('M' + x + ' 40V80', CREAM, 2.4) + E(x, 29, 8, 12, CREAM);
  const knife = (x) => cord('M' + x + ' 50V80', CREAM, 3) + P('M' + (x - 3) + ' 52V24Q' + (x - 2) + ' 16 ' + (x + 5) + ' 18Q' + (x + 7) + ' 36 ' + (x + 3) + ' 52Z', CREAM);
  const chopsticks = (x) => cord('M' + (x - 4) + ' 14L' + (x - 1) + ' 82', '#E9AE5E', 2.4) + cord('M' + (x + 6) + ' 14L' + (x + 5) + ' 82', '#E9AE5E', 2.4);
  const dining = (body) => fork(22) + spoon(158) + body;
  const cutting = (body) => fork(22) + knife(158) + body;
  const plate = (inner) => C(90, 48, 43, CREAM, 2.2) + C(90, 48, 33, inner || '#FFFFFF', 1.3);
  const bowl = (inner, rim) => C(90, 48, 43, rim || CREAM, 2.2) + C(90, 48, 35, inner, 1.5);
  const board = () => R(32, 8, 116, 80, 12, '#D99A5B', 2.2) + P('M44 22H100M70 74H136M50 60H80', 'none', 1.4, '#B5763C') + C(139, 18, 3.4, '#B5763C', 1.2);

  // ---------- placing the ingredients ----------
  // spots: [x, y, scale]. The items take turns; each is turned a little, differently for each recipe.
  const put = (items, spots, rnd, spin) => spots.map((s, i) => {
    const id = items[i % items.length];
    return at(s[0] + (rnd() - .5) * 3, s[1] + (rnd() - .5) * 3, ING[id][0](), s[2] || 1, (rnd() - .5) * (spin === undefined ? 70 : spin));
  }).join('');
  const ring = (cx, cy, r, n, s, turn) => Array.from({ length: n }, (x, i) => {
    const a = (turn || 0) + i * 2 * Math.PI / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), s];
  });
  // spots for however many different items there are
  const spread = (n, cx, cy, r, s) => (n < 2 ? [[cx, cy, s * 1.25]] : ring(cx, cy, r, n, s, -2.3));
  const tint = (items, fallback) => {
    const hit = items.find((id) => ING[id] && ING[id][1]);
    return hit ? ING[hit][1] : fallback;
  };
  const without = (items, ids, fallback) => {
    const left = items.filter((id) => ids.indexOf(id) < 0);
    return left.length ? left : fallback;
  };

  // ---------- layouts: id -> [name, drawing(items, random, hint), ingredients used when none are known] ----------
  const BASES = ['rice', 'noodles', 'spaghetti', 'penne'];
  const LAYOUTS = {
    soup: ['Broth soup', (it, r) => dining(bowl('#FFC96B') + put(it, [[75, 36, 1], [105, 37, 1], [98, 63, 1], [72, 60, .9], [112, 55, .8], [89, 25, .7], [88, 49, .8]], r)), ['carrot', 'parsley', 'noodles']],
    creamy: ['Creamy soup', (it, r) => dining(bowl(tint(it, '#FFB95E')) + cord('M74 46Q76 32 92 33T106 50Q103 62 90 60T82 50Q85 43 93 45', '#FFF6E4', 3) + put(it.slice(0, 2).concat('parsley'), [[107, 33, .75], [74, 63, .75], [94, 67, .55]], r)), ['pumpkin', 'cream']],
    stew: ['Stew or hotpot', (it, r) => R(36, 40, 18, 16, 6, '#2D3B33') + R(126, 40, 18, 16, 6, '#2D3B33') + C(90, 48, 43, '#2D3B33', 2.2) + C(90, 48, 36, '#B5602F', 1.5) + put(it, [[73, 35, 1], [103, 34, 1], [111, 57, 1], [88, 66, 1], [68, 56, 1], [89, 46, 1]], r) + spoon(164), ['beef', 'carrot', 'potato']],
    ramen: ['Noodle soup', (it, r) => chopsticks(158) + spoon(20) + bowl('#F2B25A', '#2D3B33') + at(74, 40, ING.noodles[0](), 1.15, -20) + at(78, 62, ING.noodles[0](), .9, 30) + put(without(it, ['noodles'], ['boiledegg', 'springonion']), [[106, 34, .95], [108, 62, .95], [90, 28, .75], [95, 50, .8], [70, 51, .7]], r), ['boiledegg', 'springonion', 'bokchoy']],
    curry: ['Curry and rice', (it, r) => {
      const rest = without(it, ['rice', 'curry'], ['chicken', 'coriander']);
      const sauce = it.indexOf('spinach') >= 0 || it.indexOf('basil') >= 0 ? '#8DBA45' : it.indexOf('tomato') >= 0 || it.indexOf('cherrytomato') >= 0 ? '#E8743C' : '#E9A22B';
      return dining(plate() + P('M90 18C66 18 58 36 60 50C62 66 74 78 90 78C82 62 96 52 88 40C84 32 86 24 90 18Z', '#FFFDF5') + dots([[71, 35], [77, 47], [70, 58], [80, 66], [74, 24]], 1.3, '#D9CFB8') +
        P('M90 18C114 18 122 36 120 50C118 68 104 78 90 78C82 62 96 52 88 40C84 32 86 24 90 18Z', sauce) +
        put(rest, [[103, 33, .85], [105, 52, .85], [97, 66, .75], [112, 62, .6]], r));
    }, ['chicken', 'coriander']],
    ricebowl: ['Rice bowl', (it, r) => chopsticks(158) + bowl('#FFFDF5', '#6CC4DC') + dots([[70, 38], [83, 24], [111, 40], [100, 69], [74, 63], [90, 48]], 1.4, '#D9CFB8') + put(without(it, ['rice'], ['salmon', 'avocado', 'cucumber']), spread(Math.min(5, Math.max(3, it.length)), 90, 48, 19, .95), r, 40), ['salmon', 'avocado', 'cucumber', 'carrot']],
    friedrice: ['Fried rice', (it, r) => dining(plate('#F6D77E') + dots([[70, 36], [82, 28], [96, 33], [108, 44], [104, 62], [88, 68], [73, 58], [88, 48], [66, 47], [113, 53]], 1.7, '#FFF3C4') + put(without(it, ['rice'], ['peas', 'corn', 'friedegg']), [[76, 38, .8], [105, 37, .75], [101, 62, .75], [75, 62, .7], [91, 49, .8], [90, 29, .55]], r)), ['peas', 'carrot', 'friedegg', 'springonion']],
    risotto: ['Risotto', (it, r) => dining(plate(tint(it, '#FFEDB8') === '#E5533D' ? '#F08A6A' : '#FFEDB8') + dots([[70, 38], [83, 28], [104, 36], [112, 54], [96, 68], [74, 60], [86, 52], [98, 46]], 2.1, '#FFFDF0') + put(without(it, ['rice'], ['mushroom', 'parmesan']), [[78, 39, .9], [103, 55, .9], [82, 64, .7], [104, 33, .65]], r)), ['mushroom', 'parmesan', 'parsley']],
    noodles: ['Stir-fried noodles', (it, r) => chopsticks(158) + plate() + [[74, 38, 20], [104, 40, -30], [78, 60, -15], [102, 61, 35], [90, 49, 0]].map((q) => at(q[0], q[1], ING.noodles[0](), 1.15, q[2])).join('') + put(without(it, ['noodles'], ['redcap', 'springonion']), [[77, 38, .85], [104, 38, .85], [102, 62, .85], [77, 61, .8], [90, 49, .75]], r), ['chicken', 'redcap', 'springonion']],
    pasta: ['Pasta', (it, r) => {
      const shape = it.indexOf('penne') >= 0 ? 'penne' : it.indexOf('gnocchi') >= 0 ? 'gnocchi' : 'spaghetti';
      return dining(plate() + [[73, 37, 20], [105, 39, -30], [76, 61, -15], [104, 62, 35], [90, 49, 0]].map((q) => at(q[0], q[1], ING[shape][0](), shape === 'spaghetti' ? 1.15 : 1.05, q[2])).join('') +
        C(90, 48, 14, tint(it, '#D9452F'), 1.4) + put(without(it, BASES.concat('gnocchi'), ['tomato', 'basil', 'parmesan']), [[90, 47, .95], [73, 35, .7], [108, 60, .75], [105, 32, .6], [72, 63, .6]], r));
    }, ['tomato', 'basil', 'parmesan']],
    bake: ['Baked dish', (it, r) => fork(18) + R(34, 10, 112, 76, 14, '#6CC4DC', 2.2) + R(42, 17, 96, 62, 8, '#F2B544', 1.5) + dots([[54, 29], [80, 70], [110, 27], [126, 60], [66, 56], [96, 44]], 4, '#D9822B') + dots([[70, 30], [100, 66], [120, 44], [54, 66]], 3, '#FFE08A') + put(without(it, BASES, ['shreddedcheese', 'parsley']), [[60, 34, .8], [91, 32, .8], [121, 36, .8], [62, 62, .8], [93, 60, .8], [119, 63, .75]], r), ['tomato', 'shreddedcheese', 'parsley']],
    pizza: ['Pizza', (it, r) => C(90, 48, 44, '#E9AE5E', 2.2) + C(90, 48, 36, '#D9452F', 1.3) + dots([[72, 34], [108, 38], [100, 68], [70, 60], [90, 48]], 10, '#FFD866') + put(it, ring(90, 48, 22, 6, .66, .3).concat([[90, 48, .7]]), r) + P('M90 12V84M59 30L121 66M121 30L59 66', 'none', 1.1, '#7A3A20'), ['mozzarella', 'basil', 'cherrytomato']],
    pie: ['Savoury pie or quiche', (it, r) => cutting(C(90, 48, 43, CREAM, 2.2) + C(90, 48, 36, '#D98F3D', 1.6) + ring(90, 48, 36, 18, 1).map((q) => C(q[0], q[1], 4.4, '#EBAE52', 1.3)).join('') + C(90, 48, 28, '#F8CE74', 1.4) + put(without(it, ['pastry'], ['spinach']), spread(Math.min(3, without(it, ['pastry'], ['spinach']).length), 90, 48, 13, .85), r)), ['spinach', 'cheese']],
    plate: ['Meat and veg', (it, r) => cutting(plate() + put(it.slice(0, 1), [[80, 54, 1.45]], r, 30) + put(it.slice(1).length ? it.slice(1) : ['broccoli', 'carrot'], [[107, 33, .9], [111, 55, .85], [91, 28, .7], [99, 71, .7]], r)), ['beef', 'broccoli', 'carrot', 'potato']],
    roast: ['Roast platter', (it, r) => cutting(E(90, 48, 55, 41, CREAM, 2.2) + E(90, 48, 46, 32, '#FFFFFF', 1.3) + put(it.slice(1).length ? it.slice(1) : ['potato', 'carrot'], ring(90, 48, 31, 8, .72), r) + put(it.slice(0, 1), [[90, 48, 1.75]], r, 20)), ['drumstick', 'potato', 'carrot', 'rosemary']],
    skewers: ['Skewers', (it, r) => plate() + [32, 49, 66].map((y, row) => cord('M52 ' + (y + 6) + 'L132 ' + (y - 6), '#C98F52', 1.6) + put(it.slice(row % it.length).concat(it.slice(0, row % it.length)), [0, 1, 2, 3].map((i) => [68 + i * 15, y + 3.6 - i * 2.2, .66]), r, 25)).join(''), ['chicken', 'redcap', 'redonion']],
    crumbed: ['Crumbed and chips', (it, r) => cutting(plate() + at(76, 52, P('M-22 -4C-18 -20 10 -22 19 -8C26 6 12 20 -4 17C-18 18 -26 8 -22 -4Z', '#E89B35') + dots([[-12, -6], [0, -11], [10, -3], [-4, 3], [8, 9], [-13, 7], [2, 13]], 1.6, '#B56A16'), 1, -8) + at(111, 36, ING.chips[0](), 1.05, 55) + put(without(it, ['chips', 'bread', 'chicken', 'fish', 'pork', 'beef'], ['lemon', 'lettuce']), [[108, 63, .85], [93, 25, .6]], r)), ['lemon', 'lettuce', 'tomato']],
    salad: ['Salad', (it, r) => dining(bowl('#BFE59A', '#FFFFFF') + [[72, 36], [108, 38], [103, 65], [71, 62], [90, 48], [90, 24]].map((q, i) => at(q[0], q[1], ING.lettuce[0](), 1.1, i * 55)).join('') + put(without(it, ['lettuce'], ['tomato', 'cucumber', 'redonion']), [[74, 37, .85], [105, 35, .85], [108, 59, .85], [84, 66, .85], [90, 47, .85], [70, 55, .65]], r)), ['tomato', 'cucumber', 'redonion']],
    burger: ['Burger', (it, r) => {
      const fill = without(it, ['bread', 'mince'], ['beef', 'cheese', 'tomato']);
      return R(30, 8, 120, 80, 14, '#D99A5B', 2.2) + C(64, 50, 27, '#E9AE5E') + at(64, 50, ING.lettuce[0](), 2.1) + C(64, 50, 17, fill[0] === 'chicken' ? '#E89B35' : fill[0] === 'fish' ? '#F2B84E' : '#8A4A32') + P('M54 41l17 5l-4 17l-17 -6Z', '#FFD23F', 1.4) + put(fill.slice(1).length ? fill.slice(1) : ['tomato'], [[63, 50, .75], [73, 59, .55]], r) +
        C(119, 40, 24, '#EBA24A') + P('M105 31q8 -9 19 -7', 'none', 2.4, '#FFD99A') + [[112, 32], [124, 36], [116, 44], [129, 47], [108, 47], [121, 54]].map((q, i) => at(q[0], q[1], E(0, 0, 2.6, 1.6, CREAM, 1), 1, i * 40)).join('') + at(128, 76, ING.chips[0](), .5, 75);
    }, ['beef', 'cheese', 'tomato']],
    sandwich: ['Sandwich or toastie', (it, r) => {
      const fill = without(it, ['bread'], ['ham', 'cheese', 'tomato']);
      const half = (flip) => at(90, 48, P('M-40 -34H28L-40 30Z', '#E9AE5E') + P('M-34 -28H15L-34 18Z', '#FFE4B0', 0) + put(fill, [[17, -21, .66], [2, -7, .66], [-13, 7, .66], [-28, 21, .66]], r, 30), 1, flip ? 180 : 0);
      return plate() + at(-5, -4, half(false)) + at(5, 4, half(true));
    }, ['ham', 'cheese', 'lettuce', 'tomato']],
    wrap: ['Wrap or roll', (it, r) => {
      const fill = without(it, ['tortilla', 'bread'], ['chicken', 'lettuce', 'tomato']);
      const roll = (x, y, turn) => at(x, y, P('M-34 -13H20V13H-34Q-42 0 -34 -13Z', '#F6DDA8') + dots([[-24, -5], [-10, 5], [2, -6]], 1.6, '#C99452') + E(20, 0, 10, 13, '#EAF4C4') + put(fill, [[20, -5, .45], [22, 4, .45], [17, 5, .4]], r), 1, turn);
      return plate() + roll(88, 34, -12) + roll(94, 62, 10);
    }, ['chicken', 'lettuce', 'tomato', 'avocado']],
    taco: ['Tacos', (it, r) => {
      const fill = without(it, ['tortilla'], ['mince', 'lettuce', 'tomato']);
      const one = (x, y, turn) => at(x, y, P('M-30 8C-30 -24 30 -24 30 8Z', '#FFD066') + put(['lettuce'].concat(without(fill, ['lettuce'], ['tomato'])), [[-19, 7, .55], [-6, 5, .6], [8, 8, .55], [20, 6, .55]], r), 1, turn);
      return dining(plate() + one(87, 36, -9) + one(94, 64, 9));
    }, ['mince', 'tomato', 'avocado']],
    nachos: ['Nachos', (it, r) => plate() + [[70, 34, 10], [93, 27, 190], [112, 39, 40], [66, 56, 250], [88, 68, 80], [111, 62, 300], [88, 47, 130], [73, 45, 330], [104, 51, 210]].map((q) => at(q[0], q[1], P('M0 -15L14 9H-14Z', '#FFCB45'), 1, q[2])).join('') + cord('M70 42Q82 56 92 44T112 52', '#FFE58A', 4) + put(without(it, ['tortilla'], ['tomato', 'avocado', 'shreddedcheese']), [[89, 47, 1], [75, 33, .65], [108, 62, .7], [105, 34, .6], [72, 62, .65]], r), ['avocado', 'tomato', 'blackbean']],
    dumplings: ['Dumplings', (it, r) => chopsticks(160) + C(82, 48, 43, '#E3B06A', 2.2) + C(82, 48, 35, '#C98F52', 1.4) + P('M52 33H112M48 48H116M52 63H112', 'none', 1.2, '#8A5A32') + ring(82, 48, 21, 5, 1.05, -1.5).concat([[82, 48, .95]]).map((q) => at(q[0], q[1], ING.dumpling[0](), q[2])).join('') + C(137, 70, 13, CREAM) + C(137, 70, 9, '#6E3F22', 1.2) + put(without(it, ['dumpling'], ['springonion']), [[136, 69, .45], [133, 21, .8]], r), ['springonion', 'prawn']],
    sushi: ['Sushi', (it, r) => {
      const fill = without(it, ['rice'], ['salmon', 'avocado', 'cucumber']);
      return chopsticks(162) + R(26, 14, 124, 68, 8, '#2D3B33', 2.2) + [[48, 34], [75, 34], [102, 34], [129, 34], [48, 62], [75, 62], [102, 62], [129, 62]].map((q, i) => C(q[0], q[1], 12, '#1F3A2C') + C(q[0], q[1], 9.4, '#FFFDF5', 1.2) + at(q[0], q[1], ING[fill[i % fill.length]][0](), .45, i * 45)).join('');
    }, ['salmon', 'avocado', 'cucumber']],
    board: ['Snack board', (it, r) => board() + put(it, [[54, 31, 1.15], [88, 28, 1.05], [123, 36, 1.1], [58, 64, 1.05], [93, 56, 1.2], [124, 68, 1], [75, 46, .8], [108, 47, .75]], r), ['cheese', 'grape', 'almond', 'salmon', 'olive']],
    dip: ['Dip and dippers', (it, r) => plate() + ring(90, 48, 33, 10, 1, .2).map((q, i) => at(q[0], q[1], i % 2 ? P('M-4 -9L8 6H-9Z', '#FFCB45') : cord('M-7 0H7', i % 4 ? '#FF9F45' : '#9BD65F', 4.5), 1, i * 36 + 10)).join('') + C(90, 48, 21, CREAM) + C(90, 48, 16, tint(it, '#E8C98A') === '#FFF1DE' ? '#FFF1DE' : tint(it, '#E8C98A'), 1.3) + cord('M82 48q4 -8 11 -4t3 9', '#FFF6E0', 2) + put(it, [[93, 44, .6], [83, 55, .45]], r), ['chickpea', 'parsley']],
    fritters: ['Fritters or patties', (it, r) => cutting(plate() + [[74, 40], [107, 43], [88, 64]].map((q) => at(q[0], q[1], C(0, 0, 17, '#D99132') + dots([[-8, -4], [3, -9], [8, 3], [-3, 8], [-9, 5]], 2, '#8FB445') + dots([[2, 1], [9, -6]], 2, '#B56A16'))).join('') + put(without(it, ['friedegg'], ['yoghurt', 'parsley']), [[74, 40, .75], [107, 42, .7], [88, 64, .65], [104, 69, .5]], r)), ['yoghurt', 'parsley']],
    pancakes: ['Pancakes', (it, r) => dining(plate() + C(77, 42, 21, '#F2A65A') + C(103, 45, 21, '#F8B66A') + C(89, 58, 22, '#FFC27A') + C(89, 57, 10, tint(it.filter((i) => ['syrup', 'honey', 'caramel', 'chocsauce', 'jam'].indexOf(i) >= 0), '#B5652D'), 0) + put(it, [[89, 55, .85], [75, 37, .7], [108, 39, .7], [73, 60, .6], [104, 63, .65]], r)), ['strawberry', 'blueberry']],
    waffles: ['Waffles', (it, r) => dining(plate() + [[79, 40, -12], [99, 56, 10]].map((q) => at(q[0], q[1], R(-22, -22, 44, 44, 8, '#F2A94E') + [-13, 0, 13].map((x) => [-13, 0, 13].map((y) => R(x - 4.5, y - 4.5, 9, 9, 2, '#D98A2E', 0)).join('')).join(''), 1, q[2])).join('') + put(it, [[94, 54, .85], [74, 37, .75], [106, 32, .65], [74, 66, .65]], r)), ['strawberry', 'cream']],
    eggs: ['Eggs on toast', (it, r) => cutting(plate() + [[77, 40, -14], [96, 60, 12]].map((q) => at(q[0], q[1], ING.bread[0](), 2.1, q[2])).join('') + at(78, 40, ING.friedegg[0](), 1.1, 20) + at(94, 60, ING.friedegg[0](), 1.1, -40) + put(without(it, ['bread', 'friedegg', 'boiledegg'], ['cherrytomato', 'parsley']), [[109, 33, .85], [68, 65, .75], [112, 52, .6]], r)), ['bacon', 'cherrytomato', 'spinach']],
    toast: ['Toast with toppings', (it, r) => {
      const top = without(it, ['bread', 'butter'], ['avocado', 'cherrytomato', 'feta']);
      return cutting(plate() + [[77, 40, -14], [101, 58, 12]].map((q, i) => at(q[0], q[1], ING.bread[0](), 2.15, q[2]) + put(top.slice(i % top.length).concat(top.slice(0, i % top.length)), [[q[0] - 6, q[1] - 5, .68], [q[0] + 7, q[1] + 1, .68], [q[0] - 3, q[1] + 9, .55]], r)).join(''));
    }, ['avocado', 'cherrytomato', 'feta']],
    porridge: ['Porridge, muesli or yoghurt', (it, r) => spoon(158) + bowl(it.indexOf('yoghurt') >= 0 ? '#FFF8EC' : '#EFD9AE', '#6CC4DC') + dots([[70, 36], [76, 63], [110, 59], [103, 30], [66, 50]], 1.6, '#C9A76A') + put(without(it, ['oats', 'yoghurt'], ['banana', 'blueberry', 'honey']), [[75, 34, .75], [88, 48, .85], [102, 62, .75], [105, 39, .65], [75, 61, .65]], r), ['banana', 'blueberry', 'honey']],
    fruit: ['Fruit salad', (it, r) => spoon(158) + bowl('#FFF3DC', '#8FD17F') + put(it, ring(90, 48, 23, 7, .85).concat(ring(90, 48, 8, 3, .8, 1)), r), ['strawberry', 'kiwi', 'banana', 'orange', 'blueberry']],
    snackbowl: ['Popcorn, nuts or crisps', (it, r) => bowl('#FF9F45', CREAM) + put(it, ring(90, 48, 23, 8, .95).concat(ring(90, 48, 9, 4, .95, .7)), r, 150), ['popcorn']],
    balls: ['Bliss balls or truffles', (it, r) => plate() + ring(90, 48, 20, 6, 1, -1.5).concat([[90, 48, 1]]).map((q, i) => C(q[0], q[1], 11, i % 2 ? '#8A5234' : '#6E3F28') + dots([[q[0] - 4, q[1] - 3], [q[0] + 3, q[1] - 4], [q[0] + 4, q[1] + 3], [q[0] - 2, q[1] + 4]], 1.2, it.indexOf('coconut') >= 0 ? '#FFFDF5' : '#E3C08F')).join('') + put(it, [[32, 66, 1], [150, 28, .9]], r), ['dates', 'almond']],
    muffins: ['Muffins or cupcakes', (it, r) => board() + [[62, 30], [118, 30], [62, 66], [118, 66], [90, 48]].map((q, i) => C(q[0], q[1], 18, i % 2 ? '#6CC4DC' : '#FF9DB0') + C(q[0], q[1], 13.5, tint(it, '#E9AE5E') === '#7A4A32' ? '#8A5234' : '#E9AE5E', 1.4) + at(q[0], q[1], ING[it[i % it.length]][0](), .62, i * 55)).join(''), ['blueberry']],
    cookies: ['Biscuits or cookies', (it, r) => {
      const bits = without(it, ['biscuit'], ['chocchip']);
      return plate() + [[74, 36], [107, 39], [76, 64], [106, 65]].map((q) => C(q[0], q[1], 16.5, bits[0] === 'cocoa' ? '#8A5234' : '#D99A52') + put(bits, [[q[0] - 5, q[1] - 4, .45], [q[0] + 5, q[1] + 5, .45]], r)).join('');
    }, ['chocchip']],
    slice: ['Slice or brownie', (it, r) => plate() + [[75, 40, -14], [104, 56, 16], [84, 68, 4]].map((q, i) => at(q[0], q[1], R(-14, -14, 28, 28, 5, tint(it, '#7A4A32') === '#7A4A32' || it.indexOf('chocolate') >= 0 ? (i % 2 ? '#99603F' : '#7A4A32') : (i % 2 ? '#F6C265' : '#E9AE52')) + P('M-8 -5l7 3M1 6l8 1', 'none', 1.4), i === 2 ? .8 : 1, q[2])).join('') + put(without(it, ['chocolate', 'cocoa'], ['cream', 'strawberry']), [[105, 28, .9], [75, 39, .55], [107, 56, .5]], r), ['cream', 'strawberry']],
    cake: ['Whole cake', (it, r) => C(90, 48, 44, CREAM, 2.2) + C(90, 48, 35, tint(it, '#FFF1DE') === '#7A4A32' ? '#8A5234' : '#FFF1DE', 1.6) + ring(90, 48, 31, 16, 1).map((q) => C(q[0], q[1], 3.6, '#FFFDF8', 1.2)).join('') + put(it, ring(90, 48, 19, 6, .7).concat([[90, 48, .9]]), r), ['strawberry', 'cream']],
    wedge: ['Slice of cake or pie', (it, r) => spoon(158) + plate() + P('M56 62L118 24Q128 40 124 62Z', tint(it, '#F6C265')) + P('M56 62H124V72Q90 78 56 72Z', '#D98F3D') + P('M58 66H122', 'none', 2, '#FFF1DE') + put(without(it, ['pastry'], ['cream']), [[110, 39, .9], [94, 51, .65], [75, 33, .75], [60, 40, .5]], r), ['strawberry', 'cream']],
    icecream: ['Ice cream or sorbet', (it, r) => {
      const made = ['chocolate', 'cocoa', 'chocsauce'].some((i) => it.indexOf(i) >= 0) ? 'chocicecream' : ['strawberry', 'raspberry', 'cherry', 'blackberry'].some((i) => it.indexOf(i) >= 0) ? 'berryicecream' : 'icecream';
      const ball = (x, y, id) => C(x, y, 16, ING[id][1] || '#FFF1C9') + P('M' + (x - 9) + ' ' + (y - 3) + 'q2 -8 10 -9', 'none', 2.2, '#FFFFFF');
      return spoon(158) + bowl('#E6F7FF', '#FF9F45') + ball(77, 39, made) + ball(105, 42, 'icecream') + ball(89, 61, made === 'icecream' ? 'berryicecream' : made) + put(without(it, ['icecream', 'chocicecream', 'berryicecream'], ['sprinkles']), [[90, 47, .75], [72, 36, .5], [108, 38, .5], [88, 65, .5]], r);
    }, ['strawberry', 'sprinkles']],
    pudding: ['Pudding, mousse or custard', (it, r) => spoon(158) + C(90, 48, 44, CREAM, 2.2) + C(90, 48, 33, '#FF9F45', 1.8) + C(90, 48, 27, tint(it, '#FFE08A'), 1.5) + cord('M74 42q6 -12 20 -9', '#FFF6E0', 2.4) + put(it, [[96, 52, 1], [78, 55, .65], [101, 36, .55]], r), ['cream', 'raspberry']],
    glass: ['Smoothie or juice', (it, r) => C(90, 48, 43, CREAM, 2.2) + C(90, 48, 34, tint(it, '#FFB224'), 1.4) + cord('M104 34L126 8', '#E5533D', 4) + C(104, 34, 3.4, '#E5533D') + put(it, [[80, 41, .75], [99, 58, .7], [79, 62, .55]], r) + put(it, [[32, 55, 1.35], [152, 70, 1]], r), ['mango', 'mint']],
    cocktail: ['Cocktail', (it, r) => C(90, 48, 42, '#E6F7FF', 2.2) + C(90, 48, 36, tint(it, '#8ED8CF'), 1.4) + at(75, 36, ING.ice[0](), 1.2, 15) + at(104, 55, ING.ice[0](), 1.1, -20) + at(80, 62, ING.ice[0](), .9, 35) + cord('M62 76L120 22', '#C98F52', 1.4) + put(without(it, ['ice'], ['lime']), [[116, 27, .75], [127, 70, 1.3], [38, 30, 1.1], [96, 40, .5]], r), ['lime', 'mint']],
    mug: ['Hot drink', (it, r) => C(86, 48, 44, CREAM, 1.8) + cord('M114 48H134', '#FF9F45', 9) + C(86, 48, 32, '#FF9F45', 2.2) + C(86, 48, 24, tint(it, '#A8683E'), 1.5) + cord('M74 46q5 -10 16 -7t7 12t-13 6', '#F6DEC0', 2.4) + put(it, [[95, 55, .6], [30, 70, .9], [150, 22, 1]], r), ['coffee', 'cinnamon']]
  };

  // ---------- reading a recipe ----------
  // Words that name a food without it being on the plate.
  const NOT_SHOWN = [
    /\b[a-z]+[ -](?:(?:style|flavou?red|reduced|liquid) )*(?:stock|broth|bouillon|gravy|seasoning|salt|essence|extract|liqueur|vinegar)\b/g,
    /\b(?:stock|broth|bouillon|water|salt|(?<!(?:red|green|yellow|bell) )pepper(?:corns?)?(?=$| to| and))\b/g,
    /\b(?:olive|vegetable|canola|sunflower|peanut|sesame|coconut|rice bran|grapeseed) oil\b/g,
    /\b(?:fish|oyster|soy|soya|worcestershire|hoisin|tabasco|hot) sauce\b|\bshrimp paste\b|\b(?:corn|rice|almond|coconut) ?flour\b|\b(?:plain|self[ -]raising) flour\b/g,
    /\b(?:vanilla|coffee|cocoa|jelly) beans?\b|\bbean sprouts?\b|\boyster mushroom/g,
    /(?<=\b(?:sausage|spring|rice paper|cinnamon|swiss) )rolls?\b/g
  ];
  // [id, pattern]: the first pattern that fits an ingredient wins, so special names come before plain ones.
  const WORDS = [
    ['chocicecream', /chocolate ice[ -]?cream/], ['icecream', /ice[ -]?cream|gelato|sorbet/],
    ['pesto', /pesto/], ['curry', /curry (?:paste|powder)|turmeric|garam masala/], ['chocsauce', /chocolate (?:sauce|topping|syrup)/], ['caramel', /caramel|butterscotch|dulce/], ['syrup', /maple|golden syrup|\bsyrup/], ['honey', /\bhoney/], ['jam', /\bjam\b|marmalade/],
    ['cream', /coconut (?:milk|cream)/], ['peanut', /peanut(?: butter)?/], ['coconut', /coconut/],
    ['popcorn', /pop ?corn/], ['pretzel', /pretzel/], ['crisps', /\bcrisps\b|potato chips/], ['cracker', /cracker/], ['chickpea', /chick ?pea|hummus/], ['pineapple', /pineapple/], ['eggplant', /eggplant|aubergine/],
    ['drumstick', /drumstick|chicken (?:legs?|wings?|maryland)|whole chicken/], ['chicken', /chicken/], ['turkey', /turkey/], ['duck', /\bduck/],
    ['sausage', /sausage|chorizo|kransky|salami|pepperoni|frankfurt/], ['bacon', /bacon|pancetta|\bblt\b/], ['ham', /\bham\b|prosciutto/],
    ['meatball', /meat ?balls?|kofta|rissole/], ['mince', /\bmince\b/], ['lamb', /\blamb\b/], ['pork', /pork/], ['mince', /minced (?:beef|meat|veal)/], ['beef', /beef|steak|veal|brisket|sirloin|rump\b|(?:eye|scotch) fillet/],
    ['salmon', /salmon|trout/], ['tuna', /tuna/], ['prawn', /prawn|shrimp/], ['mussel', /mussel|clam|pipi|vongole|oyster/], ['calamari', /calamari|squid|octopus/], ['crab', /\bcrab|lobster|crayfish/], ['scallop', /scallop(?!ed)/],
    ['fish', /\bfish|barramundi|snapper|\bcod\b|hoki|basa|flathead|whiting|kingfish|swordfish|sardine|anchov|mackerel|seafood/],
    ['tofu', /tofu|tempeh|paneer|halloumi|haloumi/], ['falafel', /falafel/],
    ['kidneybean', /kidney bean|baked beans|borlotti|adzuki|\bred beans?/], ['blackbean', /black beans?/], ['whitebean', /(?:white|cannellini|butter|lima|haricot) beans?/], ['greenbean', /(?:green|string|runner) beans?|\bbeans\b(?=.*trimmed)/], ['snowpea', /snow ?peas?|sugar ?snap|mangetout/], ['kidneybean', /\bbeans?\b/],
    ['lentil', /lentil|\bdha?l\b/], ['sweetpotato', /sweet potato|kumara/], ['chocchip', /choc(?:olate)?[ -](?:chips?|bits?|drops?)/], ['tortilla', /(?:corn|tortilla) chips/], ['chips', /\bchips\b|french fries|\bfries\b|potato wedges/], ['potato', /potato|\bmash\b/], ['seeds', /pumpkin seeds?|pepitas/], ['pumpkin', /pumpkin|butternut|squash/],
    ['cherrytomato', /(?:cherry|grape) tomato/], ['tomato', /tomato|passata|marinara|bolognese/], ['redonion', /(?:red|spanish) onion/], ['springonion', /spring onion|green onion|shallot|chive|scallion/], ['leek', /\bleek/], ['onion', /onion/],
    ['garlic', /garlic/], ['ginger', /ginger(?!bread| beer| ale)/],
    ['redcap', /red (?:capsicum|pepper|bell)|roasted capsicum|paprika capsicum/], ['greencap', /green (?:capsicum|pepper|bell)/], ['yellowcap', /(?:yellow|orange) (?:capsicum|pepper)/], ['redcap', /capsicum|bell pepper/], ['chilli', /chill?i|jalape|sriracha|cayenne/],
    ['broccoli', /broccoli/], ['cauliflower', /cauliflower/], ['zucchini', /zucchini|courgette/], ['cucumber', /cucumber|gherkin|pickle/], ['mushroom', /mushroom|porcini|shiitake/], ['corn', /\bcorn\b(?! ?(?:chips|flour|starch|syrup|tortilla))|sweet ?corn/], ['peas', /\bpeas?\b|edamame/],
    ['spinach', /spinach|silverbeet|chard/], ['rocket', /rocket|arugula/], ['kale', /\bkale\b/], ['redcabbage', /red cabbage/], ['bokchoy', /bok ?choy|pak ?choi|choy sum|gai lan|asian greens/], ['cabbage', /cabbage|coleslaw|slaw|wombok|sprouts/], ['lettuce', /lettuce|salad (?:leaves|mix|greens)|mixed leaves/],
    ['avocado', /avocado|guacamole/], ['beetroot', /beetroot|\bbeets?\b/], ['radish', /radish/], ['asparagus', /asparagus/], ['celery', /celery/], ['fennel', /fennel(?! seed)/], ['olive', /\bolives?\b(?! oil)/], ['carrot', /carrot/],
    ['basil', /basil/], ['coriander', /coriander(?! seed)|cilantro/], ['parsley', /parsley|\bdill\b/], ['mint', /\bmint\b/], ['rosemary', /rosemary/], ['thyme', /thyme|oregano|\bsage\b|mixed herbs/],
    ['gnocchi', /gnocchi/], ['penne', /penne|macaroni|rigatoni|fusilli|farfalle|orecchiette|ravioli|tortellini|pasta(?! sauce)|lasagn/], ['spaghetti', /spaghetti|fettuc|linguine|tagliatelle|pappardelle|angel hair/], ['noodles', /noodle|vermicelli|\bramen|udon|soba|hokkien/],
    ['couscous', /couscous|quinoa|polenta|bulgur|barley|freekeh/], ['oats', /\boats?\b|muesli|granola|porridge|\bbran\b/], ['rice', /\brice\b(?! (?:paper|wine|malt|cracker))|risoni/], ['dumpling', /dumpling|wonton|gyoza|dim ?sim/],
    ['tortilla', /tortilla|\bwraps?\b|pita|pitta|flatbread|naan|roti/], ['bread', /\bbread\b(?!crumb)|toast|sourdough|(?<!(?:paper|spring|sausage|cinnamon|swiss) )\brolls?\b|\bbuns?\b|brioche|ciabatta|baguette|muffins? split/], ['pastry', /pastry|filo|phyllo|croissant/],
    ['friedegg', /\beggs?\b(?![ -]?(?:noodle|free|plant))/],
    ['feta', /\bfeta|goat'?s? cheese/], ['mozzarella', /mozzarella|bocconcini|burrata/], ['parmesan', /parmesan|pecorino|parmigiano/], ['shreddedcheese', /(?:grated|shredded|tasty|cheddar) cheese|grated cheddar/], ['yoghurt', /yog[h]?[ou]*rt|tzatziki|labne|sour cream/], ['cream', /(?<!ice )cream(?! of tartar)|mascarpone|ricotta|cream cheese|custard|coconut milk/], ['cheese', /cheese(?!cake)|cheddar|brie|camembert/], ['butter', /\bbutter\b(?!milk)/],
    ['strawberry', /strawberr/], ['blueberry', /blueberr/], ['raspberry', /raspberr|mixed berr|\bberries\b/], ['blackberry', /blackberr|mulberr|boysenberr/], ['banana', /banana/], ['apple', /apples?\b(?! (?:cider|juice))/], ['pear', /\bpears?\b/], ['lime', /\blimes?\b/], ['lemon', /lemon(?!grass)/], ['orange', /\boranges?\b|mandarin/], ['mango', /mango/], ['passionfruit', /passion ?fruit/], ['kiwi', /kiwi/], ['peach', /peach|nectarine|apricot|plum\b(?! (?:tomato|sauce))/], ['watermelon', /watermelon|\bmelon|rockmelon/], ['grape', /\bgrapes?\b/], ['cherry', /cherr(?:y|ies)/], ['pomegranate', /pomegranate|cranberr/], ['dates', /\bdates?\b|\bfigs?\b|prune/], ['sultana', /sultana|raisin|currant/],
    ['chocchip', /choc(?:olate)? (?:chips?|bits?|drops?)/], ['cocoa', /cocoa|cacao/], ['chocolate', /chocolate|nutella/], ['biscuit', /biscuit|cookie|\boreo/], ['almond', /almond|hazelnut|pistachio|pine ?nuts?/], ['walnut', /walnut|pecan/], ['cashew', /cashew|macadamia/], ['sesame', /sesame|tahini/], ['seeds', /seeds?\b|\bnuts\b/],
    ['cinnamon', /cinnamon|nutmeg|mixed spice/], ['coffee', /coffee|espresso|kahlua/], ['marshmallow', /marshmallow/], ['sprinkles', /sprinkles|hundreds and thousands/], ['ice', /\bice\b(?! cream)|ice cubes/], ['sauce', /\bbbq\b|barbecue sauce|gravy/]
  ];
  const IDS = Object.keys(ING);

  const clean = (s) => NOT_SHOWN.reduce((t, re) => t.replace(re, ' '), String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/,.*$/, '').replace(/\s+/g, ' '));
  const idFor = (text) => {
    const t = clean(text);
    const hit = WORDS.find((w) => w[1].test(t));
    return hit ? hit[0] : null;
  };
  // what matters most on a plate comes first
  const MINOR = ['onion', 'garlic', 'ginger', 'butter', 'thyme', 'cinnamon', 'cocoa', 'seeds', 'sauce', 'curry', 'celery', 'ice', 'pastry'];
  const MAIN = ['chicken', 'drumstick', 'turkey', 'duck', 'beef', 'mince', 'meatball', 'sausage', 'bacon', 'ham', 'pork', 'lamb', 'salmon', 'fish', 'tuna', 'prawn', 'mussel', 'calamari', 'crab', 'scallop', 'tofu', 'falafel'];
  function itemsOf(recipe) {
    const name = String(recipe.name || '').toLowerCase();
    const found = [];
    const add = (id, score) => {
      if (!id) return;
      const old = found.find((f) => f.id === id);
      if (old) old.score = Math.max(old.score, score); else found.push({ id, score, order: found.length });
    };
    (recipe.ingredients || []).forEach((i) => {
      const id = idFor(i && i.name);
      add(id, MAIN.indexOf(id) >= 0 ? 3 : MINOR.indexOf(id) >= 0 ? 0 : 1);
    });
    // foods named in the title lead, even if the ingredient list words them differently
    name.split(/\band\b|\bwith\b|[,&]/).forEach((part) => {
      let t = clean(part);
      WORDS.forEach((w) => {
        if (!w[1].test(t)) return;
        t = t.replace(w[1], ' ');
        add(w[0], MAIN.indexOf(w[0]) >= 0 ? 5 : 4);
      });
    });
    return found.sort((a, b) => b.score - a.score || a.order - b.order).map((f) => f.id);
  }

  // [layout, pattern on the recipe name, categories it is limited to]
  const NAMES = [
    ['mug', /hot (?:chocolate|cocoa|toddy)|\bcoffee\b(?!.*cake)|\blatte\b|cappuccino|\bchai\b|\btea\b|mulled/, ['Cocktails', 'Breakfast', 'Snacks', 'Dessert']],
    ['glass', /^iced (?:coffee|chocolate|tea|latte|mocha)|smoothie|milkshake|\bshake\b|juice\b|lemonade|frapp|\blassi\b/],
    ['icecream', /ice[ -]?cream|sorbet|gelato|sundae|frozen yog/], ['muffins', /muffin|cupcake|\bfriand|scones?\b/], ['cookies', /cookie|biscuit|macaroon|shortbread/], ['slice', /brownie|blondie|\bslice\b|\bbars?\b|fudge|(?:banana|date|zucchini) (?:bread|loaf)|\bloaf\b(?<!meat loaf)/, ['Dessert', 'Snacks', 'Breakfast']], ['pie', /\bslice\b/, ['Breakfast', 'Lunch', 'Dinner']],
    ['balls', /(?:bliss|energy|protein|rum) balls?|truffles/, ['Snacks', 'Dessert', 'Breakfast']], ['snackbowl', /popcorn|spiced nuts|roasted nuts|(?:kale|potato|veggie|vegetable) (?:chips|crisps)/, ['Snacks']], ['fruit', /fruit (?:salad|platter|bowl)|fruit skewer/],
    ['pancakes', /pancake|pikelet|cr[eê]pe|hotcake|french toast/], ['waffles', /waffle/], ['fritters', /fritter|patt(?:y|ies)|rissole|\bcakes?\b(?=.*(?:fish|salmon|crab|potato|corn))|(?:fish|salmon|crab|potato|corn|rice) cakes?|r[oö]sti|hash brown/],
    ['porridge', /porridge|muesli|granola|overnight oats|\boats\b|bircher|parfait|chia (?:pudding|cup)|a[cç]ai|yoghurt (?:bowl|cup)|cereal/],
    ['pudding', /pudding(?!.*yorkshire)|crumble|cobbler|mousse|custard|panna cotta|br[uû]l[eé]e|jelly|tiramisu|trifle|fool\b|syllabub/],
    ['wedge', /cheesecake|\btart\b|(?:apple|lemon|pecan|pumpkin|key lime|berry|cherry) (?:meringue )?pie|torte|(?:slice of|piece of) cake/], ['cake', /\bcakes?\b|pavlova|gateau|lamington|sponge/],
    ['ramen', /ramen|\bpho\b|laksa|noodle soup|udon soup|wonton soup/], ['creamy', /(?:pumpkin|potato|tomato|carrot|cauliflower|broccoli|mushroom|leek|pea|zucchini|sweet potato|creamy|cream of).*soup|bisque|velout[eé]|chowder/], ['soup', /soup|\bbroth\b|minestrone|gazpacho/],
    ['curry', /curry|korma|tikka|masala|vindaloo|\brogan|\bdha?l\b|dahl|butter chicken|satay(?!.*(?:skewer|stick))|rendang|jalfrezi|madras|saag|palak/], ['risotto', /risotto/], ['friedrice', /fried rice|nasi goreng|paella|jambalaya|pilaf|biryani/],
    ['sushi', /sushi|maki\b|nigiri/], ['dumplings', /dumpling|gyoza|wonton|dim ?sim|potsticker/], ['salad', /san choy/], ['ricebowl', /pok[eé]|(?:rice|buddha|grain|burrito|sushi|teriyaki) bowl|bibimbap|donburi|\bbowl\b/],
    ['pizza', /pizza|flammkuchen/], ['bake', /lasagn|casserole|mornay|\bbake\b|baked pasta|gratin|moussaka|parm(?:a|igiana)? bake|enchilada|cannelloni|shepherd|cottage pie|fish pie|potato bake/], ['pie', /\bpies?\b|quiche|frittata|sausage rolls?|pasties|pasty|galette|spanakopita/],
    ['pasta', /pasta|spaghetti|penne|fettuc|linguine|carbonara|bolognese|gnocchi|ravioli|tortellini|macaroni|mac (?:and|n) cheese|pappardelle|tagliatelle|rigatoni|orzo|risoni|alfredo|amatriciana/],
    ['noodles', /noodle|pad (?:thai|see)|chow mein|lo mein|yakisoba|mee goreng|vermicelli/], ['nachos', /nacho/], ['taco', /taco|quesadilla|tostada/], ['wrap', /\bwraps?\b|burrito|souva|kebab roll|rice paper|spring roll|yiros|gyros|shawarma/],
    ['burger', /burger|slider/], ['sandwich', /sandwich|toastie|jaffle|panini|bruschetta|\bblt\b|\bsub\b|open sandwich/], ['skewers', /skewer|kebab|souvlaki|satay sticks|yakitori/],
    ['eggs', /\beggs?\b(?![ -]?(?:and )?(?:lettuce|salad))|omelette|omelet|shakshuka|benedict|big breakfast|brekk?y plate/, ['Breakfast', 'Lunch', 'Dinner']], ['toast', /\btoast\b|on sourdough|smashed avo|avocado on|crumpet|bagel/], ['dip', /\bdip\b|hummus|guacamole|tzatziki|salsa\b|baba ?gan/], ['board', /platter|grazing|\bboard\b|charcuterie|antipasto|trail mix|snack mix|crackers/],
    ['salad', /salad|slaw|tabbouleh|caesar|ni[cç]oise/], ['crumbed', /schnitzel|parmigiana|parmi\b|parma\b|crumbed|katsu|fish and chips|nuggets|goujons|tenders/],
    ['roast', /\broast(?:ed)?\b(?!.*vegetable)(?=.*(?:chicken|beef|lamb|pork|turkey|duck))|(?:chicken|beef|lamb|pork|turkey|duck).*\broast\b|sunday roast/],
    ['stew', /stew|hotpot|hot pot|braise|goulash|tagine|bourguignon|stroganoff|ragu|chilli con|con carne|slow[ -]cook|cacciatore|coq au/],
    ['plate', /steak|chops?\b|grill|bbq|barbecue|fillet|cutlet|sausages|meatloaf|snags/]
  ];
  const BY_CATEGORY = { Breakfast: 'porridge', Lunch: 'salad', Dinner: 'plate', Snacks: 'board', Dessert: 'cake', Cocktails: 'cocktail' };
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

  function layoutOf(recipe, items) {
    const name = String(recipe.name || '').toLowerCase();
    const cat = recipe.category;
    const hit = NAMES.find((n) => n[1].test(name) && (!n[2] || n[2].indexOf(cat) >= 0));
    if (cat === 'Cocktails') return hit && (hit[0] === 'mug' || hit[0] === 'glass') ? hit[0] : 'cocktail';
    if (hit) return hit[0];
    if (/stir[ -]?fry/.test(name)) return items.indexOf('noodles') >= 0 ? 'noodles' : 'ricebowl';
    if (cat === 'Lunch' || cat === 'Dinner') {
      if (items.indexOf('spaghetti') >= 0 || items.indexOf('penne') >= 0) return 'pasta';
      if (items.indexOf('noodles') >= 0) return 'noodles';
      if (items.indexOf('rice') >= 0) return 'ricebowl';
      if (items.indexOf('tortilla') >= 0) return 'wrap';
    }
    if (cat === 'Breakfast' && items.indexOf('friedegg') >= 0) return 'eggs';
    if (items.indexOf('bread') >= 0 && cat !== 'Dinner' && cat !== 'Dessert') return 'toast';
    return has(BY_CATEGORY, cat) ? BY_CATEGORY[cat] : 'plate';
  }

  const EGG_SHOWN = ['eggs', 'ramen', 'friedrice', 'ricebowl', 'salad', 'sandwich', 'noodles', 'toast'];
  const NAMED_BUTTER = /\bbutter\b(?!milk| chicken)/i;
  // hint: an optional { layout, items } suggested with the recipe. Only names this file knows are used.
  function pick(recipe, hint) {
    const own = itemsOf(recipe);
    const suggested = hint && Array.isArray(hint.items) ? hint.items.filter((i) => has(ING, i)) : [];
    const layout = hint && has(LAYOUTS, hint.layout) ? hint.layout : layoutOf(recipe, own);
    // eggs and butter mostly hold a dish together, so they are drawn only where they would be seen
    const eggs = EGG_SHOWN.indexOf(layout) >= 0 || /\begg(?!plant)/i.test(String(recipe.name || ''));
    const seen = own.filter((i) => (eggs || i !== 'friedegg') && (i !== 'butter' || NAMED_BUTTER.test(String(recipe.name || ''))));
    const items = suggested.concat(seen.filter((i) => suggested.indexOf(i) < 0)).slice(0, 6);
    // eggs beside other food are shown boiled
    if (['ramen', 'salad', 'ricebowl'].indexOf(layout) >= 0) items.forEach((v, i) => { if (v === 'friedegg') items[i] = 'boiledegg'; });
    return { layout, items: items.length ? items : LAYOUTS[layout][2].slice(), category: has(CAT, recipe.category) ? recipe.category : 'Dinner' };
  }

  // A small seeded random number, so a recipe's picture is always the same but two recipes differ.
  function random(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h ^= h >>> 13;
      return (h >>> 0) / 4294967296;
    };
  }
  const wrapSvg = (body, bg, viewBox, size) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '"' + (size || '') + '><rect x="-100" y="-100" width="400" height="300" fill="' + bg + '"/>' + body + '</svg>';
  function draw(recipe, hint, width) {
    const p = pick(recipe, hint);
    const body = LAYOUTS[p.layout][1](p.items, random(String(recipe.name || '')));
    return wrapSvg(body, CAT[p.category], '0 0 180 96', width ? ' width="' + width + '" height="' + Math.round(width * 96 / 180) + '"' : '');
  }
  const sample = (id) => wrapSvg(at(0, 0, ING[id][0]()), '#FFF9EF', '-20 -20 40 40');

  const api = { LAYOUT_IDS: Object.keys(LAYOUTS), INGREDIENT_IDS: IDS, layoutName: (id) => LAYOUTS[id][0], pick, draw, sample, idFor };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Plates = api;
})(this);
