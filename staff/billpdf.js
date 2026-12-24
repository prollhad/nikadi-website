/* Makes the bill as a real A4 PDF file in the browser (same look as the printed bill).
   NikadiBillPdf.make(d, { base }) -> Promise<{ blob, name, base64() }>
   base = folder that holds vendor/ and the logo path, e.g. '' in /staff/ or '../staff/' in /bill/. */
(function (root) {
  var loading = {};
  function load(src) {
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (ok, bad) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { delete loading[src]; bad(new Error('pdf_tools_failed')); };
      document.head.appendChild(s);
    });
    return loading[src];
  }
  function fileName(d) { return 'Nikadi-Bill-' + String(d.no || 'bill').replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf'; }

  function make(d, opt) {
    opt = opt || {};
    var base = opt.base || '', W = 718; // 190 mm at 96 dpi (A4 minus margins)
    return Promise.all([load(base + 'vendor/html2canvas.min.js'), load(base + 'vendor/jspdf.umd.min.js')]).then(function () {
      return new Promise(function (ok, bad) {
        var f = document.createElement('iframe');
        f.setAttribute('aria-hidden', 'true');
        f.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + W + 'px;height:1200px;border:0;visibility:hidden';
        document.body.appendChild(f);
        var doc = f.contentDocument;
        doc.open(); doc.write(opt.html ? opt.html({ pdf: true, logo: opt.logo || (base + '../img/brand/logo.png') }) : NikadiBill.billHTML(d, { pdf: true, logo: opt.logo || (base + '../img/brand/logo.png') })); doc.close(); // opt.html: another document in the same style (e.g. the no-show statement)
        function go() {
          var sheet = doc.querySelector('.sheet');
          var imgs = Array.prototype.slice.call(doc.images);
          Promise.all(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; }); })).then(function () {
            return root.html2canvas(sheet, { scale: 2.6, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: W });
          }).then(function (canvas) {
            var J = root.jspdf.jsPDF, pdf = new J({ unit: 'mm', format: 'a4', compress: true });
            pdf.setProperties({ title: (opt.title || 'Tax Invoice') + ' ' + d.no, subject: 'Nikadi Guest House bill', author: 'Nikadi Guest House', creator: 'Nikadi Staff' });
            var mx = 10, my = 9, pw = 210 - mx * 2, ph = 297 - my * 2;
            var pxPerMm = canvas.width / pw, pageH = Math.floor(ph * pxPerMm), y = 0, first = true;
            /* A long bill goes over two (or more) pages. Pages break between lines, never through one, and the last page never holds
               just the signature: when only a little would be left over, the GST summary, totals and payments move to it as well. */
            var sr = sheet.getBoundingClientRect(), k = canvas.width / sr.width;
            var tops = function (sel) { return Array.prototype.map.call(doc.querySelectorAll(sel), function (e) { return Math.round((e.getBoundingClientRect().top - sr.top) * k); }).sort(function (a, b) { return a - b; }); };
            var cand = tops('.lines tr, .incl, .split, .pays, .ptab tr, .member, .decl, .sign, .foot'), major = tops('.split, .pays'), cuts = [];
            /* Every page after the first starts with the same heading again (logo, invoice details, billed to, supplier), and the table's
               heading row when the list of charges carries on, then the bill continues. */
            var pe = doc.querySelector('.parties'), headH = pe ? Math.round((pe.getBoundingClientRect().bottom - sr.top) * k) + Math.round(10 * k) : 0;
            var lt = doc.querySelector('.lines'), th = lt && lt.querySelector('tr'), lr = lt && lt.getBoundingClientRect(), tr0 = th && th.getBoundingClientRect();
            var thY = tr0 ? Math.round((tr0.top - sr.top) * k) : 0, thH = tr0 ? Math.round(tr0.height * k) : 0, ltEnd = lr ? Math.round((lr.bottom - sr.top) * k) : 0;
            var rowTops = tops('.lines tr'), lastRow = rowTops.length ? rowTops[rowTops.length - 1] : 0;
            if (headH > pageH * 0.45) headH = 0;
            var extra = function (at) { return at ? headH + (thH && at > thY && at <= lastRow ? thH : 0) : 0; };
            for (var yy = 0; canvas.height - yy > pageH - extra(yy);) {
              var lim = yy + pageH - extra(yy), c = 0;
              cand.forEach(function (v) { if (v > yy + pageH * 0.35 && v <= lim) c = v; });
              if (!c) c = lim;
              if (canvas.height - c < pageH * 0.3) { var m = major.filter(function (v) { return v > yy + pageH * 0.35 && v < c; })[0]; if (m) c = m; }
              cuts.push(c); yy = c;
            }
            cuts.push(canvas.height);
            if (opt.onePage && canvas.height > pageH) cuts = [canvas.height]; // a one-page document is made a touch smaller instead of running over
            var pages = cuts.length, pn = 0;
            while (y < canvas.height) {
              var ex = extra(y), h0 = opt.onePage ? canvas.height : Math.min(pageH - ex, cuts.shift() - y), h = h0 + ex, part = document.createElement('canvas');
              part.width = canvas.width; part.height = h;
              var cx = part.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, part.width, h);
              if (ex) { cx.drawImage(canvas, 0, 0, canvas.width, headH, 0, 0, canvas.width, headH); if (ex > headH) cx.drawImage(canvas, 0, thY, canvas.width, thH, 0, headH, canvas.width, thH); }
              cx.drawImage(canvas, 0, y, canvas.width, h0, 0, ex, canvas.width, h0);
              if (!first) pdf.addPage();
              var fit = opt.onePage ? Math.min(1, ph / (h / pxPerMm)) : 1;
              pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', mx + pw * (1 - fit) / 2, my, pw * fit, h / pxPerMm * fit, undefined, 'FAST');
              pn++;
              if (pages > 1) { pdf.setFontSize(7.5); pdf.setTextColor(120); pdf.text('Invoice ' + d.no + '  ·  Page ' + pn + ' of ' + pages + (pn < pages ? '  ·  continued on the next page' : ''), mx + pw / 2, my + ph + 5, { align: 'center' }); }
              first = false; y += h0;
            }
            var blob = pdf.output('blob');
            document.body.removeChild(f);
            ok({ blob: blob, name: opt.name || fileName(d), base64: function () { return pdf.output('datauristring').split(',')[1]; } });
          }).catch(function (e) { if (f.parentNode) document.body.removeChild(f); bad(e); });
        }
        if (doc.readyState === 'complete') setTimeout(go, 50); else f.onload = function () { setTimeout(go, 50); };
      });
    });
  }
  function download(res) {
    var a = document.createElement('a'), u = URL.createObjectURL(res.blob);
    a.href = u; a.download = res.name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000);
  }
  /* Opens the phone's share sheet with the PDF (pick WhatsApp). Returns false if this device can't share files. */
  function share(res, text) {
    try {
      var file = new File([res.blob], res.name, { type: 'application/pdf' });
      if (!navigator.canShare || !navigator.canShare({ files: [file] })) return Promise.resolve(false);
      return navigator.share({ files: [file], text: text }).then(function () { return true; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  root.NikadiBillPdf = { make: make, download: download, share: share, fileName: fileName };
})(window);
