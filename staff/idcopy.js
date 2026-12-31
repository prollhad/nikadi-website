/* Nikadi Staff — ID copies on A4 pages (add as many pages as you have people).
   "ID cards": 4 people × front and back on each A4 page, each slot the real size of an Aadhaar / driving licence card (85.6 × 54 mm).
      Need more people? "Add another page" gives you 4 more (Person 5, 6, 7, 8 …).
   "Passport & visa": passport front (photo page), passport back and visa on each A4 page, each the size of a passport page (125 × 88 mm).
      "Add another page" gives the next guest their own passport + visa page.
   Photos never leave this device: the card is found, cut out of the background, straightened, sharpened and placed here.
   Staff can drag a photo onto a box, tap it to take / choose a photo, or paste. "Adjust" lets them move the 4 corners by hand. */
(function (root) {
  var PX_PER_MM = 300 / 25.4; // print quality: 300 dpi
  /* per = slots on one A4 page; name(i) = the label of the global slot i, so numbers keep counting across pages. */
  var LAYOUTS = {
    id: { title: 'ID cards', w: 85.6, h: 54, cols: 2, gapX: 10, gapY: 10, per: 8,
      name: function (i) { return 'Person ' + (Math.floor(i / 2) + 1) + ' · ' + (i % 2 ? 'back' : 'front'); } },
    pp: { title: 'Passport & visa', w: 125, h: 82, cols: 1, gapX: 0, gapY: 6, per: 3,
      name: function (i) { var g = Math.floor(i / 3) + 1, base = ['Passport · front (photo page)', 'Passport · back (last page)', 'Visa'][i % 3]; return g > 1 ? base + ' · guest ' + g : base; } }
  };
  function slotName(kind, i) { return LAYOUTS[kind].name(i); }

  /* ---------------- image helpers ---------------- */
  function loadImage(src) { return new Promise(function (ok, bad) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = bad; im.src = src; }); }
  function fileToImage(file) {
    var u = URL.createObjectURL(file); /* opened straight from the file: big phone photos do not fill the memory */
    return loadImage(u).then(function (im) { setTimeout(function () { URL.revokeObjectURL(u); }, 30000); return im; }, function (e) { URL.revokeObjectURL(u); throw e; });
  }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /* the original photo, limited to 2600 px on the long side (keeps detail, keeps memory sane on phones) */
  function baseCanvas(im) {
    var k = Math.min(1, 2600 / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
    var c = canvasOf(Math.round((im.naturalWidth || im.width) * k), Math.round((im.naturalHeight || im.height) * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------------- camera inside the app ----------------
     Phones often close the app in the background while their own camera is open, and the photo is lost. So the camera opens here.
     camera(name) → Promise of a canvas, 'file' (choose a photo or PDF), 'fail' (no camera / not allowed) or null (closed). */
  var working = 0;
  function camera(name) {
    var md = navigator.mediaDevices; if (!md || !md.getUserMedia) return Promise.resolve('fail');
    working++;
    return new Promise(function (ok) {
      var stream = null, over = false, ov = document.createElement('div'); ov.className = 'idc-cam';
      ov.innerHTML = '<div class="idc-cam-top"><b></b><button type="button" class="idc-x" data-c="no" aria-label="Close">✕</button></div><div class="idc-cam-pic"><video playsinline muted autoplay></video><p>Opening the camera…</p></div>' +
        '<div class="idc-cam-bar"><button type="button" data-c="file">Photo or PDF<br>from phone</button><button type="button" class="idc-shot" data-c="shot" aria-label="Take the photo" disabled></button><span></span></div>';
      ov.querySelector('b').textContent = name; document.body.appendChild(ov);
      var v = ov.querySelector('video'), msg = ov.querySelector('p'), shot = ov.querySelector('.idc-shot');
      function done(r) { if (over) return; over = true; working--; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); v.srcObject = null; ov.remove(); ok(r); }
      ov.querySelector('[data-c="no"]').onclick = function () { done(null); };
      ov.querySelector('[data-c="file"]').onclick = function () { done('file'); };
      shot.onclick = function () {
        if (!v.videoWidth) return;
        try { var c = canvasOf(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); done(baseCanvas(c)); } catch (e) { done('fail'); }
      };
      v.onloadeddata = function () { msg.hidden = true; shot.disabled = false; };
      md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } } }).then(function (s) {
        if (over) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s; v.srcObject = s; var p = v.play(); if (p && p.catch) p.catch(function () {});
        setTimeout(function () { if (!v.videoWidth) done('fail'); }, 8000);
      }, function () { done('fail'); });
    });
  }

  /* ---------------- find the card in the photo ----------------
     1. Shrink to ~700 px. 2. Learn the background colour from the photo's edges.
     3. Mark pixels that differ from the background (Otsu threshold), clean up, keep the biggest blob.
     4. Simplify its outline to 4 corners. Returns corners in the original photo's pixels, or null. */
  function detect(src) {
    var k = Math.min(1, 700 / Math.max(src.width, src.height)), W = Math.max(2, Math.round(src.width * k)), H = Math.max(2, Math.round(src.height * k));
    var c = canvasOf(W, H), x = c.getContext('2d'); x.drawImage(src, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H).data, n = W * H;
    var bw = Math.max(2, Math.round(Math.min(W, H) * 0.04)), rs = [], gs = [], bs = [];
    for (var y = 0; y < H; y++) for (var xx = 0; xx < W; xx++) {
      if (xx >= bw && xx < W - bw && y >= bw && y < H - bw) continue;
      if ((xx + y) % 2) continue;
      var i = (y * W + xx) * 4; rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]);
    }
    function med(a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1] || 0; }
    var br = med(rs), bg = med(gs), bb = med(bs);
    /* difference from background + local edges */
    var dist = new Float32Array(n), lum = new Float32Array(n);
    for (var p = 0; p < n; p++) {
      var r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2];
      lum[p] = 0.299 * r + 0.587 * g + 0.114 * b;
      dist[p] = Math.sqrt((r - br) * (r - br) + (g - bg) * (g - bg) + (b - bb) * (b - bb));
    }
    /* background texture (wood, cloth) has its own spread: use edge-strip spread as noise floor */
    var hist = new Uint32Array(256);
    for (p = 0; p < n; p++) hist[Math.min(255, dist[p] | 0)]++;
    /* threshold: just above the background's own variation (wood grain, cloth), so coloured bands on the card's edge are kept */
    var edgeD = [];
    for (y = 0; y < H; y += 2) for (xx = 0; xx < W; xx += 2) { if (xx >= bw && xx < W - bw && y >= bw && y < H - bw) continue; edgeD.push(dist[y * W + xx]); }
    edgeD.sort(function (p1, q1) { return p1 - q1; });
    var noise = edgeD[Math.floor(edgeD.length * 0.97)] || 0;
    var thr = Math.min(otsu(hist, n), Math.max(20, noise * 1.25 + 8));
    var mask = new Uint8Array(n);
    for (p = 0; p < n; p++) mask[p] = dist[p] > thr ? 1 : 0;
    mask = closeMask(mask, W, H, Math.max(2, Math.round(Math.min(W, H) / 120)));
    var blob = biggestBlob(mask, W, H);
    if (!blob || blob.area < n * 0.08 || blob.area > n * 0.985) return null;
    var hull = convexHull(blob.edge);
    var quad = toQuad(hull);
    if (!quad) return null;
    /* the quad must cover most of the blob, otherwise it is not a card shape */
    if (polyArea(quad) < blob.area * 0.8 || polyArea(quad) > blob.area * 1.35) return null;
    return order(quad.map(function (q) { return { x: q.x / k, y: q.y / k }; }));
  }
  /* ---------------- find ID cards on a PDF page ----------------
     PDF pages are white paper with the card(s) printed on them (e-Aadhaar has front and back side by side, plus letter text).
     Mark everything that is not paper-white, join nearby marks a little, then keep every blob whose outline is a filled
     rectangle with an ID-card or passport shape. Returns a list of 4-corner quads, top-to-bottom then left-to-right. */
  function findCards(src) {
    var k = Math.min(1, 900 / Math.max(src.width, src.height)), W = Math.max(2, Math.round(src.width * k)), H = Math.max(2, Math.round(src.height * k));
    var c = canvasOf(W, H), x = c.getContext('2d'); x.drawImage(src, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H).data, n = W * H, m = new Uint8Array(n);
    for (var p = 0; p < n; p++) { var r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2]; m[p] = (Math.min(r, g, b) < 225 || Math.max(r, g, b) - Math.min(r, g, b) > 25) ? 1 : 0; }
    m = closeMask(m, W, H, Math.max(2, Math.round(Math.min(W, H) / 160)));
    var lab = new Int32Array(n), stack = new Int32Array(n), cur = 0, out = [];
    for (var s0 = 0; s0 < n; s0++) {
      if (!m[s0] || lab[s0]) continue;
      cur++; var sp = 0, area = 0, edge = []; stack[sp++] = s0; lab[s0] = cur;
      while (sp) {
        var q0 = stack[--sp], qx = q0 % W, qy = (q0 / W) | 0, isEdge = false; area++;
        for (var j = 0; j < 4; j++) {
          var nx = qx + (j === 0 ? 1 : j === 1 ? -1 : 0), ny = qy + (j === 2 ? 1 : j === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) { isEdge = true; continue; }
          var q1 = ny * W + nx; if (!m[q1]) { isEdge = true; continue; }
          if (!lab[q1]) { lab[q1] = cur; stack[sp++] = q1; }
        }
        if (isEdge) edge.push({ x: qx, y: qy });
      }
      if (edge.length < 8) continue;
      var hull = convexHull(edge), ha = polyArea(hull);
      if (ha < n * 0.025 || ha > n * 0.97) continue;
      var quad = toQuad(hull); if (!quad) continue;
      var qa = polyArea(quad); if (qa < ha * 0.9) continue;
      var o = order(quad), w1 = Math.hypot(o[1].x - o[0].x, o[1].y - o[0].y), h1 = Math.hypot(o[3].x - o[0].x, o[3].y - o[0].y);
      var ar = Math.max(w1, h1) / Math.max(1, Math.min(w1, h1));
      if (ar < 1.25 || ar > 1.95) continue;
      /* a card is mostly ink-coloured edges + content; plain text paragraphs fill far less of their box */
      if (area < qa * 0.18) continue;
      out.push({ q: o.map(function (pt) { return { x: pt.x / k, y: pt.y / k }; }), cy: (o[0].y + o[2].y) / 2, cx: (o[0].x + o[2].x) / 2, h: Math.min(w1, h1) });
    }
    out.sort(function (a, b) { return Math.abs(a.cy - b.cy) > a.h * 0.5 ? a.cy - b.cy : a.cx - b.cx; });
    return out.map(function (o) { return o.q; });
  }
  function otsu(hist, total) {
    var sum = 0, i; for (i = 0; i < 256; i++) sum += i * hist[i];
    var sumB = 0, wB = 0, best = 0, t = 30;
    for (i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue; var wF = total - wB; if (!wF) break;
      sumB += i * hist[i]; var mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; t = i; }
    }
    return Math.max(18, t);
  }
  function closeMask(m, W, H, r) { return erode(dilate(m, W, H, r), W, H, r); }
  function dilate(m, W, H, r) { return boxPass(m, W, H, r, 1); }
  function erode(m, W, H, r) { return boxPass(m, W, H, r, 0); }
  function boxPass(m, W, H, r, dil) {
    /* separable max/min filter with running counts */
    var t = new Uint8Array(m.length), o = new Uint8Array(m.length), x, y, cnt, need = dil ? 1 : 2 * r + 1;
    for (y = 0; y < H; y++) {
      cnt = 0; var row = y * W;
      for (x = -r; x < W + r; x++) {
        if (x + r < W && x + r >= 0) cnt += m[row + x + r];
        else if (!dil) cnt += 0; // outside counts as empty
        if (x - r - 1 >= 0 && x - r - 1 < W) cnt -= m[row + x - r - 1];
        if (x >= 0 && x < W) t[row + x] = dil ? (cnt > 0 ? 1 : 0) : (cnt >= Math.min(need, Math.min(x + r, W - 1) - Math.max(x - r, 0) + 1) ? 1 : 0);
      }
    }
    for (x = 0; x < W; x++) {
      cnt = 0;
      for (y = -r; y < H + r; y++) {
        if (y + r < H && y + r >= 0) cnt += t[(y + r) * W + x];
        if (y - r - 1 >= 0 && y - r - 1 < H) cnt -= t[(y - r - 1) * W + x];
        if (y >= 0 && y < H) o[y * W + x] = dil ? (cnt > 0 ? 1 : 0) : (cnt >= Math.min(need, Math.min(y + r, H - 1) - Math.max(y - r, 0) + 1) ? 1 : 0);
      }
    }
    return o;
  }
  function biggestBlob(m, W, H) {
    var lab = new Int32Array(m.length), best = null, cur = 0, stack = new Int32Array(m.length);
    for (var s = 0; s < m.length; s++) {
      if (!m[s] || lab[s]) continue;
      cur++; var sp = 0, area = 0, edge = []; stack[sp++] = s; lab[s] = cur;
      while (sp) {
        var p = stack[--sp], x = p % W, y = (p / W) | 0; area++;
        var isEdge = false;
        for (var k = 0; k < 4; k++) {
          var nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) { isEdge = true; continue; }
          var q = ny * W + nx;
          if (!m[q]) { isEdge = true; continue; }
          if (!lab[q]) { lab[q] = cur; stack[sp++] = q; }
        }
        if (isEdge) edge.push({ x: x, y: y });
      }
      if (!best || area > best.area) best = { area: area, edge: edge };
    }
    return best;
  }
  function convexHull(pts) {
    pts = pts.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
    var lower = [], upper = [], i;
    for (i = 0; i < pts.length; i++) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) lower.pop(); lower.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) upper.pop(); upper.push(pts[i]); }
    upper.pop(); lower.pop(); return lower.concat(upper);
  }
  /* best 4-corner polygon inside the hull: largest-area quadrilateral using hull points (cards with rounded corners still give their 4 corners) */
  function toQuad(h) {
    if (h.length < 4) return null;
    if (h.length > 80) { var step = h.length / 80, s = []; for (var t = 0; t < 80; t++) s.push(h[Math.floor(t * step)]); h = s; }
    var n = h.length, best = 0, bq = null;
    for (var a = 0; a < n; a++) {
      var b = (a + 1) % n, c = (a + 2) % n, dd = (a + 3) % n;
      for (var i1 = 1; i1 < n - 2; i1++) {
        b = (a + i1) % n;
        /* for fixed a and b, pick c, d maximising area with a forward scan */
        for (var i2 = i1 + 1; i2 < n - 1; i2++) {
          c = (a + i2) % n;
          var tri1 = Math.abs(cr(h[a], h[b], h[c]));
          var bestD = 0;
          for (var i3 = i2 + 1; i3 < n; i3++) { var dIdx = (a + i3) % n, ar = Math.abs(cr(h[a], h[c], h[dIdx])); if (ar > bestD) { bestD = ar; dd = dIdx; } }
          var area = (tri1 + bestD) / 2;
          if (area > best) { best = area; bq = [h[a], h[b], h[c], h[dd]]; }
        }
      }
      if (a > 20 && n > 40) break; // enough starting points for a near-rectangle
    }
    return bq;
  }
  function cr(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
  function polyArea(q) { var s = 0; for (var i = 0; i < q.length; i++) { var j = (i + 1) % q.length; s += q[i].x * q[j].y - q[j].x * q[i].y; } return Math.abs(s) / 2; }
  /* order corners: top-left, top-right, bottom-right, bottom-left */
  function order(q) {
    var cx = 0, cy = 0; q.forEach(function (p) { cx += p.x / 4; cy += p.y / 4; });
    q = q.slice().sort(function (a, b) { return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx); }); // clockwise starting at the left-ish/top-ish
    var tl = 0, m = Infinity; q.forEach(function (p, i) { if (p.x + p.y < m) { m = p.x + p.y; tl = i; } });
    return [q[tl], q[(tl + 1) % 4], q[(tl + 2) % 4], q[(tl + 3) % 4]];
  }

  /* ---------------- straighten (perspective) ---------------- */
  function homography(src, dst) { // maps dst (rect) -> src (quad)
    var A = [], B = [];
    for (var i = 0; i < 4; i++) {
      var x = dst[i].x, y = dst[i].y, u = src[i].x, v = src[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
    }
    var h = solve(A, B); h.push(1); return h;
  }
  function solve(A, B) {
    var n = B.length, M = A.map(function (r, i) { return r.concat([B[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      for (r = 0; r < n; r++) { if (r === c) continue; var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map(function (r, i) { return r[n] / r[i]; });
  }
  function warp(src, quad, W, H) {
    var h = homography(quad, [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }]);
    var sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, SW = src.width, SH = src.height;
    var out = canvasOf(W, H), ox = out.getContext('2d'), od = ox.createImageData(W, H), o = od.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var X = x + 0.5, Y = y + 0.5, w = h[6] * X + h[7] * Y + 1, u = (h[0] * X + h[1] * Y + h[2]) / w - 0.5, v = (h[3] * X + h[4] * Y + h[5]) / w - 0.5;
      var x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, i = (y * W + x) * 4;
      if (x0 < 0 || y0 < 0 || x0 >= SW - 1 || y0 >= SH - 1) { o[i] = o[i + 1] = o[i + 2] = 255; o[i + 3] = 255; continue; }
      var a = (y0 * SW + x0) * 4, b = a + 4, c = a + SW * 4, dd = c + 4;
      for (var k = 0; k < 3; k++) o[i + k] = (sd[a + k] * (1 - fx) + sd[b + k] * fx) * (1 - fy) + (sd[c + k] * (1 - fx) + sd[dd + k] * fx) * fy;
      o[i + 3] = 255;
    }
    ox.putImageData(od, 0, 0);
    return out;
  }
  /* ---------------- clean up: even out light and sharpen ---------------- */
  function enhance(c) {
    var x = c.getContext('2d'), id = x.getImageData(0, 0, c.width, c.height), d = id.data, n = c.width * c.height;
    /* levels: stretch 0.5 % – 99.5 % luminance */
    var hist = new Uint32Array(256); for (var p = 0; p < n; p++) hist[(0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2]) | 0]++;
    var lo = 0, hi = 255, acc = 0; for (lo = 0; lo < 255 && (acc += hist[lo]) < n * 0.005; lo++);
    acc = 0; for (hi = 255; hi > 0 && (acc += hist[hi]) < n * 0.005; hi--);
    if (hi - lo < 40) { lo = 0; hi = 255; }
    var sc = 255 / (hi - lo);
    for (p = 0; p < n * 4; p++) { if ((p & 3) === 3) continue; d[p] = Math.max(0, Math.min(255, (d[p] - lo) * sc)); }
    /* unsharp mask (3×3 blur, amount 0.7) */
    var W = c.width, H = c.height, s = new Uint8ClampedArray(d);
    for (var y = 1; y < H - 1; y++) for (var xx = 1; xx < W - 1; xx++) for (var k = 0; k < 3; k++) {
      var i = (y * W + xx) * 4 + k;
      var blur = (s[i] * 4 + (s[i - 4] + s[i + 4] + s[i - W * 4] + s[i + W * 4]) * 2 + s[i - W * 4 - 4] + s[i - W * 4 + 4] + s[i + W * 4 - 4] + s[i + W * 4 + 4]) / 16;
      d[i] = s[i] + 0.7 * (s[i] - blur);
    }
    x.putImageData(id, 0, 0);
    return c;
  }
  /* make the final card image for a slot */
  function render(src, quad, L, rot, fit) {
    var W = Math.round(L.w * PX_PER_MM * 0.85), H = Math.round(L.h * PX_PER_MM * 0.85); // ~255 dpi: sharp in print, light in memory
    var q = quad || [{ x: 0, y: 0 }, { x: src.width, y: 0 }, { x: src.width, y: src.height }, { x: 0, y: src.height }];
    /* turn so the long side of the card is across */
    var top = dist(q[0], q[1]) + dist(q[2], q[3]), side = dist(q[1], q[2]) + dist(q[3], q[0]);
    if (side > top * 1.05) q = [q[3], q[0], q[1], q[2]];
    var base = fit ? warpFit(src, q, W, H) : enhance(warp(src, q, W, H)), r = (((rot || 0) % 4) + 4) % 4;
    if (!r) return base;
    /* turned by quarter turns (clockwise); a sideways turn keeps the whole picture, with white at the sides */
    var out = canvasOf(W, H), x = out.getContext('2d'), k = r % 2 ? Math.min(W / H, H / W) : 1;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.translate(W / 2, H / 2); x.rotate(r * Math.PI / 2);
    x.drawImage(base, -W * k / 2, -H * k / 2, W * k, H * k);
    return out;
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  /* the crop box (owner, 27 Dec 2026): drag inside it to move it, a side to make it longer or shorter, a corner to size it.
     "Square box" keeps straight sides; "Free corners" lets every corner go on its own (a photo taken at an angle).
     st = { q: [TL, TR, BR, BL], W, H, square }; paint() draws it. Used by the ID copies and by the staff documents. */
  function cropBox(pic, cv, st, paint) {
    var MIN = 28;
    for (var e = 0; e < 4; e++) { var h = document.createElement('span'); h.className = 'edge ' + (e % 2 ? 'v' : 'h'); h.dataset.e = e; pic.appendChild(h); }
    function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rect() { var x = st.q.map(function (p) { return p.x; }), y = st.q.map(function (p) { return p.y; }); return { l: Math.min.apply(0, x), r: Math.max.apply(0, x), t: Math.min.apply(0, y), b: Math.max.apply(0, y) }; }
    function put(r) { st.q = [{ x: r.l, y: r.t }, { x: r.r, y: r.t }, { x: r.r, y: r.b }, { x: r.l, y: r.b }]; }
    function drag(el, start) {
      el.onpointerdown = function (ev) {
        var go = start(ev); if (!go) return; ev.preventDefault(); ev.stopPropagation(); el.setPointerCapture(ev.pointerId); var sx = ev.clientX, sy = ev.clientY;
        el.onpointermove = function (m) { go(m.clientX - sx, m.clientY - sy); paint(); };
        el.onpointerup = el.onpointercancel = function () { el.onpointermove = null; };
      };
    }
    pic.querySelectorAll('.dot').forEach(function (d) {
      drag(d, function () {
        var n = +d.dataset.n, q0 = st.q.map(function (p) { return { x: p.x, y: p.y }; }), r0 = rect();
        return function (dx, dy) {
          if (!st.square) { st.q[n] = { x: lim(q0[n].x + dx, 0, st.W), y: lim(q0[n].y + dy, 0, st.H) }; return; }
          var r = { l: r0.l, r: r0.r, t: r0.t, b: r0.b };
          if (n === 0 || n === 3) r.l = lim(r0.l + dx, 0, r0.r - MIN); else r.r = lim(r0.r + dx, r0.l + MIN, st.W);
          if (n < 2) r.t = lim(r0.t + dy, 0, r0.b - MIN); else r.b = lim(r0.b + dy, r0.t + MIN, st.H);
          put(r);
        };
      });
    });
    pic.querySelectorAll('.edge').forEach(function (h) {
      drag(h, function () {
        var e = +h.dataset.e, a = e, b = (e + 1) % 4, q0 = st.q.map(function (p) { return { x: p.x, y: p.y }; }), c = (e + 2) % 4, d = (e + 3) % 4;
        return function (dx, dy) { // top / bottom go up and down, left / right go sideways; never past the other side
          [a, b].forEach(function (n) {
            var o = n === a ? d : c;
            if (e % 2) st.q[n] = { x: e === 1 ? lim(q0[n].x + dx, q0[o].x + MIN, st.W) : lim(q0[n].x + dx, 0, q0[o].x - MIN), y: q0[n].y };
            else st.q[n] = { x: q0[n].x, y: e === 2 ? lim(q0[n].y + dy, q0[o].y + MIN, st.H) : lim(q0[n].y + dy, 0, q0[o].y - MIN) };
          });
        };
      });
    });
    drag(cv, function () { // the whole box
      var q0 = st.q.map(function (p) { return { x: p.x, y: p.y }; }), r = rect();
      return function (dx, dy) { dx = lim(dx, -r.l, st.W - r.r); dy = lim(dy, -r.t, st.H - r.b); st.q = q0.map(function (p) { return { x: p.x + dx, y: p.y + dy }; }); };
    });
    var btn = pic.parentNode.querySelector('[data-a="sq"]');
    function label() { if (btn) btn.textContent = st.square ? 'Free corners' : 'Square box'; }
    return {
      place: function () { pic.querySelectorAll('.edge').forEach(function (h) { var a = st.q[+h.dataset.e], b = st.q[(+h.dataset.e + 1) % 4]; h.style.left = (a.x + b.x) / 2 + 'px'; h.style.top = (a.y + b.y) / 2 + 'px'; }); },
      toggle: function () { st.square = !st.square; if (st.square) put(rect()); label(); paint(); },
      guess: function () { // straight already, or tilted?
        var q = st.q, tol = Math.max(6, Math.min(st.W, st.H) * .02);
        st.square = Math.abs(q[0].y - q[1].y) < tol && Math.abs(q[3].y - q[2].y) < tol && Math.abs(q[0].x - q[3].x) < tol && Math.abs(q[1].x - q[2].x) < tol; if (st.square) put(rect()); label();
      }
    };
  }
  /* a box much longer or shorter than the card is not stretched: it sits whole in the middle, white around it */
  function warpFit(src, q, W, H) {
    var w = (dist(q[0], q[1]) + dist(q[2], q[3])) / 2, h = (dist(q[1], q[2]) + dist(q[3], q[0])) / 2, r = (w / h) / (W / H);
    if (!(r > 1.15 || r < 1 / 1.15)) return enhance(warp(src, q, W, H));
    var fw = r > 1 ? W : Math.round(H * w / h), fh = r > 1 ? Math.round(W * h / w) : H, out = canvasOf(W, H), x = out.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(enhance(warp(src, q, fw, fh)), Math.round((W - fw) / 2), Math.round((H - fh) / 2)); return out;
  }

  /* ---------------- the page ---------------- */
  function mount(el, opt) {
    opt = opt || {};
    var token = {}; el._idc = token;
    function alive() { return el.isConnected && el._idc === token; }
    var st = opt.stay || null, busyAt = {};
    var state = { kind: opt.kind || 'id', pages: { id: 1, pp: 1 }, slots: { id: [], pp: [] }, info: { guest: st ? st.guest : '', room: st ? String(st.room) : '', date: opt.today || '' } };
    /* show enough pages to hold every filled slot of this kind (each page holds LAYOUTS[kind].per slots) */
    function fitPages(kind) { var S = state.slots[kind], last = -1; for (var i = 0; i < S.length; i++) if (S[i]) last = i; state.pages[kind] = Math.max(state.pages[kind], Math.floor(last / LAYOUTS[kind].per) + 1, 1); }
    /* saved copies of this stay: load them into their boxes */
    if (st && opt.load) opt.load().then(function (list) {
      (list || []).forEach(function (x) {
        if (!LAYOUTS[x.kind] || state.slots[x.kind][x.slot]) return;
        var s = { fid: x.id, loading: true, saved: true, by: x.by, at: x.at };
        state.slots[x.kind][x.slot] = s;
        opt.fetch(x.id).then(function (data) { s.out = data; s.loading = false; if (state.slots[x.kind][x.slot] === s) draw(); }, function () { s.loading = false; s.failed = true; draw(); });
      });
      fitPages('id'); fitPages('pp');
      draw();
    }, function () { if (opt.toast) opt.toast('Could not load the saved ID copies'); });
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function infoLine() { return [state.info.guest, state.info.room ? 'Room ' + state.info.room : '', state.info.date].filter(Boolean).join(' · '); }
    function headText(p, np) { var base = infoLine(); return np > 1 ? (base ? base + ' · ' : '') + 'Page ' + (p + 1) + ' of ' + np : base; }
    function pageEmpty(p) { var S = state.slots[state.kind], L = LAYOUTS[state.kind]; for (var j = 0; j < L.per; j++) if (S[p * L.per + j]) return false; return true; }
    /* remove the last page (only offered when it is empty): ask first, then drop it */
    function askRemovePage() {
      var ov = document.createElement('div'); ov.className = 'idc-adj';
      ov.innerHTML = '<div class="idc-adj-in"><p><b>Remove this empty page?</b></p><p class="idc-pdf-help">Page ' + state.pages[state.kind] + ' has no IDs on it.</p>' +
        '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="no">Keep it</button><button class="btn btn-quiet danger" type="button" data-a="yes">Remove page</button></div></div>';
      document.body.appendChild(ov);
      function close() { ov.remove(); }
      ov.querySelector('[data-a="no"]').onclick = close;
      ov.querySelector('[data-a="yes"]').onclick = function () { close(); if (state.pages[state.kind] > 1) state.pages[state.kind]--; draw(); };
      ov.onclick = function (e) { if (e.target === ov) close(); };
    }
    /* one .idc-sheet per A4 page; pages > 1 get a "Page n" tag so staff can tell them apart */
    function pagesHTML(L, S) {
      var out = '', np = state.pages[state.kind];
      for (var p = 0; p < np; p++) {
        var start = p * L.per, slots = '';
        for (var j = 0; j < L.per; j++) {
          var i = start + j, name = slotName(state.kind, i), s = S[i];
          slots += '<div class="idc-slot' + (s ? ' full' : '') + (busyAt[state.kind + i] ? ' busy' : '') + '" data-i="' + i + '" style="width:' + L.w + 'mm;height:' + L.h + 'mm" tabindex="0" role="button" aria-label="' + esc(name) + '">' +
            (s && s.out ? '<img alt="' + esc(name) + '" src="' + s.out + '">' : s ? '<span class="idc-ph"><small>' + (s.failed ? 'Could not open the saved copy' : 'Opening saved copy…') + '</small></span>' : '<span class="idc-ph"><b>' + esc(name) + '</b><small>Drop photo here or tap</small></span>') +
            '<span class="idc-tag">' + esc(name) + '</span>' +
            (st && s ? '<span class="idc-st ' + (s.saving ? 'ing' : s.saved ? 'ok' : 'bad') + '">' + (s.saving ? 'Saving…' : s.saved ? 'Saved ✓' : '<button type="button" data-retry="' + i + '">Not saved · retry</button>') + '</span>' : '') +
            (s && s.out ? '<span class="idc-tools"><span class="idc-hint">Tap to view · rotate · adjust</span></span>' : '') + '</div>';
        }
        out += '<div class="idc-sheet idc-' + state.kind + '"><div class="idc-page">' +
          '<div class="idc-head"><b>Nikadi Guest House</b><span>' + esc(headText(p, np)) + '</span></div>' +
          '<div class="idc-grid" style="grid-template-columns:repeat(' + L.cols + ',' + L.w + 'mm);column-gap:' + L.gapX + 'mm;row-gap:' + L.gapY + 'mm">' +
          slots + '</div></div></div>';
      }
      return out;
    }
    function draw() {
      if (!alive()) return;
      var L = LAYOUTS[state.kind], S = state.slots[state.kind];
      el.innerHTML = '<div class="idc-top"><div class="seg idc-kind">' + Object.keys(LAYOUTS).map(function (k) { return '<button type="button" data-kind="' + k + '" aria-pressed="' + (k === state.kind) + '">' + LAYOUTS[k].title + '</button>'; }).join('') + '</div>' +
        (st ? '<div class="idc-stay"><b>Room ' + esc(st.room) + ' · ' + esc(st.guest) + '</b><span>' + esc(opt.stayLine || '') + '</span></div>' :
        '<div class="idc-info"><input class="input" id="idc-g" placeholder="Guest name (printed on top, optional)" maxlength="60" value="' + esc(state.info.guest) + '"><input class="input" id="idc-r" placeholder="Room" maxlength="10" value="' + esc(state.info.room) + '"></div>') +
        '<div class="idc-actions"><button class="btn btn-gold" type="button" id="idc-print">🖨 Print A4</button><button class="btn btn-line" type="button" id="idc-pdf">Download PDF</button>' + (canMove() ? '<button class="btn btn-line" type="button" id="idc-move">Wrong room? Move</button>' : '') + '<button class="btn btn-quiet" type="button" id="idc-clear">Clear all</button></div></div>' +
        '<p class="small">Drag a photo or PDF of the ID onto a box, or tap a box to take / choose a photo or PDF. The ID is found, cut out from the background, straightened and sharpened automatically. Tap a taken ID to <b>view it big, rotate it, fix the corners, replace or delete</b> it. ' +
        (st ? 'Each copy is <b>saved to this stay</b> in Google Drive (Nikadi Guest House Records › year › month › check-in day), so you can open and print it again later. ' : 'Photos stay on this device only and are not saved anywhere. ') +
        'Got more than ' + (state.kind === 'id' ? '4 people' : 'one guest') + '? Tap <b>Add another page</b> below.</p>' +
        pagesHTML(L, S) +
        '<div class="idc-addpage-wrap"><button class="btn btn-line" type="button" id="idc-addpage">+ Add another page</button>' +
        (state.pages[state.kind] > 1 && pageEmpty(state.pages[state.kind] - 1) ? '<button class="btn btn-quiet danger" type="button" id="idc-delpage">Remove empty page</button>' : '') +
        '</div>';
      fit();
      el.querySelectorAll('[data-kind]').forEach(function (b) { b.onclick = function () { state.kind = b.dataset.kind; draw(); }; });
      if (!st) {
        var heads = function () { var np = state.pages[state.kind]; el.querySelectorAll('.idc-head span').forEach(function (x, p) { x.textContent = headText(p, np); }); };
        el.querySelector('#idc-g').oninput = function () { state.info.guest = this.value; heads(); };
        el.querySelector('#idc-r').oninput = function () { state.info.room = this.value; heads(); };
      }
      var clr = el.querySelector('#idc-clear');
      if (st) clr.remove(); else clr.onclick = function () { state.slots[state.kind] = []; state.pages[state.kind] = 1; draw(); };
      if (el.querySelector('#idc-move')) el.querySelector('#idc-move').onclick = function () { moveBox(null); };
      el.querySelector('#idc-addpage').onclick = function () { state.pages[state.kind]++; draw(); };
      var delp = el.querySelector('#idc-delpage'); if (delp) delp.onclick = function () { askRemovePage(); };
      el.querySelector('#idc-print').onclick = function () { printPage(); };
      el.querySelector('#idc-pdf').onclick = function () { pdfPage(this); };
      el.querySelectorAll('.idc-slot').forEach(function (sl) {
        var i = +sl.dataset.i;
        sl.onclick = function (e) { if (e.target.closest('.idc-st button')) return; var cur = state.slots[state.kind][i]; if (cur && cur.loading) return; if (cur && cur.out) viewer(i); else pick(i); };
        sl.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var cur = state.slots[state.kind][i]; if (cur && cur.out) viewer(i); else pick(i); } };
        sl.ondragover = function (e) { e.preventDefault(); sl.classList.add('over'); };
        sl.ondragleave = function () { sl.classList.remove('over'); };
        sl.ondrop = function (e) { e.preventDefault(); sl.classList.remove('over'); var f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) take(i, f); };
      });
      el.querySelectorAll('[data-retry]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.retry; store(state.kind, i, state.slots[state.kind][i]); }; });
    }
    /* paste a photo: goes into the first empty box */
    document.addEventListener('paste', function (e) {
      if (!alive() || document.querySelector('.idc-adj')) return;
      var f = Array.prototype.slice.call((e.clipboardData && e.clipboardData.files) || []).filter(function (x) { return /^image\//.test(x.type) || isPdf(x); })[0];
      if (!f) return;
      var S = state.slots[state.kind], tot = state.pages[state.kind] * LAYOUTS[state.kind].per, i = 0; while (i < tot && S[i]) i++;
      if (i < tot) take(i, f);
    });
    /* a saved copy has no original photo on this device: use the saved picture itself for Adjust / rotate */
    var target = -1;
    /* The file boxes live outside the page part that is redrawn, so a redraw while the phone's camera or gallery is open cannot lose the photo. */
    document.querySelectorAll('.idc-in').forEach(function (x) { x.remove(); });
    function fileBox(accept, cam) {
      var f = document.createElement('input'); f.type = 'file'; f.accept = accept; f.className = 'idc-in'; f.hidden = true; if (cam) f.setAttribute('capture', 'environment');
      f.onchange = function () { var x = f.files[0]; if (x && target >= 0 && alive()) take(target, x); f.value = ''; };
      document.body.appendChild(f); return f;
    }
    var anyFile = fileBox('image/*,application/pdf,.pdf'), camFile = fileBox('image/*', true);
    var phone = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches);
    function pick(i) {
      target = i; if (!phone) { anyFile.click(); return; }
      camera(slotName(state.kind, i)).then(function (r) {
        if (!r || !alive()) return;
        if (typeof r !== 'string') return take(i, r);
        /* the phone only opens its gallery or camera from a tap, so ask with buttons */
        var bad = r === 'fail', ov = overlay('<p><b>' + esc(slotName(state.kind, i)) + '</b></p>' + (bad ? '<p class="idc-pdf-help">The camera could not open here. Allow the camera for this app in the phone\'s settings, or use one of these:</p>' : '') +
          '<div class="idc-adj-btns">' + (bad ? '<button class="btn btn-gold" type="button" data-a="cam">Use the phone\'s camera</button>' : '') + '<button class="btn ' + (bad ? 'btn-quiet' : 'btn-gold') + '" type="button" data-a="file">Choose photo or PDF</button><button class="btn btn-quiet" type="button" data-a="no">Cancel</button></div>');
        ov.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { ov.remove(); if (b.dataset.a === 'cam') camFile.click(); if (b.dataset.a === 'file') anyFile.click(); }; });
      });
    }
    function removeSlot(kind, i) {
      var s = state.slots[kind][i];
      if (st && s && s.fid) opt.remove(s.fid).then(function () { if (opt.toast) opt.toast('Removed'); }, function () { if (opt.toast) opt.toast('Could not remove it'); });
      state.slots[kind][i] = null; draw();
    }
    function turn(kind, i, by) {
      var s = state.slots[kind][i];
      return withSrc(s).then(function () { s.rot = (((s.rot || 0) + by) % 4 + 4) % 4; s.out = render(s.src, s.quad, LAYOUTS[kind], s.rot, !!s.fit).toDataURL('image/jpeg', 0.9); draw(); store(kind, i, s); return s; });
    }
    /* tap a saved ID: see it big, turn it, fix the corners, replace or delete it */
    function viewer(i) {
      var kind = state.kind, name = slotName(kind, i);
      var ov = document.createElement('div'); ov.className = 'idc-view';
      ov.innerHTML = '<div class="idc-view-top"><b>' + esc(name) + '</b><span class="idc-view-st"></span><button type="button" class="idc-x" data-a="close" aria-label="Close">✕</button></div>' +
        '<div class="idc-view-pic"><img alt="' + esc(name) + '"></div>' +
        '<div class="idc-view-bar' + (st && opt.move ? ' six' : '') + '">' +
        '<button type="button" data-a="left"><span>↺</span>Rotate left</button>' +
        '<button type="button" data-a="right"><span>↻</span>Rotate right</button>' +
        '<button type="button" data-a="adj"><span>⌗</span>Crop again</button>' +
        '<button type="button" data-a="new"><span>📷</span>Replace</button>' +
        (st && opt.move ? '<button type="button" data-a="move"><span>⇄</span>Move room</button>' : '') +
        '<button type="button" data-a="del" class="del"><span>🗑</span>Delete</button></div>' +
        '<div class="idc-view-ask" hidden><p>Delete this ID copy' + (st ? ' from the stay' : '') + '?</p><div><button type="button" class="btn btn-quiet" data-a="no">Keep it</button><button type="button" class="btn btn-quiet danger" data-a="yes">Delete</button></div></div>';
      document.body.appendChild(ov);
      var img = ov.querySelector('img'), pic = ov.querySelector('.idc-view-pic'), ask = ov.querySelector('.idc-view-ask'), stEl = ov.querySelector('.idc-view-st');
      function show() {
        var s = state.slots[kind][i]; if (!s) { close(); return; }
        img.src = s.out;
        stEl.textContent = !st ? '' : s.saving ? 'Saving…' : s.saved ? 'Saved ✓' : 'Not saved';
        stEl.className = 'idc-view-st ' + (s.saving ? 'ing' : s.saved ? 'ok' : 'bad');
      }
      var tick = setInterval(function () { if (!ov.isConnected) { clearInterval(tick); return; } show(); }, 700);
      function close() { clearInterval(tick); document.removeEventListener('keydown', key); ov.remove(); }
      function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') act('left'); else if (e.key === 'ArrowRight') act('right'); }
      document.addEventListener('keydown', key);
      img.onclick = function () { pic.classList.toggle('zoom'); };
      function act(a) {
        if (a === 'close') return close();
        if (a === 'left' || a === 'right') { turn(kind, i, a === 'left' ? -1 : 1).then(show); return; }
        if (a === 'adj') { close(); adjust(i); return; }
        if (a === 'new') { close(); pick(i); return; }
        if (a === 'move') { var c = state.slots[kind][i]; if (!c || !c.saved || !c.fid) { if (opt.toast) opt.toast('Wait until it is saved'); return; } close(); moveBox({ kind: kind, i: i }); return; }
        if (a === 'del') { ask.hidden = false; return; }
        if (a === 'no') { ask.hidden = true; return; }
        if (a === 'yes') { close(); removeSlot(kind, i); }
      }
      ov.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { act(b.dataset.a); }; });
      ov.onclick = function (e) { if (e.target === ov) close(); };
      show();
    }
    /* taken in the wrong room: choose the photos, choose the right room; nothing is deleted */
    function savedSlots() { var a = []; Object.keys(LAYOUTS).forEach(function (k) { state.slots[k].forEach(function (s, i) { if (s && s.saved && !s.saving && s.fid) a.push({ kind: k, i: i, s: s }); }); }); return a; }
    function canMove() { return !!(st && opt.move && opt.rooms && savedSlots().length); }
    function moveBox(from) {
      var L = savedSlots(), to = null, ov = document.createElement('div'); ov.className = 'idc-move';
      function group(x) { return x.kind + Math.floor(x.i / (x.kind === 'id' ? 2 : 3)); }
      var on = L.map(function (x) { return from ? group(x) === group(from) : true; });
      ov.innerHTML = '<div class="idc-move-in"><div class="idc-move-top"><b>Move ID to another room</b><button type="button" class="idc-x" data-a="no" aria-label="Close">✕</button></div>' +
        '<p>1. Which photos? Now in <b>Room ' + esc(st.room) + ' · ' + esc(st.guest) + '</b></p><div class="idc-move-pics">' + L.map(function (x, n) { return '<button type="button" data-n="' + n + '" aria-pressed="' + on[n] + '"><img alt="" src="' + (x.s.out || '') + '"><small>' + esc(slotName(x.kind, x.i)) + '</small></button>'; }).join('') + '</div>' +
        '<p>2. Which room is right?</p><div class="idc-move-rooms">Loading…</div><div class="idc-move-go"><button type="button" class="btn btn-gold big-cta" data-a="go" disabled>Move</button></div></div>';
      document.body.appendChild(ov); working++;
      var go = ov.querySelector('[data-a="go"]'), box = ov.querySelector('.idc-move-rooms'), shut = false;
      function close() { if (shut) return; shut = true; working--; document.removeEventListener('keydown', key); ov.remove(); }
      function key(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', key);
      function lab() { var n = on.filter(Boolean).length; go.disabled = !n || !to; go.textContent = !n ? 'Choose the photos' : !to ? 'Choose the room' : 'Move ' + n + (n > 1 ? ' photos' : ' photo') + ' to Room ' + to.room + ' · ' + String(to.guest).split(' ')[0]; }
      ov.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { var n = +b.dataset.n; on[n] = !on[n]; b.setAttribute('aria-pressed', on[n]); lab(); }; });
      ov.querySelector('[data-a="no"]').onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
      opt.rooms().then(function (R) {
        R = R.filter(function (r) { return r.id !== st.id; });
        function row(r) { return '<button type="button" data-to="' + esc(r.id) + '" aria-pressed="false"><b>Room ' + esc(r.room) + ' · ' + esc(r.guest) + '</b><small>' + esc(r.line) + ' · ' + (r.ids ? r.ids + (r.ids > 1 ? ' IDs' : ' ID') + ' there' : 'no ID yet') + '</small></button>'; }
        var now = R.filter(function (r) { return r.now; }), past = R.filter(function (r) { return !r.now; });
        box.innerHTML = (now.length ? now.map(row).join('') : '<p>Nobody else is staying now.</p>') + (past.length ? '<details><summary>Already checked out</summary>' + past.map(row).join('') + '</details>' : '');
        box.querySelectorAll('[data-to]').forEach(function (b) { b.onclick = function () { to = R.filter(function (r) { return r.id === b.dataset.to; })[0]; box.querySelectorAll('[data-to]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); lab(); }; });
      }, function () { box.textContent = 'Could not load the rooms. Close and try again.'; });
      go.onclick = function () {
        var pick = L.filter(function (x, n) { return on[n]; }); go.disabled = true; go.textContent = 'Moving…';
        opt.move(pick.map(function (x) { return x.s.fid; }), to.id).then(function (r) {
          pick.forEach(function (x) { if (state.slots[x.kind][x.i] === x.s) state.slots[x.kind][x.i] = null; });
          close(); draw(); if (opt.toast) opt.toast('Moved to Room ' + r.room + ' · ' + r.guest);
        }, function (e) { lab(); if (opt.toast) opt.toast(opt.errText ? opt.errText(e) : 'Could not move it. Nothing was changed.'); });
      };
      lab();
    }
    function withSrc(s) {
      if (s.src) return Promise.resolve(s);
      return loadImage(s.out).then(function (im) { s.src = baseCanvas(im); s.quad = null; s.rot = 0; return s; });
    }
    /* save one box to the stay (replaces what was saved in that box before) */
    function store(kind, i, s) {
      if (!st || !opt.save || !s || !s.out) return;
      s.saving = true; s.saved = false; draw();
      var n = (s.ver = (s.ver || 0) + 1);
      opt.save(kind, i, s.out).then(function (r) {
        if (s.ver !== n) return; s.saving = false; s.saved = true; s.fid = r && r.id; if (state.slots[kind][i] === s) draw();
      }, function () { if (s.ver !== n) return; s.saving = false; s.saved = false; if (state.slots[kind][i] === s) draw(); if (opt.toast) opt.toast('Could not save the ID copy. Tap retry.'); });
    }
    function busy(i, on, kind) { kind = kind || state.kind; if (!!busyAt[kind + i] !== on) working += on ? 1 : -1; busyAt[kind + i] = on; if (kind !== state.kind) return; var sl = el.querySelector('.idc-slot[data-i="' + i + '"]'); if (sl) sl.classList.toggle('busy', on); }
    /* ---------- PDF IDs (e-Aadhaar, scanned copies): open the PDF, pick the page, then crop like a photo ---------- */
    function isPdf(f) { return !!f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')); }
    var pdfjsP = null, lastPdf = null;
    function pdfjs() {
      if (!pdfjsP) {
        var b = new URL((opt.base || '') + 'vendor/', location.href).href;
        pdfjsP = (new Function('u', 'return import(u)'))(b + 'pdf.min.mjs').then(function (m) { m.GlobalWorkerOptions.workerSrc = b + 'pdf.worker.min.mjs'; return m; });
        pdfjsP.catch(function () { pdfjsP = null; });
      }
      return pdfjsP;
    }
    function overlay(html) { var ov = document.createElement('div'); ov.className = 'idc-adj'; ov.innerHTML = '<div class="idc-adj-in idc-pdf">' + html + '</div>'; document.body.appendChild(ov); return ov; }
    function askPassword(wrong) {
      return new Promise(function (ok) {
        var ov = overlay('<p><b>This PDF is locked with a password.</b></p>' + (wrong ? '<p class="idc-pdf-bad">That password did not work. Please try again.</p>' : '') +
          '<p class="idc-pdf-help">e-Aadhaar: the first 4 letters of the name in CAPITALS + year of birth, for example <b>RADH1990</b>. Ask the guest if unsure.</p>' +
          '<input class="input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PDF password">' +
          '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="no">Cancel</button><button class="btn btn-gold" type="button" data-a="ok">Open PDF</button></div>');
        var inp = ov.querySelector('input'); setTimeout(function () { inp.focus(); }, 30);
        function done(v) { ov.remove(); ok(v); }
        ov.querySelector('[data-a="ok"]').onclick = function () { done(inp.value); };
        ov.querySelector('[data-a="no"]').onclick = function () { done(null); };
        inp.onkeydown = function (e) { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); };
      });
    }
    function openPdf(f) {
      var key = [f.name, f.size, f.lastModified].join('|');
      if (lastPdf && lastPdf.key === key) return Promise.resolve(lastPdf.doc);
      return Promise.all([pdfjs(), f.arrayBuffer()]).then(function (r) {
        var task = r[0].getDocument({ data: new Uint8Array(r[1]) });
        task.onPassword = function (update, reason) {
          askPassword(reason === 2).then(function (pw) { if (pw == null) { task.destroy(); } else update(pw); });
        };
        return task.promise.then(function (doc) { if (lastPdf && lastPdf.doc !== doc) { try { var od = lastPdf.doc; (od.loadingTask || od).destroy(); } catch (x) {} } lastPdf = { key: key, doc: doc }; return doc; },
          function (e) { if (task.destroyed || /destroy/i.test(String(e && (e.name + e.message)))) throw { cancel: true }; throw e; });
      });
    }
    function pageCanvas(doc, n, longSide) {
      return doc.getPage(n).then(function (pg) {
        var v1 = pg.getViewport({ scale: 1 }), k = Math.min(5, longSide / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: k });
        var c = canvasOf(Math.round(vp.width), Math.round(vp.height)), cx = c.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
        return pg.render({ canvasContext: cx, viewport: vp }).promise.then(function () { return c; });
      });
    }
    function pickPage(doc) {
      var n = Math.min(doc.numPages, 12);
      if (n === 1) return Promise.resolve(1);
      var nums = []; for (var j = 1; j <= n; j++) nums.push(j);
      return Promise.all(nums.map(function (j) { return pageCanvas(doc, j, 260); })).then(function (thumbs) {
        return new Promise(function (ok) {
          var ov = overlay('<p><b>Which page has the ID?</b></p><div class="idc-pages">' + thumbs.map(function (c, j) { return '<button type="button" data-p="' + (j + 1) + '"><img alt="Page ' + (j + 1) + '" src="' + c.toDataURL('image/jpeg', 0.7) + '"><span>Page ' + (j + 1) + '</span></button>'; }).join('') + '</div>' +
            (doc.numPages > n ? '<p class="idc-pdf-help">Showing the first ' + n + ' of ' + doc.numPages + ' pages.</p>' : '') +
            '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="no">Cancel</button></div>');
          ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { ov.remove(); ok(+b.dataset.p); }; });
          ov.querySelector('[data-a="no"]').onclick = function () { ov.remove(); ok(null); };
        });
      });
    }
    function pdfToCanvas(f) {
      return openPdf(f).then(function (doc) {
        return pickPage(doc).then(function (n) { if (!n) throw { cancel: true }; return pageCanvas(doc, n, 2600); });
      });
    }
    function take(i, f) {
      var kind = state.kind, pdf = isPdf(f);
      busy(i, true);
      (pdf ? pdfToCanvas(f) : f.getContext ? Promise.resolve(f) : fileToImage(f).then(baseCanvas)).then(function (src) {
        setTimeout(function () { try {
          var L = LAYOUTS[kind], quad = null, cards = [];
          if (pdf) { try { cards = findCards(src); } catch (e) { cards = []; } }
          if (cards.length) quad = cards[0];
          else { try { quad = detect(src); } catch (e) { quad = null; } }
          function put(at, q) {
            var s = { src: src, quad: q, rot: 0, auto: !!q, pdf: pdf };
            s.out = render(src, q, L, 0).toDataURL('image/jpeg', 0.9);
            var old = state.slots[kind][at]; if (old && old.fid) s.fid = old.fid;
            state.slots[kind][at] = s; return s;
          }
          var s1 = put(i, quad), both = false;
          /* e-Aadhaar: front and back on one page. Dropped on a "front" box with the "back" box free → fill both. */
          if (pdf && kind === 'id' && cards.length >= 2 && i % 2 === 0 && !state.slots[kind][i + 1]) { put(i + 1, cards[1]); both = true; }
          busy(i, false, kind); draw(); store(kind, i, s1); if (both) store(kind, i + 1, state.slots[kind][i + 1]);
          if (pdf && !cards.length && state.kind === kind) adjust(i); /* nothing card-shaped found: let staff set the corners */
          else if (both && opt.toast) opt.toast('Front and back taken from the PDF. Tap an ID to fix a corner.');
          else if (pdf && opt.toast) opt.toast('ID taken from the PDF. Tap it to fix a corner.');
          else if (!quad && opt.toast) opt.toast('Could not find the ID edges. Tap the ID → Crop again.');
        } catch (e) { busy(i, false, kind); if (root.console) console.warn('ID copy', e); if (opt.toast) opt.toast('That photo could not be read. Please take it again.'); } }, 30);
      }, function (e) {
        busy(i, false, kind);
        if (e && e.cancel) return;
        if (root.console) console.warn('ID copy: could not open file', e);
        if (opt.toast) opt.toast(pdf ? 'That PDF could not be opened' : 'That photo could not be opened');
      });
    }
    /* manual corners */
    function adjust(i) {
      var kind = state.kind; withSrc(state.slots[kind][i]).then(function (s) { adjustNow(i, kind, s); });
    }
    function adjustNow(i, kind, s) {
      var L = LAYOUTS[kind];
      var ov = document.createElement('div'); ov.className = 'idc-adj';
      var maxW = Math.min(window.innerWidth - 32, 900), maxH = window.innerHeight - 170, k = Math.min(maxW / s.src.width, maxH / s.src.height);
      var W = Math.round(s.src.width * k), H = Math.round(s.src.height * k);
      var q = (s.quad || [{ x: s.src.width * 0.1, y: s.src.height * 0.1 }, { x: s.src.width * 0.9, y: s.src.height * 0.1 }, { x: s.src.width * 0.9, y: s.src.height * 0.9 }, { x: s.src.width * 0.1, y: s.src.height * 0.9 }]).map(function (p) { return { x: p.x * k, y: p.y * k }; });
      ov.innerHTML = '<div class="idc-adj-in"><p>' + (s.pdf ? 'Page from the PDF: put the box on this side of the ID, then tap Done. For the other side, add the same PDF to the next box.' : 'Drag the box to move it. Drag a side or a corner to make it bigger, smaller, longer or shorter.') + '</p><div class="idc-adj-pic" style="width:' + W + 'px;height:' + H + 'px"><canvas width="' + W + '" height="' + H + '"></canvas>' +
        [0, 1, 2, 3].map(function (n) { return '<span class="dot" data-n="' + n + '"></span>'; }).join('') + '</div>' +
        '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="auto">Find automatically</button><button class="btn btn-quiet" type="button" data-a="sq">Free corners</button><button class="btn btn-quiet" type="button" data-a="full">Use whole photo</button><button class="btn btn-quiet" type="button" data-a="cancel">Cancel</button><button class="btn btn-gold" type="button" data-a="ok">Done</button></div></div>';
      document.body.appendChild(ov);
      var cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), dots = ov.querySelectorAll('.dot'), st = { q: q, W: W, H: H, square: true };
      var cb = cropBox(ov.querySelector('.idc-adj-pic'), cv, st, paint);
      function paint() {
        var q = st.q;
        cx.drawImage(s.src, 0, 0, W, H);
        cx.fillStyle = 'rgba(0,0,0,.45)'; cx.beginPath(); cx.rect(0, 0, W, H); cx.moveTo(q[0].x, q[0].y); for (var j = 3; j >= 0; j--) cx.lineTo(q[j].x, q[j].y); cx.closePath(); cx.fill('evenodd');
        cx.strokeStyle = '#e0be7a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(q[0].x, q[0].y); for (j = 1; j < 4; j++) cx.lineTo(q[j].x, q[j].y); cx.closePath(); cx.stroke();
        cb.place(); dots.forEach(function (d, j) { d.style.left = q[j].x + 'px'; d.style.top = q[j].y + 'px'; });
      }
      cb.guess(); paint();
      ov.querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = function () {
          var a = b.dataset.a;
          if (a === 'auto') { var f = detect(s.src); if (f) { st.q = f.map(function (p) { return { x: p.x * k, y: p.y * k }; }); cb.guess(); paint(); } else if (opt.toast) opt.toast('Could not find it. Please drag the box.'); return; }
          if (a === 'sq') { cb.toggle(); return; }
          if (a === 'full') { st.q = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }]; paint(); return; }
          if (a === 'ok') { s.quad = order(st.q.map(function (p) { return { x: p.x / k, y: p.y / k }; })); s.rot = 0; s.fit = true; s.out = render(s.src, s.quad, L, 0, true).toDataURL('image/jpeg', 0.9); draw(); store(kind, i, s); }
          ov.remove();
        };
      });
    }
    /* scale the A4 preview to the screen */
    function fit() {
      if (!alive()) return;
      var mmPx = 96 / 25.4;
      el.querySelectorAll('.idc-sheet').forEach(function (sh) {
        var pg = sh.querySelector('.idc-page'); if (!pg) return;
        var k = Math.min(1, (sh.clientWidth - 2) / (210 * mmPx));
        pg.style.transform = 'scale(' + k + ')'; sh.style.height = (297 * mmPx * k + 2) + 'px';
      });
    }
    window.addEventListener('resize', fit);
    function pageHTML() {
      var L = LAYOUTS[state.kind], S = state.slots[state.kind], np = state.pages[state.kind], pages = '';
      for (var p = 0; p < np; p++) {
        var start = p * L.per, cells = '';
        for (var j = 0; j < L.per; j++) {
          var i = start + j, name = slotName(state.kind, i), s = S[i] && S[i].out ? S[i] : null;
          cells += '<div class="slot' + (s ? '' : ' empty') + '">' + (s ? '<img src="' + s.out + '">' : '') + '<span class="lab">' + esc(name) + '</span></div>';
        }
        pages += '<div class="page"' + (p < np - 1 ? ' style="page-break-after:always"' : '') + '><div class="head"><b>Nikadi Guest House</b><span>' + esc(headText(p, np)) + '</span></div><div class="grid">' + cells + '</div></div>';
      }
      return '<!doctype html><html><head><meta charset="utf-8"><title>ID copies · ' + esc(state.info.guest || L.title) + '</title><style>' +
        '@page{size:A4;margin:0}html,body{margin:0;background:#fff;font-family:Helvetica,Arial,sans-serif;color:#222}' +
        '.page{width:210mm;height:296mm;box-sizing:border-box;padding:12mm 14mm;display:flex;flex-direction:column;align-items:center}' +
        '.page{justify-content:flex-start}' +
        '.head{width:100%;display:flex;justify-content:space-between;font-size:9pt;border-bottom:.3mm solid #999;padding-bottom:2mm;margin-bottom:' + (state.kind === 'id' ? 8 : 4) + 'mm}' +
        '.grid{display:grid;grid-template-columns:repeat(' + L.cols + ',' + L.w + 'mm);column-gap:' + L.gapX + 'mm;row-gap:' + L.gapY + 'mm}' +
        '.slot{width:' + L.w + 'mm;height:' + L.h + 'mm;position:relative}.slot img{width:100%;height:100%;display:block;border-radius:' + (state.kind === 'id' ? '3mm' : '1mm') + '}' +
        '.slot.empty{border:.2mm dashed #bbb}.lab{position:absolute;left:0;bottom:-4.2mm;font-size:7pt;color:#777}' +
        '</style></head><body>' + pages + '</body></html>';
    }
    function printPage() {
      var w = window.open('', '_blank'); if (!w) { if (opt.toast) opt.toast('Allow pop-ups to print'); return; }
      w.document.open(); w.document.write(pageHTML()); w.document.close();
      var imgs = Array.prototype.slice.call(w.document.images);
      Promise.all(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); })).then(function () { setTimeout(function () { w.focus(); w.print(); }, 250); });
    }
    function pdfPage(btn) {
      var L = LAYOUTS[state.kind], S = state.slots[state.kind];
      function go() {
        var pdf = new root.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), left = (210 - (L.cols * L.w + (L.cols - 1) * L.gapX)) / 2, top = state.kind === 'id' ? 30 : 23, np = state.pages[state.kind];
        for (var p = 0; p < np; p++) {
          if (p > 0) pdf.addPage();
          pdf.setFontSize(9); pdf.setTextColor(0); pdf.text('Nikadi Guest House', 14, 16);
          var info = headText(p, np);
          if (info) pdf.text(info, 196, 16, { align: 'right' });
          pdf.setDrawColor(150); pdf.line(14, 19, 196, 19);
          for (var j = 0; j < L.per; j++) {
            var i = p * L.per + j, name = slotName(state.kind, i);
            var r = Math.floor(j / L.cols), c = j % L.cols, x = left + c * (L.w + L.gapX), y = top + r * (L.h + L.gapY);
            if (S[i] && S[i].out) pdf.addImage(S[i].out, 'JPEG', x, y, L.w, L.h, undefined, 'FAST'); else { pdf.setDrawColor(190); pdf.rect(x, y, L.w, L.h); }
            pdf.setFontSize(7); pdf.setTextColor(120); pdf.text(name, x, y + L.h + 3.5); pdf.setTextColor(0);
          }
        }
        pdf.save('ID-copies' + (state.info.room ? '-Room-' + state.info.room : '') + (state.info.guest ? '-' + state.info.guest.replace(/[^A-Za-z0-9]+/g, '-') : '') + '.pdf');
      }
      if (root.jspdf) return go();
      btn.disabled = true;
      var sc = document.createElement('script'); sc.src = (opt.base || '') + 'vendor/jspdf.umd.min.js';
      sc.onload = function () { btn.disabled = false; go(); }; sc.onerror = function () { btn.disabled = false; if (opt.toast) opt.toast('Could not load the PDF maker'); };
      document.head.appendChild(sc);
    }
    draw();
    return { state: state, detect: detect, findCards: findCards, layouts: LAYOUTS };
  }

  /* ---------------- capture one document (used by the Employees page) ----------------
     capture(file, { mode: 'card' | 'page' | 'photo', title, toast, base }) → Promise of { url, data, src } or null if cancelled.
     A PDF is opened (asks for its password if it has one), a page is chosen, then the picture is shown for editing:
     card / page: drag the 4 corners, turn it, find the edges again or use the whole picture; photo: move and size a portrait frame. */
  var capPdfP = null;
  function capPdfjs(base) {
    if (!capPdfP) { capPdfP = (new Function('u', 'return import(u)'))(base + 'pdf.min.mjs').then(function (m) { m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs'; return m; }); capPdfP.catch(function () { capPdfP = null; }); }
    return capPdfP;
  }
  function capOverlay(html, cls) { var ov = document.createElement('div'); ov.className = 'idc-adj'; ov.innerHTML = '<div class="idc-adj-in ' + (cls || 'idc-pdf') + '">' + html + '</div>'; document.body.appendChild(ov); return ov; }
  function capEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function capPassword(wrong) {
    return new Promise(function (ok) {
      var ov = capOverlay('<p><b>This PDF is locked with a password.</b></p>' + (wrong ? '<p class="idc-pdf-bad">That password did not work. Please try again.</p>' : '') +
        '<p class="idc-pdf-help">e-Aadhaar: the first 4 letters of the name in CAPITALS + year of birth, for example <b>RADH1990</b>.</p>' +
        '<input class="input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PDF password">' +
        '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="no">Cancel</button><button class="btn btn-gold" type="button" data-a="ok">Open PDF</button></div>');
      var inp = ov.querySelector('input'); setTimeout(function () { inp.focus(); }, 30);
      function done(v) { ov.remove(); ok(v); }
      ov.querySelector('[data-a="ok"]').onclick = function () { done(inp.value); };
      ov.querySelector('[data-a="no"]').onclick = function () { done(null); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); };
    });
  }
  function capOpenPdf(f, base) {
    return Promise.all([capPdfjs(base), f.arrayBuffer()]).then(function (r) {
      var task = r[0].getDocument({ data: new Uint8Array(r[1]) });
      task.onPassword = function (update, reason) { capPassword(reason === 2).then(function (pw) { if (pw == null) task.destroy(); else update(pw); }); };
      return task.promise.then(null, function (e) { if (task.destroyed || /destroy/i.test(String(e && (e.name + e.message)))) throw { cancel: true }; throw e; });
    });
  }
  function capPage(doc, n, longSide) {
    return doc.getPage(n).then(function (pg) {
      var v1 = pg.getViewport({ scale: 1 }), k = Math.min(5, longSide / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: k });
      var c = canvasOf(Math.round(vp.width), Math.round(vp.height)), cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
      return pg.render({ canvasContext: cx, viewport: vp }).promise.then(function () { return c; });
    });
  }
  function capPickPage(doc, title) {
    var n = Math.min(doc.numPages, 12); if (n === 1) return Promise.resolve(1);
    var nums = []; for (var j = 1; j <= n; j++) nums.push(j);
    return Promise.all(nums.map(function (j) { return capPage(doc, j, 260); })).then(function (th) {
      return new Promise(function (ok) {
        var ov = capOverlay('<p><b>Which page has the ' + capEsc(title || 'document') + '?</b></p><div class="idc-pages">' + th.map(function (c, j) { return '<button type="button" data-p="' + (j + 1) + '"><img alt="Page ' + (j + 1) + '" src="' + c.toDataURL('image/jpeg', .8) + '"><span>Page ' + (j + 1) + '</span></button>'; }).join('') + '</div>' +
          '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="no">Cancel</button></div>');
        ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { ov.remove(); ok(+b.dataset.p); }; });
        ov.querySelector('[data-a="no"]').onclick = function () { ov.remove(); ok(null); };
      });
    });
  }
  function turnCanvas(c, r) {
    r = ((r % 4) + 4) % 4; if (!r) return c;
    var o = canvasOf(r % 2 ? c.height : c.width, r % 2 ? c.width : c.height), x = o.getContext('2d');
    x.translate(o.width / 2, o.height / 2); x.rotate(r * Math.PI / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return o;
  }
  function capEdit(src0, o) {
    return new Promise(function (ok) {
      var rot = 0, src = src0, photo = o.mode === 'photo', q = null, box = null;
      var ov = capOverlay('<p>' + (photo ? 'Move the frame over the face and drag its corner to make it bigger or smaller.' : 'Put the box on the ' + capEsc(o.title || 'document') + ': drag it to move, drag a side or a corner to size it. Then tap Done.') + '</p>' +
        '<div class="idc-adj-pic"><canvas></canvas>' + (photo ? '<span class="dot" data-n="r"></span>' : [0, 1, 2, 3].map(function (n) { return '<span class="dot" data-n="' + n + '"></span>'; }).join('')) + '</div>' +
        '<div class="idc-adj-btns"><button class="btn btn-quiet" type="button" data-a="l">↺ Turn</button><button class="btn btn-quiet" type="button" data-a="r">↻ Turn</button>' +
        (photo ? '' : '<button class="btn btn-quiet" type="button" data-a="auto">Find edges</button><button class="btn btn-quiet" type="button" data-a="sq">Free corners</button><button class="btn btn-quiet" type="button" data-a="full">Whole picture</button>') +
        '<button class="btn btn-quiet" type="button" data-a="no">Cancel</button><button class="btn btn-gold" type="button" data-a="ok">Done</button></div>', 'idc-cap');
      var cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), dots = ov.querySelectorAll('.dot'), W, H, k, st = { q: null, W: 0, H: 0, square: true };
      var cb = photo ? null : cropBox(ov.querySelector('.idc-adj-pic'), cv, st, paint);
      function setup(first) {
        var maxW = Math.min(window.innerWidth - 32, 900), maxH = window.innerHeight - 190; k = Math.min(maxW / src.width, maxH / src.height, 1.5);
        W = Math.round(src.width * k); H = Math.round(src.height * k); cv.width = W; cv.height = H;
        if (photo) { var bw = Math.min(W * 0.7, H * 0.7 * 0.8); box = { x: (W - bw) / 2, y: (H - bw * 1.25) / 2, w: bw }; }
        else {
          var f = null; if (first !== false) { try { var cards = o.mode === 'card' && o.pdf ? findCards(src) : []; f = cards.length ? cards[0] : detect(src); } catch (e) { f = null; } }
          q = f ? f.map(function (p) { return { x: p.x * k, y: p.y * k }; }) : [{ x: W * .06, y: H * .06 }, { x: W * .94, y: H * .06 }, { x: W * .94, y: H * .94 }, { x: W * .06, y: H * .94 }];
          st.q = q; st.W = W; st.H = H; cb.guess();
        }
        paint();
      }
      function paint() {
        if (!photo) { q = st.q; cb.place(); }
        cx.drawImage(src, 0, 0, W, H); cx.fillStyle = 'rgba(0,0,0,.5)'; cx.beginPath(); cx.rect(0, 0, W, H);
        if (photo) { cx.rect(box.x + box.w, box.y, -box.w, box.w * 1.25); } else { cx.moveTo(q[0].x, q[0].y); for (var j = 3; j >= 0; j--) cx.lineTo(q[j].x, q[j].y); cx.closePath(); }
        cx.fill('evenodd'); cx.strokeStyle = '#e0be7a'; cx.lineWidth = 2; cx.beginPath();
        if (photo) cx.rect(box.x, box.y, box.w, box.w * 1.25); else { cx.moveTo(q[0].x, q[0].y); for (j = 1; j < 4; j++) cx.lineTo(q[j].x, q[j].y); cx.closePath(); }
        cx.stroke();
        dots.forEach(function (d) { var n = d.dataset.n; if (n === 'r') { d.style.left = (box.x + box.w) + 'px'; d.style.top = (box.y + box.w * 1.25) + 'px'; } else { d.style.left = q[+n].x + 'px'; d.style.top = q[+n].y + 'px'; } });
      }
      function clampBox() { box.w = Math.max(40, Math.min(box.w, W, H / 1.25)); box.x = Math.max(0, Math.min(W - box.w, box.x)); box.y = Math.max(0, Math.min(H - box.w * 1.25, box.y)); }
      if (photo) dots.forEach(function (d) {
        d.onpointerdown = function (e) {
          e.preventDefault(); e.stopPropagation(); d.setPointerCapture(e.pointerId); var n = d.dataset.n, r = cv.getBoundingClientRect();
          d.onpointermove = function (ev) { var x = Math.max(0, Math.min(W, ev.clientX - r.left)), y = Math.max(0, Math.min(H, ev.clientY - r.top));
            if (n === 'r') { box.w = Math.max(x - box.x, (y - box.y) / 1.25); clampBox(); } else q[+n] = { x: x, y: y }; paint(); };
          d.onpointerup = function () { d.onpointermove = null; };
        };
      });
      if (photo) cv.onpointerdown = function (e) {
        var r = cv.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, bx = box.x, by = box.y; cv.setPointerCapture(e.pointerId);
        cv.onpointermove = function (ev) { box.x = bx + ev.clientX - sx; box.y = by + ev.clientY - sy; clampBox(); paint(); };
        cv.onpointerup = function () { cv.onpointermove = null; };
      };
      ov.querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = function () {
          var a = b.dataset.a;
          if (a === 'l' || a === 'r') { rot += a === 'r' ? 1 : -1; src = turnCanvas(src0, rot); setup(); return; }
          if (a === 'auto') { var f = null; try { f = detect(src); } catch (e) { f = null; } if (f) { st.q = f.map(function (p) { return { x: p.x * k, y: p.y * k }; }); cb.guess(); paint(); } else if (o.toast) o.toast('Could not find the edges. Please drag the box.'); return; }
          if (a === 'sq') { cb.toggle(); return; }
          if (a === 'full') { st.q = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }]; paint(); return; }
          ov.remove(); if (a === 'no') return ok(null);
          var out;
          if (photo) { /* up to 1200 × 1500, enough for the photo on a 1200 dpi card; never enlarged beyond the original */ var sw0 = box.w / k, ow = Math.max(400, Math.min(1200, Math.round(sw0))); out = canvasOf(ow, Math.round(ow * 1.25)); var ctx0 = out.getContext('2d'); ctx0.imageSmoothingQuality = 'high'; ctx0.drawImage(src, box.x / k, box.y / k, sw0, sw0 * 1.25, 0, 0, out.width, out.height); }
          else {
            var qq = order(q.map(function (p) { return { x: p.x / k, y: p.y / k }; })), wq = (dist(qq[0], qq[1]) + dist(qq[3], qq[2])) / 2, hq = (dist(qq[0], qq[3]) + dist(qq[1], qq[2])) / 2, OW, OH;
            if (o.mode === 'card') { var land = wq >= hq; OW = land ? 1012 : 638; OH = land ? 638 : 1012; }
            else { var s2 = Math.min(1.6, 1800 / Math.max(wq, hq)); OW = Math.round(wq * s2); OH = Math.round(hq * s2); }
            out = o.mode === 'card' ? warpFit(src, qq, OW, OH) : enhance(warp(src, qq, OW, OH));
          }
          var url = out.toDataURL('image/jpeg', photo ? .95 : .9); ok({ url: url, data: url.split(',')[1], src: src, out: out });
        };
      });
      setup();
    });
  }
  function capture(file, o) {
    o = o || {}; var base = o.base || '/staff/vendor/', pdf = !!file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || ''));
    var get = pdf ? capOpenPdf(file, base).then(function (doc) { return capPickPage(doc, o.title).then(function (n) { if (!n) throw { cancel: true }; return capPage(doc, n, 2600); }); }) : fileToImage(file).then(baseCanvas);
    return get.then(function (src) { return capEdit(src, { mode: o.mode, title: o.title, toast: o.toast, pdf: pdf }); }, function (e) { if (e && e.cancel) return null; throw e; });
  }
  /* every page of a PDF as a picture (for CVs and work papers), up to 12 pages */
  function pdfPages(file, base) {
    return capOpenPdf(file, base || '/staff/vendor/').then(function (doc) { var out = [], ch = Promise.resolve(); for (var i = 1; i <= Math.min(doc.numPages, 12); i++) (function (n) { ch = ch.then(function () { return capPage(doc, n, 1800).then(function (c) { out.push(c.toDataURL('image/jpeg', .82)); }); }); })(i); return ch.then(function () { return out; }); },
      function (e) { if (e && e.cancel) return []; throw e; });
  }
  root.NikadiID = { busy: function () { return working > 0; }, mount: mount, detect: detect, render: render, baseCanvas: baseCanvas, LAYOUTS: LAYOUTS, capture: capture, pdfPages: pdfPages };
})(window);
