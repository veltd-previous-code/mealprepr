// Starts the browser version: asks an iPhone visitor in Safari to add the app to the Home Screen, reads the
// stored recipes, then runs the same screens as the Android app.
(function () {
  'use strict';
  const nav = window.navigator;
  const apple = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const installed = nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const page = document.getElementById('app');
  const remember = (set) => {
    try {
      if (set) sessionStorage.setItem('looking', '1');
      return sessionStorage.getItem('looking') === '1';
    } catch (e) { return false; }
  };

  // keeps the app on the phone, so it opens without a connection
  if ('serviceWorker' in nav) {
    nav.serviceWorker.register('sw.js').then((worker) => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) worker.update().catch(() => {}); });
    }).catch(() => {});
  }
  // iPhones can leave the page shifted up after the keyboard closes
  document.addEventListener('focusout', () => setTimeout(() => {
    const a = document.activeElement;
    if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) window.scrollTo(0, 0);
  }, 50));

  function message(html) {
    page.innerHTML = '<div class="scroll welcome">' + html + '</div>';
  }

  function run() {
    page.innerHTML = '';
    window.Bridge.start().then(() => {
      const script = document.createElement('script');
      script.src = 'app.js';
      document.body.appendChild(script);
    }, () => {
      message('<h1>MealPrepr can’t open</h1><p>This browser would not let it store recipes. Close it and open it again. ' +
        'In Safari, use an ordinary tab, not Private Browsing.</p><button class="primary big" id="again">Try again</button>');
      document.getElementById('again').addEventListener('click', () => window.location.reload());
    });
  }

  if (!apple || installed || remember()) { run(); return; }
  document.documentElement.setAttribute('data-theme', 'prepr');
  message('<h1>Add MealPrepr to your Home Screen</h1><div class="card"><ol>' +
    '<li>In Safari, tap <strong>•••</strong> beside the web address, then <strong>Share</strong>. If you see the Share button, tap that.</li>' +
    '<li>Scroll down and tap <strong>Add to Home Screen</strong>. You may need to tap View More first.</li>' +
    '<li>Leave <strong>Open as Web App</strong> on, then tap <strong>Add</strong>.</li>' +
    '<li>Open MealPrepr from its new icon.</li></ol></div>' +
    '<p class="muted">No “Add to Home Screen”? Open this page in Safari, not inside another app.</p>' +
    '<p class="muted">Add recipes only in the Home Screen app. Safari keeps its own separate copy and may delete it.</p>' +
    '<button id="look">Just look around in Safari</button>');
  document.getElementById('look').addEventListener('click', () => { remember(true); run(); });
})();
