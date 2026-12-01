// Makes a real PDF file of the pages built by book.js, because an iPhone Home Screen app cannot print a page
// (window.print does nothing there). The pages are laid out by the browser from the same print.css as Android,
// then each is painted onto a canvas and stored in the PDF as a picture.
(function (root) {
  'use strict';
  const MM = 96 / 25.4;
  const WIDE = 210 * MM;
  const TALL = 297 * MM;
  const DPI = 200;

  const seen = (colour) => !!colour && colour !== 'transparent' && !/^rgba\([^)]*,\s*0\)$/.test(colour);
  const px = (v) => parseFloat(v) || 0;

  function rounded(c, x, y, w, h, r) {
    const q = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + q, y);
    c.arcTo(x + w, y, x + w, y + h, q);
    c.arcTo(x + w, y + h, x, y + h, q);
    c.arcTo(x, y + h, x, y, q);
    c.arcTo(x, y, x + w, y, q);
    c.closePath();
  }

  function dashes(c, style, width) {
    c.setLineDash(style === 'dashed' ? [width * 4, width * 3] : style === 'dotted' ? [width, width * 1.6] : []);
  }

  function borders(c, s, x, y, w, h, radius) {
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((n) => ({
      n, width: px(s['border' + n + 'Width']), style: s['border' + n + 'Style'], colour: s['border' + n + 'Color']
    }));
    const drawn = sides.filter((b) => b.width > 0 && b.style !== 'none' && seen(b.colour));
    if (!drawn.length) return;
    const alike = drawn.length === 4 && drawn.every((b) => b.width === drawn[0].width && b.colour === drawn[0].colour);
    // hairlines thinner than a printed dot would vanish
    const thick = (b) => Math.max(b.width, 0.6);
    if (alike) {
      const t = thick(drawn[0]);
      c.strokeStyle = drawn[0].colour;
      c.lineWidth = t;
      dashes(c, drawn[0].style, t);
      rounded(c, x + t / 2, y + t / 2, w - t, h - t, Math.max(0, radius - t / 2));
      c.stroke();
    } else {
      drawn.forEach((b) => {
        const t = thick(b);
        c.strokeStyle = b.colour;
        c.lineWidth = t;
        dashes(c, b.style, t);
        c.beginPath();
        if (b.n === 'Top') { c.moveTo(x, y + t / 2); c.lineTo(x + w, y + t / 2); }
        if (b.n === 'Bottom') { c.moveTo(x, y + h - t / 2); c.lineTo(x + w, y + h - t / 2); }
        if (b.n === 'Left') { c.moveTo(x + t / 2, y); c.lineTo(x + t / 2, y + h); }
        if (b.n === 'Right') { c.moveTo(x + w - t / 2, y); c.lineTo(x + w - t / 2, y + h); }
        c.stroke();
      });
    }
    c.setLineDash([]);
  }

  function picture(c, img, s, x, y, w, h) {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh || !w || !h) return;
    if (s.objectFit === 'cover') {
      const k = Math.max(w / nw, h / nh);
      const sw = w / k;
      const sh = h / k;
      c.drawImage(img, (nw - sw) / 2, (nh - sh) / 2, sw, sh, x, y, w, h);
    } else if (s.objectFit === 'contain') {
      const k = Math.min(w / nw, h / nh);
      c.drawImage(img, x + (w - nw * k) / 2, y + (h - nh * k) / 2, nw * k, nh * k);
    } else c.drawImage(img, x, y, w, h);
  }

  const fontOf = (s) => (s.fontStyle === 'italic' ? 'italic ' : '') + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
  function baseline(c, box) {
    const m = c.measureText('Hg');
    const up = m.fontBoundingBoxAscent;
    const down = m.fontBoundingBoxDescent;
    return up > 0 ? box.top + (box.height - up - down) / 2 + up : box.top + box.height * 0.78;
  }

  // Text is drawn a line at a time, from where the browser put it and exactly as wide, so that word spacing
  // stays right even where canvas text measures a little differently. A word broken over two lines goes
  // letter by letter.
  function words(c, node, s, origin) {
    const range = node.ownerDocument.createRange();
    c.font = fontOf(s);
    c.fillStyle = s.color;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const where = (from, to) => {
      range.setStart(node, from);
      range.setEnd(node, to);
      return Array.from(range.getClientRects()).filter((b) => b.width > 0);
    };
    const put = (text, box, left, width) => {
      const wide = c.measureText(text).width;
      if (!wide) return;
      c.save();
      c.translate(left - origin.left, baseline(c, { top: box.top - origin.top, height: box.height }));
      c.scale(width / wide, 1);
      c.fillText(text, 0, 0);
      c.restore();
    };
    let run = null;
    const flush = () => {
      if (run) put(node.data.slice(run.from, run.to).replace(/\s+/g, ' '), run.box, run.box.left, run.right - run.box.left);
      run = null;
    };
    const find = /\S+/g;
    let m;
    while ((m = find.exec(node.data))) {
      const to = m.index + m[0].length;
      const boxes = where(m.index, to);
      if (boxes.length === 1) {
        const box = boxes[0];
        if (run && Math.abs(box.top - run.box.top) < 1 && box.left >= run.right - 1) {
          run.to = to;
          run.right = box.right;
        } else {
          flush();
          run = { from: m.index, to, box, right: box.right };
        }
      } else if (boxes.length) {
        flush();
        let at = m.index;
        Array.from(m[0]).forEach((letter) => {
          const one = where(at, at + letter.length)[0];
          if (one) put(letter, one, one.left, one.width);
          at += letter.length;
        });
      }
    }
    flush();
  }

  // The number beside a step in the text-only method, which is not part of the page's text.
  function marker(c, li, s, origin) {
    const list = li.parentElement;
    if (!list || list.tagName !== 'OL') return;
    const number = (list.start || 1) + Array.prototype.indexOf.call(list.children, li);
    const range = li.ownerDocument.createRange();
    range.selectNodeContents(li);
    const first = range.getClientRects()[0];
    if (!first) return;
    c.font = fontOf(s);
    c.fillStyle = s.color;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'right';
    const box = { top: first.top - origin.top, height: first.height };
    c.fillText(number + '.', li.getBoundingClientRect().left - origin.left - px(s.fontSize) * 0.4, baseline(c, box));
    c.textAlign = 'left';
  }

  function paint(c, el, origin) {
    const s = el.ownerDocument.defaultView.getComputedStyle(el);
    if (s.display === 'none') return;
    const b = el.getBoundingClientRect();
    const x = b.left - origin.left;
    const y = b.top - origin.top;
    const radius = px(s.borderTopLeftRadius);
    if (seen(s.backgroundColor)) {
      c.fillStyle = s.backgroundColor;
      rounded(c, x, y, b.width, b.height, radius);
      c.fill();
    }
    const clip = s.overflow === 'hidden';
    if (clip) {
      c.save();
      rounded(c, x, y, b.width, b.height, radius);
      c.clip();
    }
    if (el.tagName === 'IMG') picture(c, el, s, x, y, b.width, b.height);
    if (el.tagName === 'LI') marker(c, el, s, origin);
    el.childNodes.forEach((child) => {
      if (child.nodeType === 1) paint(c, child, origin);
      else if (child.nodeType === 3) words(c, child, s, origin);
    });
    if (clip) c.restore();
    borders(c, s, x, y, b.width, b.height, radius);
  }

  const within = (promise, ms) => Promise.race([promise, new Promise((done) => setTimeout(done, ms))]);

  // The page given to the printer on Android, laid out out of sight.
  function layOut(html) {
    return new Promise((done, failed) => {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.style.cssText = 'position:fixed;left:-10000px;top:0;border:0;visibility:hidden;width:' + Math.ceil(WIDE) + 'px;height:' + Math.ceil(TALL) + 'px';
      const timer = setTimeout(() => { frame.remove(); failed(new Error('The page did not load')); }, 20000);
      frame.onload = () => {
        const doc = frame.contentDocument;
        if (!doc || !doc.querySelector('.book')) return; // the empty page that comes first
        clearTimeout(timer);
        done(frame);
      };
      frame.srcdoc = html;
      document.body.appendChild(frame);
    });
  }

  const jpegOf = (canvas) => new Promise((done, failed) => canvas.toBlob((blob) => (blob ? blob.arrayBuffer().then((a) => done(new Uint8Array(a)), failed) : failed(new Error('No picture'))), 'image/jpeg', 0.92));

  // pages: [{ jpeg: Uint8Array, width, height }], each filling an A4 page.
  function assemble(pages, title) {
    const parts = [];
    const offsets = [];
    let length = 0;
    const add = (part) => {
      const bytes = typeof part === 'string' ? new TextEncoder().encode(part) : part;
      parts.push(bytes);
      length += bytes.length;
    };
    const object = (n, body, stream) => {
      offsets[n] = length;
      add(n + ' 0 obj\n' + body + '\n');
      if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); }
      add('endobj\n');
    };
    const W = '595.28';
    const H = '841.89';
    const hex = 'FEFF' + Array.from({ length: title.length }, (_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase();
    add('%PDF-1.4\n');
    add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, i) => (4 + i * 3) + ' 0 R').join(' ') + '] >>');
    object(3, '<< /Title <' + hex + '> /Producer (MealPrepr) >>');
    pages.forEach((p, i) => {
      const page = 4 + i * 3;
      const content = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      object(page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (page + 2) + ' 0 R >> >> /Contents ' + (page + 1) + ' 0 R >>');
      object(page + 1, '<< /Length ' + content.length + ' >>', content);
      object(page + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.width + ' /Height ' + p.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>', p.jpeg);
    });
    const total = 4 + pages.length * 3;
    const table = length;
    add('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (let n = 1; n < total; n++) add(String(offsets[n]).padStart(10, '0') + ' 00000 n \n');
    add('trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + table + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  // html: the whole print page, as sent to the printer on Android. Resolves to the PDF as a Blob.
  async function make(html, title) {
    const frame = await layOut(html);
    try {
      const doc = frame.contentDocument;
      const faces = ['400 12px Nunito', '700 12px Nunito', '400 12px Lora', '700 12px Lora'];
      await within(Promise.all(faces.map((f) => Promise.all([doc.fonts.load(f), document.fonts.load(f)]))).catch(() => {}), 8000);
      await within(Promise.all(Array.from(doc.images).map((img) => img.decode().catch(() => {}))), 15000);
      await within(doc.fonts.ready, 5000);
      const sheets = Array.from(doc.querySelectorAll('.book .a4'));
      if (!sheets.length) throw new Error('No pages');
      const scale = DPI / 96;
      const pages = [];
      for (const sheet of sheets) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(WIDE * scale);
        canvas.height = Math.round(TALL * scale);
        const c = canvas.getContext('2d');
        c.fillStyle = '#FFFFFF';
        c.fillRect(0, 0, canvas.width, canvas.height);
        c.scale(canvas.width / WIDE, canvas.height / TALL);
        paint(c, sheet, sheet.getBoundingClientRect());
        pages.push({ jpeg: await jpegOf(canvas), width: canvas.width, height: canvas.height });
        canvas.width = 0; // gives the memory back straight away
        canvas.height = 0;
      }
      return assemble(pages, title || 'MealPrepr');
    } finally {
      frame.remove();
    }
  }

  root.Pdf = { make, assemble };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Pdf;
})(this);
