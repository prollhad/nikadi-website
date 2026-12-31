/* Nikadi Guest House — guest bill (GST tax invoice).
   NikadiBill.billHTML(d, opt) returns a complete, self-contained HTML page (screen, print / PDF).
   NikadiBill.billEmail(d) returns a simple table-based email body. billWhatsApp(d) returns message text.
   Prices are INCLUSIVE of GST. The room is billed at its full tariff and any discount is its own line.
   Tax is worked out backwards from the amount after discount, line by line, and summarised by HSN/SAC.
   Works in the browser and in Google Apps Script (no DOM needed). */
(function (root) {
  var HOTEL = { review: 'https://g.page/r/CfDIGanjxtFCEAE/review',
    name: 'Nikadi Guest House',
    company: 'Nikadi Projects Private Limited',
    gstin: '19AAHCN7789F1ZR',
    pan: 'AAHCN7789F',
    state: 'West Bengal', stateCode: '19',
    address: ['Bhaktisiddhanta Saraswati Marg', 'Opp. ISKCON Gate No. 4 (Namahatta Bhavan)', 'Sri Dham Mayapur, Nadia, West Bengal 741313'],
    phone: '+91 75011 01137',
    email: 'nikadiguesthouse@gmail.com',
    web: 'www.nikadiguesthouse.com',
    logo: 'https://www.nikadiguesthouse.com/img/brand/logo.png',
    sign: 'https://www.nikadiguesthouse.com/img/brand/signature.png',
    paid: 'https://www.nikadiguesthouse.com/img/brand/paid.png',
    /* Where guests pay (temporary partner account until Nikadi's own company account opens). Keep in step with company.md + logic.js DESK_UPI/DESK_BANK. */
    pay: { who: 'Gourdham Enterprise', note: 'Payment partner of Nikadi Guest House',
      upi: 'Vyapar.173921652511@hdfcbank', bank: 'HDFC Bank', acc: '50200005796177', ifsc: 'HDFC0009856', branch: 'Bamanpukur, Sri Dham Mayapur 741313' }
  };
  /* Government codes. Rooms: SAC 996311 "Room or unit accommodation services" (5% GST up to ₹7,500 a night). */
  var ROOM_HSN = '996311', ROOM_GST = 5;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function grp(x) { var last = x.slice(-3), rest = x.slice(0, -3); return (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last; }
  function num(n) { var neg = n < 0; n = Math.abs(n); var p = n.toFixed(2).split('.'); return (neg ? '−' : '') + grp(p[0]) + '.' + p[1]; }
  function inr(n) { var neg = n < 0; return (neg ? '−' : '') + '₹' + grp(String(Math.round(Math.abs(n)))); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return (p[2].length < 2 ? '0' : '') + +p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0]; }
  function dayTime(s) {
    if (!s) return ''; var t = String(s).slice(11, 16);
    if (!t) return day(s);
    var h = +t.slice(0, 2), m = t.slice(3, 5);
    return day(s) + ', ' + ((h % 12) || 12) + ':' + m + (h < 12 ? ' AM' : ' PM');
  }
  function words(n) {
    n = Math.round(n);
    var a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    var b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    function two(x) { return x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''); }
    function three(x) { return (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + two(x % 100); }
    if (!n) return 'Zero';
    var out = [], cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, rest = n % 1000;
    if (cr) out.push(three(cr) + ' Crore');
    if (lk) out.push(two(lk) + ' Lakh');
    if (th) out.push(two(th) + ' Thousand');
    if (rest) out.push(three(rest));
    return out.join(' ');
  }

  var TITLES = ['Mr.', 'Ms.', 'Mrs.', 'Dr.'];
  function cap(w) { w = String(w || ''); return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }
  function fullName(g) { return (g.title && TITLES.indexOf(g.title) >= 0 ? g.title + ' ' : '') + String(g.name || '').trim(); }
  /* "Mrs. Paul" when we know the title, otherwise the guest's full name. */
  function greetName(g) {
    var parts = String(g.name || '').trim().split(/\s+/), last = parts[parts.length - 1] || '';
    if (g.title && TITLES.indexOf(g.title) >= 0 && last && parts.length > 1) return g.title + ' ' + (last === last.toUpperCase() || last === last.toLowerCase() ? cap(last) : last);
    return parts.map(function (w) { return w === w.toLowerCase() ? cap(w) : w; }).join(' ') || 'Guest';
  }

  /* d = { no, date, id, url,
       guest:{name, phone, email, address, gstin, company},
       room:{no, type}, checkin, checkout, inAt, outAt, nights, guests, booking,
       tariff,                                    // full room price per night (incl. GST)
       discounts:[{label, note, amount}],         // positive amounts, taken off the room
       items:[{label, hsn, gst, qty, rate}],      // chargeable extras (incl. GST)
       payments:[{date, label, method, ref, amount}], refunds:[{date, method, ref, amount}],
       member:{level, earned, balance, saved}, staff } */
  function compute(d) {
    var many = d.rooms && d.rooms.length > 1; // one bill for several rooms: every room has its own nights and price
    var roomGross = many ? r2(d.rooms.reduce(function (s, x) { return s + x.tariff * x.nights; }, 0)) : r2(d.tariff * d.nights);
    var disc = r2((d.discounts || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0));
    var lines = [{ hsn: ROOM_HSN, gst: ROOM_GST, net: r2(roomGross - disc) }];
    (d.items || []).forEach(function (x) { lines.push({ hsn: x.hsn || '', gst: x.gst == null ? ROOM_GST : Number(x.gst), net: r2(x.qty * x.rate) }); });
    var by = {}, order = [];
    lines.forEach(function (l) {
      var k = l.hsn + '|' + l.gst;
      if (!by[k]) { by[k] = { hsn: l.hsn, gst: l.gst, total: 0 }; order.push(k); }
      by[k].total = r2(by[k].total + l.net);
    });
    var tax = order.map(function (k) {
      var g = by[k], taxable = r2(g.total / (1 + g.gst / 100)), t = r2(g.total - taxable), c = r2(t / 2);
      if (String(d.date || '').slice(0, 10) >= '2026-12-30') { c = r2(g.total / (1 + g.gst / 100) * g.gst / 200); t = r2(2 * c); taxable = r2(g.total - t); } // CGST and SGST exactly equal, to the paisa; earlier invoices stay as they were
      return { hsn: g.hsn, gst: g.gst, taxable: taxable, cgst: c, sgst: r2(t - c), tax: t, total: g.total };
    });
    var roundOff = r2(d.roundOff || 0); // rupee rounding of the laundry GST
    var total = r2(lines.reduce(function (s, l) { return s + l.net; }, 0) + roundOff);
    var extras = r2(total - roundOff - roomGross + disc);
    var sum = function (k) { return r2(tax.reduce(function (s, x) { return s + x[k]; }, 0)); };
    var paid = r2((d.payments || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0));
    var refunded = r2((d.refunds || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0));
    /* purchased for the guest (shop price, no GST): outside the invoice value, but in the total to pay */
    var buy = r2((d.bought || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0)), buyPaid = r2((d.bought || []).reduce(function (s, x) { return s + buyPaysOf(x).reduce(function (n, y) { return n + Number(y.amount || 0); }, 0); }, 0));
    return { buy: buy, buyPaid: buyPaid, grand: r2(total + buy), roundOff: roundOff, roomGross: roomGross, disc: disc, extras: extras, total: total, tax: tax, taxable: sum('taxable'), cgst: sum('cgst'), sgst: sum('sgst'), gstTotal: sum('tax'),
      paid: paid, refunded: refunded, due: r2(total + buy - paid - buyPaid + refunded) };
  }
  function buyPaysOf(x) { return x.pays ? x.pays : x.method ? [{ date: x.date, method: x.method, ref: '', amount: x.amount }] : []; }
  /* "Prasadam for 30 Dec: 4 × Vrinda’s Pizzeria, Vrinda’s Lunch Thali; Delivery ₹30" → name and details */
  function buyName(what) { var m = /^Prasadam(?: coupons)? for ([^:]+): ([\s\S]*)$/.exec(String(what || '')); return m ? { t: 'Prasadam', day: m[1], d: m[2].replace(/Vrinda’s Pizzeria, Vrinda’s/g, 'Vrinda’s').replace(/; Delivery (₹\d+)/g, ', with delivery $1') } : { t: String(what || ''), day: '', d: '' }; }

  /* the state a GST number belongs to: its first two digits */
  var STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh' };
  function gstState(g) { var c = String(g || '').slice(0, 2); return STATES[c] ? STATES[c] + ' (Code ' + c + ')' : ''; }
  function kv(k, v) { return v === '' || v == null ? '' : '<tr><th>' + k + '</th><td class="colon">:</td><td>' + v + '</td></tr>'; }

  /* things we bought for the guest: shop price only, outside the invoice */
  function boughtBox(d) {
    var L = d.bought || []; if (!L.length) return '';
    return '<section class="bought"><div class="lbl">Purchased on your behalf, at your request</div><div class="tbl-wrap"><table class="ptab"><thead><tr><th>Date</th><th>Item purchased</th><th class="r">Amount (₹)</th></tr></thead><tbody>' +
      L.map(function (x) { var n = buyName(x.what); return '<tr><td>' + day(x.date) + '</td><td><b>' + esc(n.t) + '</b>' + (n.d ? '<br>' + esc(n.d) : '') + '</td><td class="r">' + num(x.amount) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="2" class="r"><b>Total of purchases (no GST)</b></td><td class="r"><b>' + num(L.reduce(function (a, x) { return a + Number(x.amount || 0); }, 0)) + '</b></td></tr></tfoot></table></div>' +
      '<div class="small">A courtesy service for our guests: the actual shop price, with no service charge and no GST. Not part of the invoice value for GST; added to the total to pay below.</div></section>';
  }
  /* guest laundry: the slip (count, no prices) and the laundry bill (guest price + GST; already in the room bill) */
  function laundryHTML(d, opt) {
    opt = opt || {}; var B = d.bill, n = d.lines.reduce(function (a, l) { return a + l.qty; }, 0), rates = B && d.lines.every(function (l) { return l.rate != null; });
    var logo = esc(opt.logo || HOTEL.logo), qu = d.bill ? d.url : d.track || d.url, qr = qu && root.NikadiQR ? root.NikadiQR.svg(qu, { cls: 'qr-svg' }) : '', T = B ? 'LAUNDRY BILL' : 'LAUNDRY SLIP';
    var X = '.sheet{max-width:640px;' + (opt.pdf ? '' : 'margin-left:auto;margin-right:auto;') + 'padding:28px 30px 24px}.wm{top:230px}.lh{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:2px solid #1d2326;padding-bottom:16px}.lh .logo{width:128px}.lh h1{margin:0;font-size:21px;letter-spacing:.04em;font-weight:800;text-align:right}.lh .sub{text-align:right;color:#3d474b;font-size:12.5px;margin-top:3px}' +
      '.code{display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;margin:18px 0;padding:14px 18px;background:#eef6f8;border-left:5px solid #156b82}.code .g{font-size:40px;font-weight:800;color:#156b82;line-height:1}.code .g.lg{font-size:' + (String(d.tag).length > 9 ? 18 : 23) + 'px!important}.code .g small{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:6px;white-space:nowrap}.code .i{font-size:13.5px;line-height:1.6;min-width:0}.code .i b{font-size:15px}.code .qr-svg{width:84px;height:84px}' +
      '.lt{border:1px solid #1d2326}.lt th{background:#1d2326;color:#fff;font-size:11px;letter-spacing:.04em;text-transform:uppercase;padding:9px 12px;text-align:left}.lt th.c{text-align:center}.lt th.r{text-align:right}.lt td{padding:10px 12px;border-bottom:1px solid #dde3e5;font-size:14px}.lt tfoot td{background:#f2f5f6;border-bottom:0}.lt tfoot tr:first-child td{border-top:1px solid #1d2326}.lt tfoot .t td{font-weight:800;font-size:16px;border-top:1px solid #1d2326}' +
      '.pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:11.5px;font-weight:700;background:#e8f1f4;color:#156b82;white-space:nowrap}.pill.dry{background:#fbf1de;color:#9a6a1a}.steps{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 4px;gap:10px}.steps div{border-top:3px solid #cfd6d9;padding-top:7px;font-size:11.5px;color:#66737a}.steps .on{border-color:#1e6b46;color:#1e6b46;font-weight:700}.steps small{display:block;font-weight:400}.n{margin-top:14px;font-size:12px;color:#52606a;line-height:1.55}.foot{margin-top:18px}.lt th,.lt tfoot td,.code,.pill{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      (opt.pdf ? 'body{font-size:12px}' : '@media(max-width:560px){.sheet{padding:20px 14px}.code{gap:12px;padding:12px}.code .g{font-size:32px}.code .qr-svg{width:66px;height:66px}.lt td,.lt th{padding-left:8px;padding-right:8px}}');
    var bar = opt.toolbar ? '<div class="toolbar"><span>' + (B ? 'Laundry bill ' : 'Laundry slip ') + esc(d.tag) + '</span><span class="tb-btns"><button type="button" onclick="if(window.nikadiPdf){window.nikadiPdf(this)}else{window.print()}">Download PDF</button></span></div>' : '';
    var span = rates ? 4 : 3, row = function (l, v, c) { return '<tr' + (c ? ' class="' + c + '"' : '') + '><td colspan="' + span + '" class="r">' + l + '</td><td class="r">' + v + '</td></tr>'; };
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' + (B ? 'Laundry bill ' : 'Laundry slip ') + esc(d.tag) + ' · ' + HOTEL.name + '</title><style>' + CSS + (opt.pdf ? PRINT : '') + X + '</style></head><body' + (opt.pdf ? ' class="pdf"' : '') + '>' + bar +
      '<div class="sheet"><img class="wm" src="' + logo + '" alt="" aria-hidden="true"><div class="lh"><img class="logo" src="' + logo + '" alt="' + HOTEL.name + '"><div><h1>' + T + '</h1><div class="sub">' + (B ? (B.no ? 'With tax invoice ' + esc(B.no) : 'Goes with your room bill') : 'Clothes collected · ' + dayTime(d.at)) + '</div></div></div>' +
      '<div class="code"><div class="g' + (String(d.tag).length > 4 ? ' lg' : '') + '"><small>Laundry code</small>' + esc(d.tag) + '</div><div class="i"><b>' + esc(fullName(d.guest || {})) + '</b><br>' + (d.room ? 'Room ' + esc(d.room) + ' · ' : '') + n + (n === 1 ? ' piece' : ' pieces') + (B ? '<br>' + (d.all && d.backAt ? 'Returned ' + dayTime(d.backAt) : 'Collected ' + dayTime(d.at)) : '') + '</div>' + (qr || '<span></span>') + '</div>' +
      '<div class="tbl-wrap"><table class="lt"><thead><tr><th>Clothes</th><th>Service</th><th class="c">Pieces</th>' + (B ? (rates ? '<th class="r">Rate (₹)</th>' : '') + '<th class="r">' + (rates ? 'Amount (₹)' : '') + '</th>' : '<th class="r">Returned</th>') + '</tr></thead><tbody>' +
      d.lines.map(function (l) { return '<tr><td><b>' + esc(l.item) + '</b></td><td><span class="pill' + (l.dry ? ' dry' : '') + '">' + (l.dry ? 'Dry wash' : 'Wash') + '</span></td><td class="c">' + l.qty + '</td>' + (B ? (rates ? '<td class="r">' + num(l.rate) + '</td><td class="r">' + num(l.rate * l.qty) + '</td>' : '<td></td>') : '<td class="r">' + (l.back ? l.back : '—') + '</td>') + '</tr>'; }).join('') + '</tbody><tfoot>' +
      (B ? row(n + ' pieces · before GST', num(B.net)) + (B.gst ? row('CGST ' + B.gst / 2 + '% + SGST ' + B.gst / 2 + '%', num(B.tax)) : '') + (B.round ? row('Round off', num(B.round)) : '') + row('Total', '₹' + num(B.total), 't') : '<tr class="t"><td colspan="2">Total</td><td class="c">' + n + '</td><td class="r">' + (d.lines.reduce(function (a, l) { return a + l.back; }, 0) || '—') + '</td></tr>') + '</tfoot></table></div>' +
      (B ? '<div class="n"><b>Already included in your room bill</b> as “Laundry · code ' + esc(d.tag) + '”. Please do not pay it twice.</div>'
        : '<div class="steps"><div class="on">✓ Collected<small>' + dayTime(d.at) + '</small></div><div' + (d.taken ? ' class="on"' : '') + '>' + (d.taken ? '✓ ' : '') + 'At the laundry<small>&nbsp;</small></div><div' + (d.all ? ' class="on"' : '') + '>' + (d.all ? '✓ ' : '') + 'Back with us<small>' + (d.all && d.backAt ? dayTime(d.backAt) : '&nbsp;') + '</small></div></div><div class="n">Please check the count. If anything is different, tell reception today. Scan the code any time to see where your clothes are. The charge is added to your room bill.</div>') +
      '<footer class="foot"><div>' + HOTEL.name + ' · ' + HOTEL.address.join(', ') + '</div><div>' + HOTEL.phone + ' · ' + HOTEL.web + '</div><div class="thanks">Thank you. Hare Krishna.</div></footer></div></body></html>';
  }

  function billHTML(d, opt) {
    opt = opt || {};
    var c = compute(d), g = d.guest || {}, m = d.member, sl = 0;
    var qr = d.url && root.NikadiQR ? root.NikadiQR.svg(d.url, { cls: 'qr-svg' }) : '';
    var settled = Math.abs(c.due) < 0.5;

    var many = d.rooms && d.rooms.length > 1;
    var roomRow = function (x, gross) {
      return '<tr><td class="c">' + (++sl) + '</td><td class="mono">' + ROOM_HSN + '</td><td><b>Room accommodation' + (many ? ' · Room ' + esc(x.no) : '') + '</b><small>' + (many ? '' : 'Room ' + esc(x.no) + ' · ') + esc(x.type) +
        ' · ' + day(x.checkin) + ' to ' + day(x.checkout) + ' · ' + x.guests + (x.guests > 1 ? ' guests' : ' guest') + (x.shiftFrom ? '<br>Shifted from Room ' + esc(x.shiftFrom) + ' on ' + day(x.checkin) : '') + '</small></td>' +
        '<td class="c">' + x.nights + ' Night' + (x.nights > 1 ? 's' : '') + '</td><td class="r">' + num(x.tariff) + '</td><td class="c">' + ROOM_GST + '%</td><td class="r">' + num(gross) + '</td></tr>';
    };
    var rows = many ? d.rooms.map(function (x) { return roomRow(x, r2(x.tariff * x.nights)); }).join('')
      : roomRow({ no: d.room.no, type: d.room.type, checkin: d.checkin, checkout: d.checkout, guests: d.guests, nights: d.nights, tariff: d.tariff }, c.roomGross);
    (d.discounts || []).forEach(function (x) {
      rows += '<tr class="disc"><td></td><td class="mono">' + ROOM_HSN + '</td><td><b>Less: ' + esc(x.label) + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</td><td></td><td></td><td class="c">' + ROOM_GST + '%</td><td class="r">' + num(-x.amount) + '</td></tr>';
    });
    (d.items || []).forEach(function (x) {
      rows += '<tr' + (x.fine ? ' class="fine"' : '') + '><td class="c">' + (++sl) + '</td><td class="mono">' + esc(x.hsn || '—') + '</td><td><b>' + esc(x.label) + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + (x.where ? '<small>' + esc(x.where) + '</small>' : '') + '</td>' +
        '<td class="c">' + x.qty + ' ' + esc(x.unit || 'Nos') + '</td><td class="r">' + num(x.rate) + '</td><td class="c">' + (x.gst == null ? ROOM_GST : x.gst) + '%</td><td class="r">' + num(x.qty * x.rate) + '</td></tr>';
    });

    var taxRows = c.tax.map(function (t) {
      return '<tr><td class="mono">' + esc(t.hsn || '—') + '</td><td class="r">' + num(t.taxable) + '</td><td class="c">' + t.gst / 2 + '%</td><td class="r">' + num(t.cgst) + '</td><td class="c">' + t.gst / 2 + '%</td><td class="r">' + num(t.sgst) + '</td><td class="r">' + num(t.tax) + '</td><td class="r">' + num(t.total) + '</td></tr>';
    }).join('');

    var pays = (d.payments || []).map(function (p) {
      return '<tr><td>' + day(p.date) + '</td><td>' + esc(p.label) + '</td><td>' + esc(p.method) + '</td><td class="mono">' + esc(p.ref || '—') + '</td><td class="r">' + num(p.amount) + '</td></tr>';
    }).join('') + (d.bought || []).map(function (x) { return buyPaysOf(x).map(function (p) {
      return '<tr><td>' + day(p.date) + '</td><td>For ' + (buyName(x.what).d ? 'prasadam' : esc(x.what)) + '</td><td>' + esc(p.method) + '</td><td class="mono">' + esc(p.ref || '—') + '</td><td class="r">' + num(p.amount) + '</td></tr>'; }).join('');
    }).join('') + (d.refunds || []).map(function (p) {
      return '<tr><td>' + day(p.date) + '</td><td>Refund to guest</td><td>' + esc(p.method) + '</td><td class="mono">' + esc(p.ref || '—') + '</td><td class="r">' + num(-p.amount) + '</td></tr>';
    }).join('');

    var bar = opt.toolbar ? '<div class="toolbar"><span>Bill ' + esc(d.no) + '</span><span class="tb-btns">' +
      '<button type="button" onclick="if(window.nikadiPdf){window.nikadiPdf(this)}else{window.print()}">Download PDF</button>' +
      '<button type="button" class="tb-print" onclick="window.print()">Print</button>' +
      '<button type="button" class="tb-share" onclick="if(navigator.share){navigator.share({title:document.title,url:location.href}).catch(function(){})}else{navigator.clipboard&&navigator.clipboard.writeText(location.href);this.textContent=\'Link copied\'}">Share</button></span></div>' : '';

    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex,nofollow"><title>Tax Invoice ' + esc(d.no) + ' · ' + HOTEL.name + '</title>' +
      '<style>' + CSS + (opt.pdf ? PRINT : '') + '</style></head><body' + (opt.pdf ? ' class="pdf"' : '') + '>' + bar + '<div class="sheet">' +
      '<img class="wm" src="' + esc(opt.logo || HOTEL.logo) + '" alt="" aria-hidden="true">' + // faded logo behind the bill

      '<header class="top">' +
        '<div class="brand"><img class="logo" src="' + esc(opt.logo || HOTEL.logo) + '" alt="' + HOTEL.name + '" width="150"></div>' +
        (qr ? '<div class="qr">' + qr + '<span>Scan to view this bill online</span></div>' : '<div></div>') +
        '<div class="doc"><h1>TAX INVOICE</h1><div class="orig">Original for Recipient</div><table class="kv">' +
          kv('Invoice No.', '<b class="mono">' + esc(d.no) + '</b>') + kv('Invoice Date', day(d.date)) + kv(many ? 'Room Nos.' : 'Room No.', esc(d.room.no)) + (many && !d.shift ? kv('Rooms', d.rooms.length) : '') +
          kv('Arrival', dayTime(d.inAt && String(d.inAt).slice(0, 10) === d.checkin ? d.inAt : d.checkin)) + kv('Departure', dayTime(d.outAt || d.checkout)) + kv('Guests (Pax)', d.guests) +
          kv('Booking Ref.', d.booking ? '<span class="mono">' + esc(d.booking) + '</span>' : '') +
        '</table></div>' +
      '</header>' +

      '<section class="parties">' +
        '<div class="party"><div class="lbl">Billed to</div><div class="who">' + esc(g.company || fullName(g)) + '</div>' +
          (g.company ? '<div>Guest: ' + esc(fullName(g)) + '</div>' : '') + (g.address ? '<div>' + esc(g.address) + '</div>' : '') +
          (g.phone ? '<div>Mobile: ' + esc(g.phone) + '</div>' : '') + (g.email ? '<div>Email: ' + esc(g.email) + '</div>' : '') +
          '<table class="kv sm">' + kv('Customer GSTIN', g.gstin ? '<span class="mono">' + esc(g.gstin) + '</span>' : 'Unregistered') + (g.gstin ? kv('Customer State', gstState(g.gstin)) : '') +
          kv('Place of Supply', HOTEL.stateCode + ' (' + HOTEL.state + ')') + '</table></div>' +
        '<div class="party"><div class="lbl">Supplier</div><div class="who">' + HOTEL.company + '</div><div>' + HOTEL.name + '</div>' +
          HOTEL.address.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
          '<table class="kv sm">' + kv('GSTIN', '<span class="mono">' + HOTEL.gstin + '</span>') + kv('PAN', '<span class="mono">' + HOTEL.pan + '</span>') +
          kv('State', HOTEL.state + ' (Code ' + HOTEL.stateCode + ')') + '</table></div>' +
      '</section>' +

      '<div class="tbl-wrap"><table class="lines"><thead><tr><th class="c">Sl.</th><th>HSN / SAC</th><th>Description</th><th class="c">Qty / UOM</th><th class="r">Rate (₹)</th><th class="c">GST</th><th class="r">Amount (₹)</th></tr></thead>' +
      '<tbody>' + rows + '</tbody><tfoot><tr><td colspan="6" class="r">Total (inclusive of GST)</td><td class="r">' + num(r2(c.total - c.roundOff)) + '</td></tr></tfoot></table></div>' +
      '<p class="incl">All rates are inclusive of GST. Tax is not charged in addition to the amounts above.</p>' +

      boughtBox(d) +

      '<section class="split">' +
        '<div class="taxbox"><div class="lbl">GST summary (included in the total)</div><div class="tbl-wrap"><table class="tax"><thead><tr><th>HSN / SAC</th><th class="r">Taxable value</th><th class="c">CGST</th><th class="r">CGST amt</th><th class="c">SGST</th><th class="r">SGST amt</th><th class="r">Total tax</th><th class="r">Amount</th></tr></thead>' +
          '<tbody>' + taxRows + '</tbody><tfoot><tr><td>Total</td><td class="r">' + num(c.taxable) + '</td><td></td><td class="r">' + num(c.cgst) + '</td><td></td><td class="r">' + num(c.sgst) + '</td><td class="r">' + num(c.gstTotal) + '</td><td class="r">' + num(r2(c.total - c.roundOff)) + '</td></tr></tfoot></table></div>' +
          '<div class="small">IGST ₹0.00 · Cess ₹0.00 · Tax payable on reverse charge: No</div>' +
          /* the PAID stamp: only on a settled bill that has money on it, never on a free stay */
          (settled && c.total > 0.5 ? '<img class="paidimg" alt="Paid" src="' + esc(opt.paid || HOTEL.paid) + '">' : '') + '</div>' +
        '<div class="totals">' +
          '<div class="srow"><span>Room charges</span><span>' + num(c.roomGross) + '</span></div>' +
          (c.disc ? '<div class="srow"><span>Less: discount</span><span>' + num(-c.disc) + '</span></div>' : '') +
          (c.extras ? '<div class="srow"><span>Other charges</span><span>' + num(c.extras) + '</span></div>' : '') +
          (c.roundOff ? '<div class="srow"><span>Round off</span><span>' + num(c.roundOff) + '</span></div>' : '') +
          '<div class="srow tot"><span>Invoice total</span><span>₹' + num(c.total) + '</span></div>' +
          (c.buy ? '<div class="srow"><span>Purchased for you (no GST)</span><span>' + num(c.buy) + '</span></div><div class="srow tot"><span>Total to pay</span><span>₹' + num(c.grand) + '</span></div>' : '') +
          '<div class="srow"><span>Amount received</span><span>' + num(-r2(c.paid + c.buyPaid)) + '</span></div>' +
          (c.refunded ? '<div class="srow"><span>Refunded</span><span>' + num(c.refunded) + '</span></div>' : '') +
          '<div class="srow bal' + (settled ? ' ok' : '') + '"><span>' + (settled ? 'Balance' : c.due > 0 ? 'Balance payable' : 'Refundable to guest') + '</span><span>₹' + num(Math.abs(c.due)) + '</span></div>' +
          '<div class="words"><b>' + (c.buy ? 'Invoice total' : 'Amount') + ' in words:</b> Indian Rupees ' + words(c.total) + ' Only</div>' +
        '</div>' +
      '</section>' +

      (pays ? '<section class="pays"><div class="lbl">Payments received</div><div class="tbl-wrap"><table class="ptab"><thead><tr><th>Date</th><th>Particulars</th><th>Mode</th><th>Transaction / Ref. No.</th><th class="r">Amount (₹)</th></tr></thead><tbody>' + pays + '</tbody></table></div></section>' : '') +

      (m ? '<section class="member"><b>Nikadi Membership · ' + esc(m.level) + '</b>' +
        (m.saved ? '<span>Saved on this stay: <b>' + inr(m.saved) + '</b></span>' : '') +
        (m.earned != null ? '<span>Points earned: <b>' + m.earned + '</b></span>' : '') +
        (m.balance != null ? '<span>Points balance: <b>' + grp(String(m.balance)) + '</b></span>' : '') + '</section>' : '') +

      '<section class="decl"><div class="lbl">Declaration</div><p>We declare that this invoice shows the actual price of the services described and that all particulars are true and correct. ' +
        'I agree that my liability for this bill is not waived and agree to be held personally liable if the indicated person, company or association fails to pay any part of it. ' +
        'Any query about this bill must be raised within five days of departure.</p></section>' +

      '<section class="sign"><div class="gsig"><div class="line"></div>Guest signature<small>&nbsp;</small></div><div class="r"><img class="sig" src="' + esc(opt.sign || (opt.logo ? String(opt.logo).replace(/logo\.png$/, 'signature.png') : HOTEL.sign)) + '" alt="Signed for ' + HOTEL.company + ', Director"><div class="line"></div>Authorised signatory' +
        (d.staff ? '<small>Checked out by ' + esc(d.staff) + '</small>' : '') + '</div></section>' +

      '<footer class="foot"><div>' + HOTEL.company + ' · ' + HOTEL.name + ', ' + HOTEL.address.join(', ') + '</div>' +
        '<div>' + HOTEL.phone + ' · ' + HOTEL.email + ' · ' + HOTEL.web + '</div>' +
        '<div class="gen">This is a computer-generated invoice. ' + (d.id ? 'Verify it by scanning the QR code or at ' + HOTEL.web + '/bill.' : '') + '</div>' +
        '<div class="thanks">Thank you for staying with us. Hare Krishna.</div></footer>' +
      '</div></body></html>';
  }

  var PRINT = ['.lines tr,.split,.pays,.member,.decl,.sign,.foot{break-inside:avoid;page-break-inside:avoid}.split,.pays,.member,.decl{break-after:avoid;page-break-after:avoid}.paidimg{width:66px;height:66px;margin-top:4px}.wm{top:150px;width:72%}body{background:#fff;font-size:9.5px;line-height:1.3}.incl{margin-top:3px}.parties .kv.sm{margin-top:3px}.small{margin-top:3px}.decl p{font-size:9px}.foot{font-size:9px;line-height:1.45}.foot .thanks{font-size:10.5px;margin-top:3px}.words{margin-top:5px}.stamp{margin-top:5px}.top{gap:14px;padding-bottom:10px}.logo{width:120px}.qr-svg{width:96px;height:96px}.doc h1{font-size:18px}.parties{padding:10px 0;gap:18px}.who{font-size:11.5px}.lines{margin-top:10px}.lines td{padding:5px 6px}.lines th{padding:6px}.split{margin-top:10px}.tax td,.tax th,.ptab td,.ptab th{padding:3px 5px}.pays,.member,.decl{margin-top:10px}.sign{margin-top:8px}.sign .line{margin-top:2px}.sign .sig{width:185px}.foot>div:first-child{display:none}.stamp{display:none}.srow.tot{margin:3px 0}.srow.bal{margin-top:3px;padding:4px 6px}.lines tfoot td{padding:5px 6px}.kv th,.kv td,.kv td.colon{padding-top:0;padding-bottom:0}.party{line-height:1.35}.tax td,.tax th{padding:2px 5px}.ptab td,.ptab th{padding:2px 5px}.srow{padding:1px 0}.lines td{padding:4px 6px}.qr span{font-size:8px}.decl p{line-height:1.35}.split{gap:14px}.foot{margin-top:12px;padding-top:8px}.member{padding:6px 10px}.totals{padding:6px 10px}.srow{padding:2px 0}.srow.tot{font-size:13px;padding:5px 0}section,.totals,.taxbox,table{break-inside:avoid}.toolbar{display:none}.sheet{box-shadow:none;margin:0;max-width:none;padding:0;border-top-width:4px}',
    '.top{grid-template-columns:1fr auto 1.25fr}.parties{grid-template-columns:1fr 1fr}.split{grid-template-columns:1fr 250px}',
    '.lines th,.srow.bal,.lines tfoot td,.tax th,.ptab th,.member{-webkit-print-color-adjust:exact;print-color-adjust:exact}'].join('');

  var CSS = [
    '*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}',
    'body{margin:0;background:#e9ecee;color:#1d2326;font:12.5px/1.45 "Helvetica Neue",Helvetica,Arial,sans-serif}',
    '.sheet{max-width:860px;margin:24px auto;background:#fff;padding:34px 38px 26px;border-top:5px solid #156b82;box-shadow:0 1px 18px rgba(20,40,50,.10);position:relative}',
    '.wm{position:absolute;left:0;right:0;top:290px;margin:0 auto;width:66%;max-width:560px;height:auto;opacity:.07;pointer-events:none;z-index:5;user-select:none}',
    '.mono{font-family:"SFMono-Regular",Menlo,Consolas,monospace;font-size:.95em}',
    '.lbl{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#156b82;font-weight:700;margin-bottom:6px}',
    'table{border-collapse:collapse;width:100%}.c{text-align:center}.r{text-align:right}',
    '.tbl-wrap{overflow-x:auto}.top>*,.parties>*,.split>*{min-width:0}',
    '.top{display:grid;grid-template-columns:1fr auto 1.25fr;gap:22px;align-items:start;padding-bottom:18px;border-bottom:2px solid #1d2326}',
    '.logo{width:150px;height:auto;display:block}',
    '.qr{display:flex;flex-direction:column;align-items:center;gap:4px}.qr-svg{width:118px;height:118px;display:block}.qr span{font-size:9.5px;color:#5c676c;letter-spacing:.02em}',
    '.doc h1{margin:0;font-size:22px;letter-spacing:.04em;font-weight:800}.orig{font-weight:700;font-size:12.5px;margin:2px 0 8px;color:#3d474b}',
    '.kv th{text-align:left;font-weight:600;color:#3d474b;padding:1.5px 10px 1.5px 0;white-space:nowrap;vertical-align:top;width:1%}',
    '.kv td{padding:1.5px 0}.kv td.colon{padding:1.5px 8px 1.5px 0;color:#8a9499;width:1%}',
    '.kv.sm{margin-top:6px}',
    '.parties{display:grid;grid-template-columns:1fr 1fr;gap:26px;padding:16px 0;border-bottom:1px solid #cfd6d9}',
    '.party{color:#3d474b;line-height:1.55}.who{font-weight:700;color:#1d2326;font-size:13.5px}',
    '.lines{margin-top:16px;border:1px solid #1d2326}',
    '.lines th{background:#1d2326;color:#fff;font-weight:600;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;padding:8px 8px;text-align:left}',
    '.lines th.c{text-align:center}.lines th.r{text-align:right}',
    '.lines td{padding:8px;border-bottom:1px solid #dde3e5;border-right:1px solid #eef1f2;vertical-align:top}',
    '.lines td b{font-weight:600}.lines small{display:block;color:#66737a;font-size:11px;margin-top:2px}',
    '.lines tr.fine td,.lines tr.fine small{color:#c0262d;font-weight:600}.lines tr.fine td{background:#fdf0f0;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
    '.lines tr.disc td{color:#1e6b46}.lines tfoot td{font-weight:700;background:#f2f5f6;border-top:1px solid #1d2326;padding:9px 8px}',
    '.incl{margin:6px 0 0;font-size:11px;color:#66737a}',
    '.split{display:grid;grid-template-columns:1fr 270px;gap:22px;margin-top:18px;align-items:start}',
    '.tax{border:1px solid #cfd6d9}.tax th{background:#f2f5f6;font-size:10px;text-transform:uppercase;letter-spacing:.03em;color:#3d474b;padding:6px;text-align:left;border-bottom:1px solid #cfd6d9}',
    '.tax th.r{text-align:right}.tax th.c{text-align:center}.tax td{padding:6px;border-bottom:1px solid #eef1f2;white-space:nowrap}.tax tfoot td{font-weight:700;border-top:1px solid #cfd6d9}',
    '.small{font-size:10.5px;color:#66737a;margin-top:6px}',
    '.totals{border:1px solid #cfd6d9;padding:10px 14px}',
    '.srow{display:flex;justify-content:space-between;gap:10px;padding:4px 0;color:#3d474b}',
    '.srow.tot{border-top:1.5px solid #1d2326;border-bottom:1.5px solid #1d2326;margin:6px 0;padding:8px 0;font-size:15px;font-weight:800;color:#1d2326}',
    '.srow.bal{font-weight:700;color:#1d2326;background:#f2f5f6;margin:6px -6px 0;padding:7px 6px}.srow.bal.ok{background:#e8f3ee;color:#1e6b46}',
    '.paidimg{display:block;width:84px;height:84px;margin:8px 14px 0 auto;transform:rotate(-7deg);opacity:.9}',
    '.stamp{margin:10px 0 0 auto;width:max-content;border:2px solid #1e6b46;color:#1e6b46;padding:2px 16px;font-weight:800;letter-spacing:.3em;text-transform:uppercase;font-size:12px;transform:rotate(-4deg);border-radius:3px}',
    '.words{font-size:11px;color:#3d474b;margin-top:10px;line-height:1.4}',
    '.pays{margin-top:18px}.ptab th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.03em;color:#3d474b;background:#f2f5f6;padding:6px;border-bottom:1px solid #cfd6d9}',
    '.ptab th.r{text-align:right}.ptab td{padding:6px;border-bottom:1px solid #eef1f2}',
    '.member{margin-top:16px;display:flex;flex-wrap:wrap;gap:6px 22px;padding:9px 14px;border-left:3px solid #156b82;background:#f0f6f8;color:#3d474b}.member>b{color:#156b82}',
    '.bought{margin-top:14px;border:1px dashed #a9823c;background:#fbf7ef;padding:11px 14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bought .lbl{color:#9a6a1a}.bought .ptab th{background:transparent}',
    '.decl{margin-top:16px}.decl p{margin:0;font-size:10.5px;color:#52606a;line-height:1.5}',
    '.sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:22px;font-size:11px;color:#3d474b}',
    '.sign{align-items:end}.sign .line{border-top:1px solid #1d2326;margin:4px 0 5px;height:0}.sign .r{text-align:right}.sign .sig{display:block;width:230px;max-width:100%;height:auto;margin:0 0 0 auto}.sign small{display:block;color:#8a9499;margin-top:2px}',
    '.foot{margin-top:24px;padding-top:12px;border-top:1px solid #cfd6d9;text-align:center;font-size:10.5px;color:#66737a;line-height:1.6}',
    '.foot .gen{color:#8a9499}.foot .thanks{margin-top:6px;font-size:12.5px;color:#156b82;font-weight:600}',
    '.toolbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px max(16px,env(safe-area-inset-left,0px));background:#1d2326;color:#fff;font-weight:600}',
    '.toolbar button{font:inherit;font-size:13px;border:0;border-radius:6px;padding:8px 14px;background:#156b82;color:#fff;cursor:pointer;margin-left:6px}.toolbar .tb-share,.toolbar .tb-print{background:#3d474b}',
    '@media (max-width:700px){.sheet{margin:0;padding:20px 16px;box-shadow:none}.top{grid-template-columns:1fr auto}.doc{grid-column:1/-1}.parties,.split{grid-template-columns:1fr}',
    '.qr-svg{width:96px;height:96px}.lines{font-size:11.5px}.lines th:nth-child(1),.lines td:nth-child(1),.lines th:nth-child(6),.lines td:nth-child(6){display:none}.sign{gap:18px}}',
    '@media print{' + PRINT + '@page{size:A4;margin:9mm 10mm}}'
  ].join('');

  /* ---- Cancellation invoice: a cancelled booking or a no-show that had an advance ----
     Built live from the booking, so a refund paid later appears on it by itself. d.status 'Cancelled' | 'No-show', d.fest (festival-months
     no-refund rule), d.daysBefore (days between cancelling and check-in), d.freeDays. Four cases: refunded in full, part refund,
     non-refundable (with the reason and where the policy is published), no-show.
     One page for the guest: what the booking was, the advance we received, the balance that would have been paid at check-in,
     and that the advance is kept under the cancellation policy. It is a statement and a receipt for the advance, not a tax invoice.
     d: { no, date, closed, guest:{name,phone,email}, checkin, checkout, nights, rooms:[..], roomType, guests, rate, total,
          payments:[{date,method,ref,amount}], paid, refunded, policy } */
  function noShowHTML(d, opt) {
    opt = opt || {};
    var g = d.guest || {}, paid = Number(d.paid || 0), back = Number(d.refunded || 0), kept = Math.max(0, paid - back), total = Number(d.total || 0), bal = Math.max(0, total - paid);
    var nr = (d.rooms || []).length || Number(d.roomsNeeded) || 1; if (!d.roomType || /^any$/i.test(d.roomType)) d.roomType = 'Room';
    var house = d.status === 'Cancelled' && d.kind === 'house', byGuest = d.kind === 'guest'; // who cancelled: can be corrected by the desk, the invoice follows
    var ns = d.status !== 'Cancelled', n = Number(d.daysBefore), free = Number(d.freeDays || 3), site = HOTEL.web;
    var refs = (d.payments || []).filter(function (p) { return Number(p.amount) < 0; });
    var pays = (d.payments || []).map(function (p) {
      return '<tr><td>' + day(p.date) + '</td><td>' + (Number(p.amount) < 0 ? '<b>Refund paid to guest</b>' : 'Advance received') + '</td><td>' + esc(p.method || '') + '</td><td class="mono">' + esc(p.ref || '—') + '</td><td class="r">' + num(Number(p.amount)) + '</td></tr>';
    }).join('');
    var when = d.closed ? ' on <b>' + day(d.closed) + '</b>' : '';
    var late = n <= 0 ? 'on the day of arrival' : n + (n === 1 ? ' day' : ' days') + ' before the check-in date';
    var refLine = refs.map(function (p) { return inr(-Number(p.amount)) + ' on ' + day(p.date) + ' by ' + esc(p.method || '') + (p.ref ? ' (reference ' + esc(p.ref) + ')' : ''); }).join('; ');
    var why = '<p><b>Why the advance is kept:</b> from the moment an advance is paid we block the room' + (nr > 1 ? 's' : '') + ' in your name and turn away other guests for those dates.' +
      (d.fest ? ' In the festival months rooms are booked two to three months ahead, so a room released late usually stays empty.' : ' A room released at short notice usually stays empty.') + '</p>';
    var where = '<p><b>Where this policy is published:</b> on our website ' + site + ' (Cancellation policy, and Terms &amp; house rules), on the booking form, and in the booking and confirmation messages sent to you before the advance was paid.</p>';
    var box;
    if (house) box = '<div class="ns ' + (kept > 0 ? 'part' : 'ok') + '"><div class="big">Cancelled by the guest house' + (kept > 0 ? ' · refund due to you' : back > 0 ? ' · advance refunded in full' : '') + '</div><p>We are sorry: ' + HOTEL.name + ' had to cancel this booking' + when + '. The guest did not cancel it, so the cancellation policy does not apply and <b>the full advance is returned</b>.</p>' +
        (back > 0 ? '<p>Refund paid to the guest: ' + refLine + '. A refund can take a few working days to reach your account.</p>' : '') + (kept > 0 ? '<p>Refund still to be paid to the guest: <b>' + inr(kept) + '</b>.</p>' : '') + '<p>Nothing is payable on this booking.</p></div>';
    else if (ns && kept <= 0) box = '<div class="ns ok"><div class="big">No-show' + (back > 0 ? ' · advance refunded' : '') + '</div><p>The guest did not arrive on the booked check-in date' + (d.closed ? ' and the booking was closed' + when : '') + '. ' + (back > 0 ? 'The advance of <b>' + inr(back) + '</b> has been refunded: ' + refLine + '. ' : 'No advance is held. ') + 'Nothing is payable on this booking.</p></div>';
    else if (ns) box = '<div class="ns"><div class="big">No-show · advance not refundable</div><p>The guest did not arrive on the booked check-in date' + (d.closed ? ' and the booking was closed' + when : '') + '. ' +
        'As per the cancellation policy of ' + HOTEL.name + ', the advance of <b>' + inr(kept) + '</b> is <b>not refundable</b> for a no-show and cannot be moved to another date. ' +
        'The balance of ' + inr(bal) + ' that would have been paid at check-in is no longer payable.</p>' + (back > 0 ? '<p>Refund paid to the guest: ' + refLine + '.</p>' : '') + why + where + '</div>';
    else if (kept <= 0 && back > 0) box = '<div class="ns ok"><div class="big">Advance refunded in full</div><p>The booking was cancelled' + (byGuest ? ' by the guest' : '') + when + (isNaN(n) ? '' : ', ' + late) + '. ' +
        (d.fest || isNaN(n) || n < free ? '' : 'As per our cancellation policy, a booking cancelled ' + free + ' days or more before check-in gets the full advance back. ') +
        'The full advance of <b>' + inr(back) + '</b> has been <b>refunded</b>: ' + refLine + '.</p><p>A refund can take a few working days to reach your account. Nothing more is payable on this booking.</p></div>';
    else if (kept > 0 && back > 0) box = '<div class="ns part"><div class="big">Part refund</div><p>The booking was cancelled' + (byGuest ? ' by the guest' : '') + when + (isNaN(n) ? '' : ', ' + late) + '. ' +
        'Refund paid to the guest: ' + refLine + '. The remaining advance of <b>' + inr(kept) + '</b> is <b>not refundable</b> under our cancellation policy and cannot be moved to another date.</p>' + why + where + '</div>';
    else if (kept > 0) box = '<div class="ns"><div class="big">Non-refundable advance</div><p>The booking was cancelled' + (byGuest ? ' by the guest' : '') + when + (isNaN(n) ? '' : ', ' + late) + '. ' +
        (d.fest ? 'The booked dates, ' + day(d.checkin) + ' to ' + day(d.checkout) + ', are in our <b>festival months (24 December to 31 March)</b>. For these dates the advance is <b>non-refundable</b> from the moment it is paid, whenever the booking is cancelled.'
          : 'Under our cancellation policy the full advance is refunded only when a booking is cancelled <b>' + free + ' days or more</b> before check-in. A booking cancelled later than that, on the day of arrival, or a no-show is <b>not refunded</b>.') +
        ' The advance of <b>' + inr(kept) + '</b> is therefore kept and cannot be moved to another date. The balance of ' + inr(bal) + ' that would have been paid at check-in is no longer payable.</p>' + why + where + '</div>';
    else box = '<div class="ns ok"><div class="big">Booking cancelled</div><p>The booking was cancelled' + when + '. No advance is held and nothing is payable.</p></div>';
    var name = 'Cancellation invoice';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex,nofollow"><title>' + name + ' ' + esc(d.no) + ' · ' + HOTEL.name + '</title>' +
      '<style>' + CSS + (opt.pdf ? PRINT : '') + '.top{grid-template-columns:1fr 1.25fr!important}.ns{margin-top:16px;border:1.5px solid #c0262d;background:#fdf0f0;padding:12px 14px;color:#3d474b;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}.ns p{margin:0 0 6px}.ns p:last-child{margin:0}.ns b{color:#c0262d}.ns .big{font-size:14px;font-weight:800;color:#c0262d;letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px}' +
        '.ns.ok{border-color:#1b7a43;background:#eef8f1}.ns.ok b,.ns.ok .big{color:#1b7a43}.ns.part{border-color:#a8690a;background:#fdf6e7}.ns.part .big{color:#a8690a}.srow.kept{font-weight:800;color:#c0262d}.srow.back{font-weight:800;color:#1b7a43}</style></head><body' + (opt.pdf ? ' class="pdf"' : '') + '>' +
      (opt.toolbar ? '<div class="toolbar"><span>' + name + ' ' + esc(d.no) + '</span><span class="tb-btns"><button type="button" onclick="if(window.nikadiPdf){window.nikadiPdf(this)}else{window.print()}">Download PDF</button><button type="button" class="tb-print" onclick="window.print()">Print</button></span></div>' : '') + '<div class="sheet">' +
      '<img class="wm" src="' + esc(opt.logo || HOTEL.logo) + '" alt="" aria-hidden="true">' +
      '<header class="top"><div class="brand"><img class="logo" src="' + esc(opt.logo || HOTEL.logo) + '" alt="' + HOTEL.name + '" width="150"></div>' +
        '<div class="doc"><h1>CANCELLATION INVOICE</h1><div class="orig">' + (ns ? 'No-show' : house ? 'Cancelled by the guest house' : byGuest ? 'Cancelled by the guest' : 'Booking cancelled') + ' · advance receipt</div><table class="kv">' +
          kv('Booking No.', '<b class="mono">' + esc(d.no) + '</b>') + kv('Document Date', day(d.date)) + (d.closed ? kv(ns ? 'Closed On' : 'Cancelled On', day(d.closed)) : '') + kv('Booked Arrival', day(d.checkin)) + kv('Booked Departure', day(d.checkout)) +
          kv('Rooms', esc(nr + ' × ' + (d.roomType || 'room') + ((d.rooms || []).length ? ' (No. ' + d.rooms.join(', ') + ')' : ''))) + kv('Guests (Pax)', d.guests) +
        '</table></div></header>' +
      '<section class="parties"><div class="party"><div class="lbl">Booked by</div><div class="who">' + esc(g.name || '') + '</div>' +
          (g.phone ? '<div>Mobile: ' + esc(g.phone) + '</div>' : '') + (g.email ? '<div>Email: ' + esc(g.email) + '</div>' : '') + '</div>' +
        '<div class="party"><div class="lbl">Guest house</div><div class="who">' + HOTEL.company + '</div><div>' + HOTEL.name + '</div>' +
          HOTEL.address.map(function (l) { return '<div>' + l + '</div>'; }).join('') + '<div>' + HOTEL.phone + ' · ' + HOTEL.email + '</div>' +
          '<table class="kv sm">' + kv('GSTIN', '<span class="mono">' + HOTEL.gstin + '</span>') + '</table></div></section>' +
      '<div class="tbl-wrap"><table class="lines"><thead><tr><th>Booking</th><th class="c">Nights</th><th class="c">Rooms</th><th class="r">Rate per night (₹)</th><th class="r">Amount (₹)</th></tr></thead><tbody>' +
        (d.split && d.split.length > 1 ? d.split.map(function (x) { return '<tr><td><b>Room accommodation, as booked · ' + esc(x.type) + '</b><small>' + day(d.checkin) + ' to ' + day(d.checkout) + ' · ' + (ns ? 'guest did not arrive' : 'cancelled, not used') + '</small></td><td class="c">' + d.nights + '</td><td class="c">' + x.n + '</td><td class="r">' + num(Number(x.rate)) + '</td><td class="r">' + num(Number(x.rate) * x.n * d.nights) + '</td></tr>'; }).join('') :
        '<tr><td><b>Room accommodation, as booked</b><small>' + esc(d.roomType || '') + ' · ' + day(d.checkin) + ' to ' + day(d.checkout) + ' · ' + (ns ? 'guest did not arrive' : 'cancelled, not used') + '</small></td><td class="c">' + d.nights + '</td><td class="c">' + nr + '</td><td class="r">' + num(Number(d.rate || 0)) + '</td><td class="r">' + num(total) + '</td></tr>') +
        '</tbody><tfoot><tr><td colspan="4">Booking total (inclusive of GST)</td><td class="r">' + num(total) + '</td></tr></tfoot></table></div>' +
      '<div class="split"><div>' +
        (pays ? '<div class="lbl">Advance receipt' + (refs.length ? ' and refund' : '') + '</div><table class="ptab"><thead><tr><th>Date</th><th>Details</th><th>Method</th><th>Reference</th><th class="r">Amount (₹)</th></tr></thead><tbody>' + pays + '</tbody></table>' : '') + box +
      '</div><div class="totals">' +
        (Number(d.discount) > 0 ? '<div class="srow"><span>Room price</span><span>' + inr(total + Number(d.discount)) + '</span></div><div class="srow"><span>' + esc(d.discText || 'Discount') + '</span><span>' + inr(-d.discount) + '</span></div>' : '') +
        '<div class="srow"><span>Booking total</span><span>' + inr(total) + '</span></div>' +
        '<div class="srow"><span>Advance received</span><span>' + inr(paid) + '</span></div>' +
        '<div class="srow' + (back > 0 ? ' back' : '') + '"><span>Refunded to guest</span><span>' + inr(back > 0 ? -back : 0) + '</span></div>' +
        '<div class="srow"><span>Balance that was due at check-in</span><span>' + inr(bal) + '</span></div>' +
        '<div class="srow tot"><span>Balance now payable</span><span>' + inr(0) + '</span></div>' +
        '<div class="srow bal' + (kept > 0 ? ' kept' : '') + '"><span>' + (house && kept > 0 ? 'Refund due to the guest' : kept > 0 ? 'Advance kept (not refundable)' : 'Advance kept') + '</span><span>' + inr(kept) + '</span></div>' +
        '<div class="words">' + (kept > 0 ? (house ? 'Refund due: Rupees ' : 'Advance kept: Rupees ') + words(Math.round(kept)) + ' only' : back > 0 ? 'Refunded: Rupees ' + words(Math.round(back)) + ' only' : '') + '</div>' +
      '</div></div>' +
      '<div class="decl"><p>This document records the ' + (ns ? 'no-show' : 'cancellation') + ' of the booking and is the receipt for the advance received' + (back > 0 ? ' and the refund paid' : '') + '. It is not a tax invoice for a stay. Full cancellation policy: ' + site + '. For any question, please call or WhatsApp ' + HOTEL.phone + '.</p></div>' +
      '<div class="foot">' + HOTEL.name + ' · a unit of ' + HOTEL.company + ' · ' + HOTEL.address.join(', ') + '<br>' + HOTEL.phone + ' · ' + HOTEL.email + ' · ' + HOTEL.web +
        '<div class="thanks">We hope to welcome you in Sri Dham Mayapur another time.</div></div>' +
      '</div></body></html>';
  }

  /* ---- Payment receipt (NOT a tax invoice) ----
     Acknowledges money a guest has paid towards a room/stay, by UPI (with UTR / reference) or cash.
     It is cumulative: each receipt lists every payment made so far for the booking, then the balance still due and the date it is due by.
     So the 2nd receipt shows payment 1 and 2, the 4th shows all four, etc. A red stamp marks the receipt: "PAID IN FULL" once nothing is left,
     otherwise "PART PAYMENT RECEIVED". Bank / UPI details are shown while a balance remains, so the guest can pay the rest.
     d: { no, date, url,
          guest:{name, phone, email},
          room:{no, type}, booking, checkin, checkout, guests, nights,
          agreed,                                   // total agreed amount for the room / stay (incl. everything)
          dueBy,                                    // date the balance should be paid by (optional)
          payments:[{date, method, ref, amount, note}],   // every payment so far, oldest first; method 'Cash' or 'UPI' (ref = UTR for UPI)
          thisPayment,                              // index (0-based) of the payment this receipt is being issued for; default = the last one
          staff } */
  function receiptCompute(d) {
    var pays = d.payments || [];
    var ti = d.thisPayment == null ? pays.length - 1 : Math.max(0, Math.min(d.thisPayment, pays.length - 1));
    var upto = pays.slice(0, ti + 1);
    var paidSoFar = r2(upto.reduce(function (s, p) { return s + Number(p.amount || 0); }, 0));
    var agreed = r2(Number(d.agreed || 0));
    var refunded = ti === pays.length - 1 ? r2(Number(d.refunded || 0)) : 0; // money given back counts on the latest receipt
    var balance = r2(agreed - paidSoFar + refunded);
    return { ti: ti, upto: upto, paidSoFar: paidSoFar, agreed: agreed, refunded: refunded, thisPay: upto[ti] || {}, balance: balance, settled: balance < 0.5 };
  }

  function receiptHTML(d, opt) {
    opt = opt || {};
    var c = receiptCompute(d), g = d.guest || {}, pay = HOTEL.pay;
    var qr = d.url && root.NikadiQR ? root.NikadiQR.svg(d.url, { cls: 'qr-svg' }) : '';
    var meth = function (p) { return /cash/i.test(p.method || '') ? 'Cash' : (p.method || 'UPI'); };
    var isCash = function (p) { return /cash/i.test(p.method || ''); };

    /* cumulative payment rows; the row this receipt is for is highlighted */
    var rows = c.upto.map(function (p, i) {
      return '<tr' + (i === c.ti ? ' class="thisrow"' : '') + '><td class="c">' + (i + 1) + '</td><td>' + day(p.date) +
        '</td><td>' + esc(meth(p)) + (p.note ? ' · ' + esc(p.note) : '') + '</td><td class="mono">' + (isCash(p) ? '—' : esc(p.ref || '—')) + '</td>' +
        '<td class="r">' + num(p.amount) + '</td></tr>';
    }).join('');

    var dueBy = d.dueBy ? day(d.dueBy) : '';
    var thisLine = 'Received with thanks ' + inr(c.thisPay.amount || 0) + ' by ' + meth(c.thisPay) +
      (isCash(c.thisPay) ? '' : (c.thisPay.ref ? ' (UTR / Ref. ' + esc(c.thisPay.ref) + ')' : '')) + ' on ' + day(c.thisPay.date) + '.';

    var bar = opt.toolbar ? '<div class="toolbar"><span>Receipt ' + esc(d.no) + '</span><span class="tb-btns">' +
      '<button type="button" onclick="if(window.nikadiPdf){window.nikadiPdf(this)}else{window.print()}">Download PDF</button>' +
      '<button type="button" class="tb-print" onclick="window.print()">Print</button>' +
      '<button type="button" class="tb-share" onclick="if(navigator.share){navigator.share({title:document.title,url:location.href}).catch(function(){})}else{navigator.clipboard&&navigator.clipboard.writeText(location.href);this.textContent=\'Link copied\'}">Share</button></span></div>' : '';

    var RCSS = '.rhead{margin-top:16px;border:1.5px solid #156b82;background:#eef6f8;padding:11px 16px;color:#1d2326;font-size:13.5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rhead b{color:#0f5668}' +
      '.ptab tr.thisrow td{background:#fff7e6;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.bankbox{margin-top:16px;border:1px dashed #a9823c;background:#fbf7ef;padding:11px 14px;color:#4a3d28;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bankbox .lbl{color:#9a6a1a}.bankbox .grid{display:grid;grid-template-columns:1fr 1fr;gap:2px 22px}.bankbox b{color:#1d2326}' +
      '.rstamp{margin:10px 0 0 auto;width:max-content;border:2.5px solid #c0262d;color:#c0262d;padding:4px 16px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:13px;border-radius:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rstamp.ok{border-color:#1b7a43;color:#1b7a43}' +
      '.srow.bal{background:#fdecec;color:#c0262d}.srow.bal.ok{background:#e8f3ee;color:#1e6b46}';

    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex,nofollow"><title>Payment Receipt ' + esc(d.no) + ' · ' + HOTEL.name + '</title>' +
      '<style>' + CSS + (opt.pdf ? PRINT : '') + RCSS + '</style></head><body' + (opt.pdf ? ' class="pdf"' : '') + '>' + bar + '<div class="sheet">' +
      '<img class="wm" src="' + esc(opt.logo || HOTEL.logo) + '" alt="" aria-hidden="true">' +

      '<header class="top">' +
        '<div class="brand"><img class="logo" src="' + esc(opt.logo || HOTEL.logo) + '" alt="' + HOTEL.name + '" width="150"></div>' +
        (qr ? '<div class="qr">' + qr + '<span>Scan to view this receipt online</span></div>' : '<div></div>') +
        '<div class="doc"><h1>PAYMENT RECEIPT</h1><div class="orig">Acknowledgement of payment received</div><table class="kv">' +
          kv('Receipt No.', '<b class="mono">' + esc(d.no) + '</b>') + kv('Receipt Date', day(d.date || c.thisPay.date)) +
          kv('Payment ' + (c.ti + 1) + ' of', (d.payments || []).length) +
          kv('Room No.', esc(d.room && d.room.no)) + kv('Stay', d.checkin ? day(d.checkin) + ' to ' + day(d.checkout) : '') +
          kv('Booking Ref.', d.booking ? '<span class="mono">' + esc(d.booking) + '</span>' : '') +
        '</table></div>' +
      '</header>' +

      '<section class="parties">' +
        '<div class="party"><div class="lbl">Received from</div><div class="who">' + esc(fullName(g)) + '</div>' +
          (g.phone ? '<div>Mobile: ' + esc(g.phone) + '</div>' : '') + (g.email ? '<div>Email: ' + esc(g.email) + '</div>' : '') +
          (d.room && d.room.type ? '<div>' + esc(d.room.type) + (d.guests ? ' · ' + d.guests + (d.guests > 1 ? ' guests' : ' guest') : '') + '</div>' : '') + '</div>' +
        '<div class="party"><div class="lbl">Received by</div><div class="who">' + esc(pay.who) + '</div><div>' + esc(pay.note) + '</div>' +
          '<div>' + HOTEL.name + '</div>' + HOTEL.address.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
          '<div>' + HOTEL.phone + '</div></div>' +
      '</section>' +

      '<div class="rhead">This receipt is for <b>' + inr(c.thisPay.amount || 0) + '</b> — ' + thisLine + '</div>' +

      '<section class="split">' +
        '<div><div class="lbl">All payments for this booking</div><div class="tbl-wrap"><table class="ptab"><thead><tr><th class="c">#</th><th>Date</th><th>Mode</th><th>UTR / Reference</th><th class="r">Amount (₹)</th></tr></thead>' +
          '<tbody>' + rows + '</tbody><tfoot><tr><td colspan="4" class="r">Total received so far</td><td class="r">' + num(c.paidSoFar) + '</td></tr></tfoot></table></div>' +
          '<div class="words"><b>This payment in words:</b> Indian Rupees ' + words(c.thisPay.amount || 0) + ' Only</div>' +
          (c.settled ? '<img class="paidimg" alt="Paid in full" src="' + esc(opt.paid || HOTEL.paid) + '">' : '<div class="rstamp">Part payment received</div>') + '</div>' +
        '<div class="totals">' +
          '<div class="srow"><span>Agreed total</span><span>' + inr(c.agreed) + '</span></div>' +
          '<div class="srow"><span>Paid so far</span><span>' + inr(c.paidSoFar) + '</span></div>' +
          (c.thisPay.amount ? '<div class="srow"><span>— incl. this payment</span><span>' + inr(c.thisPay.amount) + '</span></div>' : '') +
          (c.refunded ? '<div class="srow"><span>Refunded to guest</span><span>' + inr(c.refunded) + '</span></div>' : '') +
          '<div class="srow tot"><span>' + (c.settled ? 'Fully paid' : 'Balance due') + '</span><span>₹' + num(Math.abs(c.balance)) + '</span></div>' +
          (!c.settled && dueBy ? '<div class="srow bal"><span>To be paid by</span><span>' + dueBy + '</span></div>' :
            c.settled ? '<div class="srow bal ok"><span>Status</span><span>Paid in full ✓</span></div>' : '') +
        '</div>' +
      '</section>' +

      (!c.settled ? '<section class="bankbox"><div class="lbl">To pay the balance of ' + inr(c.balance) + '</div><div class="grid">' +
          '<div>UPI ID: <b class="mono">' + esc(pay.upi) + '</b></div><div>Pay to: <b>' + esc(pay.who) + '</b></div>' +
          '<div>Bank: <b>' + esc(pay.bank) + '</b></div><div>A/C No.: <b class="mono">' + esc(pay.acc) + '</b></div>' +
          '<div>IFSC: <b class="mono">' + esc(pay.ifsc) + '</b></div><div>Branch: ' + esc(pay.branch) + '</div>' +
        '</div><div class="small">After paying, please send the screenshot / UTR on WhatsApp ' + HOTEL.phone + ' so we can issue your next receipt.</div></section>' : '') +

      '<section class="sign"><div class="gsig"><div class="line"></div>Guest signature<small>&nbsp;</small></div>' +
        '<div class="r"><img class="sig" src="' + esc(opt.sign || HOTEL.sign) + '" alt="Signed for ' + HOTEL.company + '"><div class="line"></div>Authorised signatory' +
        (d.staff ? '<small>Received by ' + esc(d.staff) + '</small>' : '') + '</div></section>' +

      '<footer class="foot"><div>' + HOTEL.company + ' · ' + HOTEL.name + ', ' + HOTEL.address.join(', ') + '</div>' +
        '<div>' + HOTEL.phone + ' · ' + HOTEL.email + ' · ' + HOTEL.web + '</div>' +
        '<div class="gen">This is a payment receipt acknowledging money received. It is not a GST tax invoice; the tax invoice is issued at check-out.</div>' +
        '<div class="thanks">Thank you. Hare Krishna.</div></footer>' +
      '</div></body></html>';
  }

  /* ---- Booking confirmation with the advance receipt (design approved by the owner, 24 Dec 2026: keep the layout) ----
     One A4 page the guest gets after an advance booking is confirmed. Built live from the booking.
     d: { no, confirmed, guest:{name}, checkin, checkout, nights, guests, rooms:[..], split:[{n,type,rate}], total,
          payments:[{date,method,ref,amount}] (refunds negative), fest (no-refund festival rule) } */
  var CONF_CSS = "*{box-sizing:border-box}body{margin:0;background:#e9ecee;color:#26302f;font:12px/1.45 \"Helvetica Neue\",Helvetica,Arial,sans-serif}.sheet{max-width:718px;margin:0 auto;background:#fff;border-top:5px solid #156b82}.pad{padding:0 26px}h1,h2,.serif{font-family:Georgia,\"Times New Roman\",serif;font-weight:400}.top{display:flex;justify-content:space-between;align-items:center;padding:10px 26px 9px}.top img{width:104px;display:block}.top .t{text-align:right}.top h1{margin:0;font-size:23px;color:#156b82}.top .no{margin-top:3px;color:#55625f}.mono{font-family:Menlo,Consolas,monospace;font-size:.95em}.photos{display:flex;justify-content:space-between}.photos img{display:block;height:auto}.wel{text-align:center;padding:13px 44px 11px}.wel h2{margin:0 0 6px;font-size:25px;color:#26302f}.wel p{margin:0 auto;color:#4a5754;font-size:12.5px;line-height:1.55}.facts{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;border-top:1px solid #d8c9a3;border-bottom:1px solid #d8c9a3;background:#fbf7ee}.facts>div{padding:10px 8px 10px 14px;border-left:1px solid #eadfc4}.facts>div:first-child{border-left:0;padding-left:26px}.k{color:#8a6a24;font-size:11px;font-weight:600}.v{font-size:15px;font-weight:700;margin-top:1px}.s{color:#55625f;font-size:11px}.cols{display:grid;grid-template-columns:1fr 1.12fr;gap:26px;margin-top:15px}h3{margin:0 0 5px;font-size:13px;color:#156b82}table{width:100%;border-collapse:collapse}td,th{padding:5px 8px 5px 0;border-bottom:1px solid #e3e8e8;text-align:left;vertical-align:top}th{font-size:10.5px;color:#55625f;font-weight:600}.r,td.r,th.r{text-align:right;padding-right:0}td:first-child{white-space:nowrap}td small{display:block;color:#55625f}.tot td{font-weight:700}.bal{display:flex;justify-content:space-between;align-items:center;background:#156b82;color:#fff;padding:9px 12px;margin-top:9px;font-weight:700;font-size:13px}.bal b{font-size:17px}.stamp{display:inline-block;border:2.5px solid #c0262d;color:#c0262d;border-radius:4px;padding:4px 13px;font-weight:800;letter-spacing:.1em;font-size:12px;margin-top:11px}.pol{margin-top:14px;padding:9px 13px;border:1.5px solid #c0262d;background:#fdf3f2;color:#5c2a2a;line-height:1.5}.pol b{color:#c0262d}.pol.ok{border-color:#9fc3cc;background:#f1f7f9;color:#33494f}.pol.ok b{color:#156b82}.know{display:grid;grid-template-columns:1.2fr 1fr 92px;gap:22px;margin-top:14px}.know p{margin:0;color:#3f4b49;line-height:1.5}.know .q{text-align:center;color:#55625f;font-size:10px}.know svg{width:84px;height:84px;display:block;margin:0 auto 3px}.end{display:flex;justify-content:space-between;align-items:flex-end;margin-top:12px;padding-bottom:10px}.end .serif{font-size:15px;color:#156b82;line-height:1.35}.end img{width:158px;display:block}.end .sg{text-align:right;color:#55625f;font-size:10.5px}.foot{background:#f3f6f6;color:#55625f;text-align:center;font-size:10.5px;padding:8px 26px;line-height:1.5}@page{size:A4;margin:9mm 10mm}@media print{body{background:#fff}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}@media screen and (max-width:700px){.pad,.top{padding-left:16px;padding-right:16px}.top h1{font-size:19px}.top img{width:84px}.wel{padding-left:16px;padding-right:16px}.facts,.cols,.know{grid-template-columns:1fr 1fr}.cols,.know{gap:16px}.cols{grid-template-columns:1fr}.know{grid-template-columns:1fr}.facts>div,.facts>div:first-child{padding-left:16px;border-left:0}.foot{padding-left:16px;padding-right:16px}.mono{word-break:break-all}}.toolbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 16px;background:#1d2326;color:#fff;font-weight:600}.toolbar button{font:inherit;font-size:13px;border:0;border-radius:6px;padding:8px 14px;background:#156b82;color:#fff;cursor:pointer;margin-left:6px}.toolbar .tb-print{background:#3d474b}@media print{.toolbar{display:none}}";
  var WDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function wday(s) { return WDAY[new Date(String(s).slice(0, 10) + 'T00:00:00Z').getUTCDay()]; }
  function plural(n, w) { return n + ' ' + w + (Number(n) === 1 ? '' : 's'); }
  function dayPlain(s) { return day(s).replace(/^0/, ''); }
  /* The photos follow the room type of the booking: whole pictures, never cropped. Rooms of different types show one photo of each type. */
  function confPhotos(split) {
    var k = []; (split || []).forEach(function (x) { if (k.indexOf(x.type) < 0) k.push(x.type); });
    var W = 718, one = { 'Deluxe Double': 'double-1', 'Deluxe Twin': 'twin-1', 'Large Twin': 'large-t' };
    function row(list) { return list.map(function (p) { return [p[0], (p[1] / W * 100).toFixed(3) + '%']; }); }
    if (k.length > 2) return row([['house-s', 235], ['double-1', 157], ['twin-1', 157], ['large-t', 157]]);
    if (k.length === 2) return row([['house', 350], [one[k[0]], 180], [one[k[1]], 180]]);
    if (k[0] === 'Large Twin') return row([['house-w', 394], ['large', 320]]);
    if (k[0] === 'Deluxe Twin') return row([['house', 350], ['twin-1', 180], ['twin-2', 180]]);
    return row([['house', 350], ['double-1', 180], ['double-2', 180]]);
  }
  function confirmHTML(d, opt) {
    opt = opt || {};
    var logo = opt.logo || HOTEL.logo, base = String(logo).replace(/brand\/logo\.png$/, '');
    var paid = r2((d.payments || []).reduce(function (s, p) { return s + Number(p.amount || 0); }, 0)), bal = Math.max(0, r2(d.total - paid)), rooms = d.rooms || [];
    var back = (d.payments || []).some(function (p) { return Number(p.amount) < 0; });
    var lines = (d.split || []).map(function (x) { return '<tr><td><b>' + esc(x.type) + '</b><small>' + plural(x.n, 'room') + ' × ' + plural(d.nights, 'night') + ' × ' + inr(x.rate) + '</small></td><td class="r">' + inr(x.n * x.rate * d.nights) + '</td></tr>'; }).join('');
    var pays = (d.payments || []).map(function (p) { return '<tr><td>' + dayPlain(p.date) + '</td><td>' + (Number(p.amount) < 0 ? 'Refund · ' : '') + esc(p.method) + '</td><td class="mono">' + esc(p.ref || '—') + '</td><td class="r"><b>' + inr(p.amount) + '</b></td></tr>'; }).join('');
    var bar = opt.toolbar ? '<div class="toolbar"><span>Booking ' + esc(d.no) + '</span><span><button type="button" onclick="if(window.nikadiPdf){window.nikadiPdf(this)}else{window.print()}">Download PDF</button><button type="button" class="tb-print" onclick="window.print()">Print</button></span></div>' : '';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Booking confirmation ' + esc(d.no) + ' · ' + HOTEL.name + '</title><style>' + CONF_CSS + '</style></head><body>' + bar + '<div class="sheet">' +
      '<div class="top"><img src="' + esc(logo) + '" alt="' + HOTEL.name + '"><div class="t"><h1>Booking confirmation</h1><div class="no">Booking <b class="mono">' + esc(d.no) + '</b> · Confirmed on ' + dayPlain(d.confirmed) + '</div></div></div>' +
      '<div class="photos">' + confPhotos(d.split).map(function (p) { return '<img style="width:' + p[1] + ';" src="' + esc(base) + 'confirm/' + p[0] + '.jpg" alt="' + (/^house/.test(p[0]) ? 'Nikadi Guest House' : 'Your room') + '">'; }).join('') + '</div>' +
      '<div class="wel"><h2>Welcome to Nikadi Guest House</h2><p>Hare Krishna, ' + esc(d.guest && d.guest.name) + '. Thank you for choosing us. Your reservation is confirmed, and it will be our privilege to host you in Sri Dham Mayapur.</p></div>' +
      '<div class="facts"><div><div class="k">Check-in</div><div class="v">' + dayPlain(d.checkin) + '</div><div class="s">' + wday(d.checkin) + ', from 11:00 AM</div></div>' +
        '<div><div class="k">Check-out</div><div class="v">' + dayPlain(d.checkout) + '</div><div class="s">' + wday(d.checkout) + ', by 9:00 AM</div></div>' +
        '<div><div class="k">Your stay</div><div class="v">' + plural(d.nights, 'night') + '</div><div class="s">' + plural(d.guests, 'guest') + '</div></div>' +
        '<div><div class="k">' + (rooms.length > 1 ? 'Rooms' : 'Room') + ' reserved</div><div class="v">No. ' + esc(rooms.join(', ')) + '</div><div class="s">' + (d.split || []).map(function (x) { return (d.split.length > 1 ? x.n + ' ' : '') + esc(x.type); }).join(', ') + '</div></div></div>' +
      '<div class="pad"><div class="cols"><div><h3>Your reservation</h3><table>' + lines + (Number(d.discount) > 0 ? '<tr><td>' + esc(d.discText || 'Discount') + '</td><td class="r">− ' + inr(d.discount) + '</td></tr>' : '') + '<tr class="tot"><td>Total, including GST</td><td class="r">' + inr(d.total) + '</td></tr><tr><td>Advance received</td><td class="r">− ' + inr(paid) + '</td></tr></table>' +
        '<div class="bal"><span>' + (bal ? 'Balance at check-in' : 'Paid in full') + '</span><b>' + inr(bal) + '</b></div></div>' +
      '<div><h3>Advance payment receipt</h3><table><tr><th>Date</th><th>Paid by</th><th>Transaction no.</th><th class="r">Amount</th></tr>' + pays + '<tr class="tot"><td colspan="3">' + (back ? 'Net received' : 'Total received') + '</td><td class="r">' + inr(paid) + '</td></tr></table>' +
        '<div class="s" style="margin-top:6px">Rupees ' + words(paid) + ' only</div><div class="stamp">' + (bal ? 'ADVANCE RECEIVED' : 'PAID IN FULL') + '</div></div></div>' +
      (d.fest ? '<div class="pol"><b>NON-REFUNDABLE ADVANCE.</b> Your dates are in our festival months (24 December to 31 March), so the advance is not refunded if you cancel and cannot be moved to another date.</div>'
        : '<div class="pol ok"><b>Cancellation.</b> Cancel 3 or more days before check-in for a full refund of the advance. After that the advance is not refundable.</div>') +
      '<div class="know"><div><h3>Finding us</h3><p>We are opposite ISKCON Gate No. 4 (Namahatta Bhavan), Bhaktisiddhanta Saraswati Marg. Reception is on the first floor: enter at the left corner of the building, by the picture of Sri Chaitanya Mahaprabhu, and take the stairs up.</p></div>' +
        '<div><h3>Please bring</h3><p>A photo ID for every guest (passport and visa for guests from abroad), and this confirmation on your phone.</p><p style="margin-top:4px">No smoking, tobacco or alcohol on the premises.</p></div>' +
        '<div class="q">' + (root.NikadiQR ? root.NikadiQR.svg('https://maps.google.com/?cid=4814848157732686064', { cls: 'q1' }) : '') + 'Scan for directions</div></div>' +
      '<div class="end"><div class="serif">Wishing you a serene journey<br>and a truly blessed stay.<div class="s" style="font-family:Helvetica,Arial,sans-serif;margin-top:4px">Team Nikadi · Call or WhatsApp <b>' + HOTEL.phone + '</b></div></div><div class="sg"><img src="' + esc(base) + 'brand/signature.png" alt="">Authorised signatory</div></div></div>' +
      '<div class="foot">' + HOTEL.address.join(', ') + '<br>' + HOTEL.web + ' · Booking confirmation and advance receipt. Your GST invoice is given at check-out.</div></div></body></html>';
  }

  /* WhatsApp message sent with a payment receipt. opt.link adds the online receipt link. */
  function receiptWhatsApp(d, opt) {
    opt = opt || {};
    var c = receiptCompute(d), g = d.guest || {};
    var cash = /cash/i.test(c.thisPay.method || '');
    return 'Dear ' + greetName(g) + ',\n\n' +
      'Hare Krishna! 🙏\n\n' +
      'We gratefully acknowledge your payment at *Nikadi Guest House*.\n\n' +
      '*Payment Receipt ' + d.no + '*\n' +
      'Received: *' + inr(c.thisPay.amount || 0) + '* by ' + (cash ? 'Cash' : (c.thisPay.method || 'UPI')) + (cash ? '' : (c.thisPay.ref ? ' (UTR ' + c.thisPay.ref + ')' : '')) + ' on ' + day(c.thisPay.date) + '\n' +
      (d.room && d.room.no ? 'Room ' + d.room.no + (d.checkin ? ' · ' + day(d.checkin) + ' to ' + day(d.checkout) : '') + '\n' : '') +
      'Paid so far: ' + inr(c.paidSoFar) + ' of ' + inr(c.agreed) + '\n' +
      (c.settled ? '*Paid in full ✅*\n' : 'Balance due: *' + inr(c.balance) + '*' + (d.dueBy ? ' by ' + day(d.dueBy) : '') + '\n') +
      (opt.link && d.url ? '\nYour receipt: ' + d.url + '\n' : '') +
      (!c.settled ? '\nTo pay the balance by UPI: ' + HOTEL.pay.upi + ' (' + HOTEL.pay.who + '). Please send the screenshot / UTR here and we will issue your next receipt.\n' : '') +
      '\nWith warm regards,\nTeam Nikadi Guest House\n' + HOTEL.phone;
  }

  /* Email body: plain tables + inline styles so it looks right in Gmail and Outlook. The PDF bill is attached. */
  function billEmail(d) {
    var c = compute(d), g = d.guest || {}, m = d.member, paid = Math.abs(c.due) < .5;
    function p(t, st) { return '<tr><td style="padding:0 30px 14px;font-size:15px;color:#263034;line-height:1.65' + (st || '') + '">' + t + '</td></tr>'; }
    function row(a, b, strong) { return '<tr><td style="padding:7px 0;color:#4a5458;font-size:14px' + (strong ? ';font-weight:700;color:#1d2326' : '') + '">' + a + '</td><td align="right" style="padding:7px 0;font-size:14px;color:#1d2326' + (strong ? ';font-weight:700' : '') + '">' + b + '</td></tr>'; }
    return '<div style="background:#eef1f2;padding:28px 12px;font-family:Helvetica,Arial,sans-serif">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-top:4px solid #156b82">' +
      '<tr><td style="padding:28px 30px 18px"><img src="' + HOTEL.logo + '" width="130" alt="' + HOTEL.name + '" style="display:block;border:0"></td></tr>' +
      p('Dear ' + esc(greetName(g)) + ',') +
      p('Hare Krishna! 🙏') +
      p('Thank you so much for choosing Nikadi Guest House for your stay in Sri Dham Mayapur. It was a real pleasure to have you with us, and we hope your days in the Dham were peaceful and full of blessings.') +
      p('Your bill is attached to this email as a PDF.') +
      '<tr><td style="padding:4px 30px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #dfe6e8;border-bottom:1px solid #dfe6e8">' +
        row('Tax invoice', '<span style="font-family:Menlo,Consolas,monospace">' + esc(d.no) + '</span>') +
        row('Stay', (d.rooms && d.rooms.length > 1 ? 'Rooms ' : 'Room ') + esc(d.room.no) + ' · ' + day(d.checkin) + ' – ' + day(d.checkout)) +
        (c.disc ? row('You saved', inr(c.disc)) : '') +
        row('Total (incl. GST)', inr(c.total), true) + (c.buy ? row('Purchased for you (no GST)', inr(c.buy)) + row('Total to pay', inr(c.grand), true) : '') +
        row(paid ? 'Payment' : c.due > 0 ? 'Balance due' : 'To be refunded to you', paid ? 'Paid in full ✓' : inr(Math.abs(c.due)), true) +
      '</table></td></tr>' +
      (m && m.earned ? p('As our ' + esc(m.level) + ' member, you earned <b>' + m.earned + ' points</b> on this stay' + (m.balance != null ? ' and now have <b>' + grp(String(m.balance)) + ' points</b>' : '') + '. Thank you for being part of the Nikadi family.') : '') +
      p('Whenever the Dham calls you back, we will be happy to welcome you again.') +
      '<tr><td style="padding:4px 30px 18px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#156b82;border-radius:6px"><a href="' + HOTEL.review + '" style="display:inline-block;padding:11px 20px;color:#ffffff;font-weight:bold;text-decoration:none;font-size:14px">⭐ Share your stay on Google</a></td></tr></table><div style="font-size:13px;color:#66737a;padding-top:8px">A few words from you help other devotees find us. It takes less than a minute.</div></td></tr>' +
      p('With warm regards,<br><b>Team Nikadi Guest House</b><br>' + HOTEL.phone, ';padding-bottom:22px') +
      (d.url ? '<tr><td style="padding:0 30px 24px;font-size:13px;color:#66737a">You can also <a href="' + esc(d.url) + '" style="color:#156b82">view your bill online</a>.</td></tr>' : '') +
      '<tr><td style="padding:16px 30px 24px;border-top:1px solid #eef1f2;font-size:11.5px;color:#7d8a8e;line-height:1.6">' + HOTEL.company + ' · GSTIN ' + HOTEL.gstin + '<br>' + HOTEL.address.join(', ') + '<br>' + HOTEL.web + '</td></tr>' +
      '</table></div>';
  }
  function billEmailSubject(d) { return 'Thank you for staying with us · Your bill ' + d.no + ' · Nikadi Guest House'; }

  /* WhatsApp message sent together with the PDF bill. opt.link adds the online link (when the PDF can't be attached). */
  function billWhatsApp(d, opt) {
    opt = opt || {};
    var c = compute(d), g = d.guest || {}, m = d.member, paid = Math.abs(c.due) < .5;
    return 'Dear ' + greetName(g) + ',\n\n' +
      'Hare Krishna! 🙏\n\n' +
      'Thank you so much for staying with us at *Nikadi Guest House*. It was a real pleasure to have you, and we hope your time in Sri Dham Mayapur was peaceful and full of blessings.\n\n' +
      (opt.link ? 'Here is your bill:\n' : 'Your bill is attached as a PDF:\n') +
      '*Tax Invoice ' + d.no + '*' + (d.rooms && d.rooms.length > 1 ? ' · Rooms ' + d.room.no : '') + '\n' +
      'Total ' + inr(c.total) + ' (incl. GST)' + (c.buy ? ' + ' + inr(c.buy) + ' purchased for you = ' + inr(c.grand) : '') + ' · ' + (paid ? 'Paid in full ✅' : c.due > 0 ? 'Balance due ' + inr(c.due) : 'To be refunded ' + inr(-c.due)) + '\n' +
      (opt.link && d.url ? d.url + '\n' : '') +
      (opt.link ? (d.laundry || []).map(function (l) { return 'Laundry bill ' + l.tag + ' (already in the total): ' + l.url + '\n'; }).join('') : '') +
      (m && m.earned ? '\n⭐ As our ' + m.level + ' member, you earned ' + m.earned + ' points on this stay' + (m.balance != null ? '. Your balance is now ' + grp(String(m.balance)) + ' points' : '') + '.\n' : '') +
      '\n⭐ If you enjoyed your stay, a short Google review helps other devotees find us: ' + HOTEL.review + '\n' +
      '\nWhenever the Dham calls you back, we will be happy to welcome you again.\n\n' +
      'With warm regards,\nTeam Nikadi Guest House\n' + HOTEL.phone;
  }

  root.NikadiBill = { buyName: buyName, laundryHTML: laundryHTML, noShowHTML: noShowHTML, confirmHTML: confirmHTML, receiptHTML: receiptHTML, receiptCompute: receiptCompute, receiptWhatsApp: receiptWhatsApp, billHTML: billHTML, billEmail: billEmail, billEmailSubject: billEmailSubject, greetName: greetName, TITLES: TITLES, billWhatsApp: billWhatsApp, compute: compute, words: words, inr: inr, HOTEL: HOTEL, ROOM_HSN: ROOM_HSN, ROOM_GST: ROOM_GST };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.NikadiBill;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
