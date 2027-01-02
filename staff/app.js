/* Nikadi Staff — phone app for reception and staff.
   Rooms board · check-in · items to rooms · bills and payments · check-out · cleaning · stock · team. */
(function () {
  /* No zooming: iPhone Safari ignores user-scalable=no, so block pinch here (fast taps are handled by touch-action in staff.css) */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  var demo = NIKADI.demo;
  var TK = demo ? 'nk-staff-demo-token' : 'nk-staff-token', MK = demo ? 'nk-staff-demo-me' : 'nk-staff-me';
  var S = { token: nkStore(TK), me: null, st: null, tab: 'rooms', addRoom: null, addItem: null, loading: false };
  try { S.me = JSON.parse(nkStore(MK) || 'null'); } catch (e) {}
  var app = document.getElementById('app');

  var ERR = {
    busy_retry: 'The Sheet was just changed. Please try again.',
    hk_checklist: 'Tick every line of the checklist first.',
    changelog_unavailable: 'The change log starts when the app moves to the new fast server.',
    comp_host: 'Pick whose guest this is.', bought_what: 'Write what you purchased.', coupon_day: 'Pick a day.', coupon_before: 'That day is before the guest checked in.', coupon_ekadashi: 'This is Ekadashi: our coupon service is off that day.', coupon_price: 'Write the price of this coupon.', coupon_none: 'Add at least one coupon.', cloth_empty: 'Add at least one piece.', cloth_room: 'Tap the room, or write the guest\'s name.', cloth_whose: 'Write whose clothes these are.', cloth_no_room: 'This list has no room, so it cannot go on a bill.', cloth_billed: 'This is already on the guest\'s bill.', nothing_to_explain: 'There is no difference left to explain.', laundry_where: 'Choose what happened to the missing pieces.', hold_name: 'Write who the room is held for.', hold_details: 'This room is on hold. Fill in the guest\'s details first.',
    no_charge: 'This was already taken back or removed.', comp_no_money: 'This is a free stay. No money is taken.', wa_no_consent: 'The guest has not agreed to WhatsApp messages. Ask them first.', wa_paused: 'Automatic WhatsApp is off. Use “WhatsApp to send” (owner / manager) to send it by hand.', wa_opted_out: 'This guest replied STOP, so we cannot send WhatsApp messages to them.', linen_not_empty: 'This item still has pieces counted (in store, rooms or laundry). Set its counts to 0 first, or untick “In use” to hide it.', laundry_paid: 'This list is already paid, so it cannot be deleted. Change the counts instead.', laundry_empty: 'Write how many of at least one item.', laundry_approved: 'This was already approved. A manager can change it.', laundry_return_open: 'There is already a return waiting to be checked.', laundry_not_out: 'This list has not been given to the laundry yet.', laundry_no_return: 'Nothing to check.', nothing_to_pay: 'Nothing to pay.', comp_has_advance: 'Money was already received for this booking. Refund it first, then make it a free stay.',
    bill_no_required: 'Write the invoice number.',
    old_record: 'This record is more than a few months old and is kept in the archive Sheet. It can be viewed but not changed.',
    drive_unavailable: 'Google Drive is not connected here.',
    too_big: 'This bill is too long to save.',
    id_full: 'There is no free box left in that room.',
    split_bad: 'Write both amounts: how much cash and how much UPI.',
    cash_pot: 'Choose which cash was used: Reception cash or Office cash.', cash_shop: 'Choose what we paid the shop from, or “Not paid yet”.', shop_name: 'Write which shop we owe.', owe_over: 'That is more than we owe them.', cash_managers: 'Only managers can collect or move the cash, and only from another manager.', cash_two: 'The person who gives and the person who collects must be two different managers.',
    cash_start: 'First write how much cash is in Reception and in the Office now.', cash_short: 'That is more than the cash that is there. Check the amount.', cash_note: 'Write where the money went.',
    director_not_shown: 'Directors are not shown on the website.', job_not_shown: 'Only managers, reception and housekeeping can be shown on the website.', category_required: 'Choose what kind of expense it is.', date_future: 'The date can\'t be in the future.', bad_photo: 'That photo could not be uploaded. Try another photo.', photos_unavailable: 'Photo upload is not set up yet. Save without the photo for now.', not_found: 'That entry was not found. Refresh and try again.',
    wa_not_connected: 'WhatsApp is not connected yet (Settings → WhatsApp).', bad_phone_id: 'The phone number ID should be only digits.', bad_token: 'That access token looks too short. Copy the whole token.',
    bill_locked: 'This guest has checked out. Only a manager or the owner can change the bill now.', checkout_future: 'The check-out date can\'t be in the future for a guest who already left.',
    pdf_tools_failed: 'Could not make the PDF. Check the internet connection and try again.', bad_pdf: 'The PDF could not be sent. Please try again.', bad_title: 'Choose Mr., Ms., Mrs., Dr. or Name only.',
    invalid_gstin: 'That GST number does not look right (15 characters, like 19ABCDE1234F1Z5).', gst_typo: 'One character in this GST number is wrong. Check it again with the guest.', gst_bad_key: 'That key does not look right. Copy the whole key again.', invalid_email: 'That email address does not look right.', not_checked_out: 'The guest has not checked out yet.',
    no_bill: 'Bill not found.', email_unavailable: 'Email is not set up yet.',
    wrong_pin: 'Wrong PIN. Please try again.', too_many_attempts: 'Too many wrong PINs. Wait 15 minutes and try again.',
    not_logged_in: 'Please log in again.', session_expired: 'Please log in again.', not_allowed: 'Only reception or the owner can do this.',
    room_occupied: 'This room already has a guest.', room_not_clean: 'This room has not been cleaned yet. Mark it as cleaned first.',
    room_not_occupied: 'There is no guest in this room.', name_required: 'Please enter a name.', max_guests: 'A room takes 1 to 3 guests. For 4 or more, use two rooms.',
    bad_dates: 'The check-out date must be after the check-in date.', rate_required: 'Please enter the rate per night.', invalid_amount: 'Please enter an amount in rupees.',
    method_required: 'Choose how they paid: Cash, UPI or Card.', invalid_phone: 'Please check the phone number and its country code (+91 for India).', bad_qty: 'Please check the quantity.',
    bad_nights: 'Please check the number of nights.', not_in_house: 'This guest has already checked out.', bad_pin: 'The PIN must be 4 to 6 digits.', bad_aadhaar: 'The Aadhaar number must have 12 digits.', bad_pan: 'The PAN looks wrong. It has 10 letters and digits, like ABCDE1234F.', bad_ifsc: 'The IFSC looks wrong. It has 11 letters and digits, like SBIN0001234.', bad_account: 'Please check the account number.', id_taken: 'That employee ID is already used by someone else.', bad_kind: 'Please choose which document this is.', pin_easy: 'That PIN is too easy to guess. Please choose another one, not a repeat or a run like 1111 or 1234.', pin_short: 'The Owner and Manager need a 6 digit PIN, because they can see the money and accounts.',
    pin_taken: 'Someone else already uses this PIN. Choose another.', name_taken: 'That name is already used.', last_owner: 'There must always be at least one active Owner.',
    no_item: 'This item is not available.', more_than_in_room: 'That is more than the app shows in the room. If the room really has more, use Count the room first.', wa_consent_needed: 'The guest has to agree to WhatsApp messages (booking, updates, bill, review) before we can take the booking.', not_enough_reuse: 'There are not that many kept for reuse. Take it from the clean store instead.', bad_item: 'Pillows, blankets and mattresses are not washed, so they always go back to the clean store.', not_tracked: 'Stock is not counted for this item.', bad_status: 'The room status has changed. Pull to refresh.',
    network: 'No internet connection. Please try again.', server_error: 'Something went wrong. Please try again.',
    not_setup: 'The staff app is not connected to the Google Sheet yet.',
    room_booked: 'A room you chose is already booked or occupied on those dates. Check the calendar and pick a free room.',
    phone_required: 'Please enter the guest\'s phone number.', wa_window_closed: 'More than 24 hours since the guest last wrote, so WhatsApp does not allow a free message. Call the guest instead.', wa_send_failed: 'The WhatsApp message could not be sent. Try again.', message_required: 'Write a message first.', no_pdf: 'The bill PDF is not ready yet. Try again in a moment.', same_amount: 'That is already the amount.', wa_not_connected: 'WhatsApp is not connected.', bad_guests: 'Please check the number of guests.',
    pick_rooms: 'Choose which room numbers this booking gets.', advance_required: 'Enter the amount received. A booking is confirmed only after money is received.',
    bad_discount: 'Please check the discount: a percentage up to 100, or an amount in rupees.', merge_money: 'Money is recorded on this booking, so it cannot simply vanish. Open the payment first, or cancel this booking and refund it.',
    ref_used: 'This payment number is already recorded for another guest. Please check the bank account. If one payment covers both bookings, tap the button again.', sold_out: 'No room of this type is free for all these nights.',
    ref_required: 'Enter the UPI or bank transaction reference number.', booking_closed: 'This booking is already closed.', not_cancelled: 'This booking is not cancelled.', close_kind: 'Choose who cancelled.', close_date: 'The date cannot be in the future, or before the booking was made.', not_confirmed_ns: 'This booking was never confirmed, so it cannot be a no-show.', stay_over: 'The booked dates are over, so this booking cannot be opened again. Make a new booking instead.', no_booking: 'Booking not found.',
    not_arrival_day: 'A booking can be marked as no-show only on or after its check-in date.',
    reason_required: 'Please write the reason. The manager sees it.', refund_too_much: 'That is more than the guest has paid.',
    nothing_chosen: 'Choose how many first.', mat_nights: 'That is more nights than the guest is staying. Extend the stay first.', list_empty: 'Keep at least one line in each list.', name_locked: 'The app uses this item by its name (free water, kits, late check-out…), so it cannot be renamed or removed. You can change its price and stock.', no_payment: 'This payment cannot be changed.', no_request: 'Request not found.', request_done: 'Someone already decided this request.',
    refund_from_room: 'The guest has checked in: refund from their room bill instead.',
    not_checked_in: 'This booking is not checked in.', undo_some_left: 'One of this booking\'s rooms has already checked out, so the check-in can no longer be reversed.',
    undo_has_money: 'Money has been taken in the room. Correct or refund that payment first, then reverse the check-in.', undo_has_items: 'Something is on the room\'s bill. Remove those items first, then reverse the check-in.',
    not_checked_out: 'This guest is not checked out.', undo_too_late: 'It is more than 7 days since the check-out.', room_taken: 'Another guest is already in this room. Move one of them to another room first.',
    room_booked: 'This room is booked for another guest in those dates. Choose an earlier leaving date or move the booking first.', bad_checkout_date: 'The leaving date cannot be in the past.', no_room: 'This room no longer exists.',
    ask_manager_nights: 'Charging fewer nights than the guest stayed needs a manager. Ask the manager or owner to check this guest out.',
    shift_pending: 'This guest was due to shift to another room before today. On the room page tap “Shift now” if they moved, or “Cancel the shift”, then check out.', shift_date: 'Pick a night of this stay for the shift.', shift_before: 'The guest already shifted once. Pick that day or a later one.', same_room: 'The guest is already in this room. Pick another room.', no_shift: 'No room shift is planned.', shift_early: 'The shift is planned for a later day.',
    too_early: 'This booking starts on a later date. If the guest came early, edit the booking dates first.', too_many_requests: 'Too many requests. Try again later.'
  };
  if ('serviceWorker' in navigator) { var hadSw = !!navigator.serviceWorker.controller, swReloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (!hadSw || swReloaded) return; swReloaded = true;
      (function go() { if (window.NikadiID && NikadiID.busy()) return setTimeout(go, 3000); location.reload(); })(); }); } // never reload while an ID photo is being taken
    // show a new version straight away
  function errText(c) { c = c && c.message || c; return ERR[c] || (/pdf|canvas|html2canvas/i.test(String(c)) ? ERR.pdf_tools_failed : ERR.server_error); }

  /* send less data: the server answers "same" when nothing changed since our last copy */
  var SAME = {}, SAME_ACT = { deskState: 1, deskCalendar: 1, deskBookings: 1, deskWaChats: 1 };
  function api(action, data) {
    var body = Object.assign({ action: action, token: S.token }, data || {});
    var ckey = SAME_ACT[action] ? action + JSON.stringify(data || {}) : '';
    if (ckey) { if (SAME[ckey] && SAME[ckey].tok === S.token) body.since = SAME[ckey].h; else delete SAME[ckey]; }
    var p;
    if (demo) p = window.nikadiStaffDemo(action, body);
    else if (!NIKADI_API_URL) p = Promise.reject('not_setup');
    else p = fetch(NIKADI_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); }, function () { throw 'network'; })
      .then(function (j) { if (!j || !j.ok) throw (j && j.error) || 'server_error'; return j; });
    if (!demo && ckey) p = p.then(function (j) {
      if (j.same && SAME[ckey]) { var c = SAME[ckey].j; if (j.now) c.now = j.now; return c; } // nothing changed: keep our copy (same object)
      if (j.same) return api(action, data); // lost our copy: ask again in full
      if (j.h) SAME[ckey] = { h: j.h, j: j, tok: S.token }; return j;
    });
    return p.catch(function (e) {
      e = typeof e === 'string' ? e : 'server_error';
      if ((e === 'not_logged_in' || e === 'session_expired') && action !== 'deskLogin') { logout(true); }
      throw e;
    });
  }

  /* ---------- helpers ---------- */
  var esc = nkEsc, inr = nkInr;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  /* Holidays and festivals from /calendar.js (the same list as the website calendar) */
  var HKIND = { f: 'h-f', in: 'h-in', wb: 'h-in', x: 'h-x' }, HLBL = { f: 'Mayapur festival', in: 'National holiday', wb: 'West Bengal holiday', x: 'International' };
  function hols(d) { return (window.NK_CAL || []).filter(function (x) { return x.d <= d && d <= (x.e || x.d); }); }
  function holsIn(a, b) { return (window.NK_CAL || []).filter(function (x) { return x.d < b && (x.e || x.d) >= a; }); }
  function holDot(d) { var h = hols(d); return h.length ? '<em class="hdot ' + HKIND[h[0].c[0]] + '" title="' + esc(h.map(function (x) { return x.n; }).join(' · ')) + '"></em>' : ''; }
  function isGP(d) { var g = window.NK_GP; return !!g && d >= g.from && d <= g.to; }
  /* festival days: the whole date square gets a light see-through wash in the colour of what falls on it (two to four colours side by side when several
     things share a day). Pointing at the square lists everything on that day. */
  var DAYC = { gp: ['255,150,190', 'Gaura Purnima festival'], f: ['217,173,85', 'Mayapur festival'], in: ['243,163,95', 'Indian holiday'], x: ['150,225,175', 'International'] };
  function dayKinds(d) { var k = [], h = hols(d); if (isGP(d)) k.push('gp'); h.forEach(function (x) { x.c.forEach(function (c) { c = c === 'wb' ? 'in' : c; if (k.indexOf(c) < 0) k.push(c); }); }); return k; }
  function dayWash(d) { var k = dayKinds(d); if (!k.length) return '';
    var n = k.length, g = k.map(function (c, i) { return 'rgba(' + DAYC[c][0] + ',var(--ha,.2)) ' + Math.round(i / n * 100) + '% ' + Math.round((i + 1) / n * 100) + '%'; }).join(',');
    return '--hg:' + DAYC[k[0]][0] + ';--hg2:' + DAYC[k[n - 1]][0] + ';background-image:linear-gradient(115deg,' + g + ')'; }
  function dayTip(d) { var k = dayKinds(d), h = hols(d), L = []; if (!k.length) return '';
    L.push(dLong(d)); if (isFS(d)) L.push('• Friday / Saturday (busy night)'); if (isGP(d)) L.push('• Gaura Purnima festival');
    h.forEach(function (x) { L.push('• ' + x.c.map(function (c) { return c === 'wb' ? 'West Bengal holiday' : DAYC[c][1]; }).join(' + ') + ': ' + x.n); });
    return L.join('\n'); }
  function isFS(d) { var w = new Date(d + 'T00:00:00Z').getUTCDay(); return w === 5 || w === 6; }
  function holTags(x) { return x.c.map(function (c) { return '<span class="htag ' + HKIND[c] + '">' + HLBL[c] + '</span>'; }).join('') + (x.big ? '<span class="htag h-busy">Busy · expect calls</span>' : ''); }
  function holBox(list, title) {
    if (!list.length) return '';
    return '<div class="holbox"><p class="kicker">' + title + '</p>' + list.map(function (x) {
      return '<div class="holrow"><div class="holtop"><b>' + esc(x.n) + '</b><span class="small">' + esc(dShort(x.d)) + (x.e ? ' to ' + esc(dShort(x.e)) : '') + '</span></div><div class="htags">' + holTags(x) + '</div><p class="small">' + esc(x.m) + '</p></div>';
    }).join('') + '</div>';
  }
  /* any check-in / check-out pair: show the holidays that fall in those dates under the fields */
  var HPAIRS = { 'q-in': 'q-out', 'f-in': 'f-out', 'b-in': 'b-out', 'o-in': 'o-out' };
  function holNote(inId) {
    var a = document.getElementById(inId), b = document.getElementById(HPAIRS[inId]); if (!a || !b || !a.value) return;
    var host = a.closest('.grid2') || a.parentNode, el = host.nextElementSibling && host.nextElementSibling.classList.contains('holnote') ? host.nextElementSibling : null;
    var to = b.value && b.value > a.value ? b.value : addDays(a.value, 1), list = holsIn(a.value, to);
    var fs = 0; for (var d = a.value; d < to; d = addDays(d, 1)) if (isFS(d)) fs++;
    var h = (list.length ? '<b>Holidays in these dates:</b> ' + list.map(function (x) { return '<span class="htag ' + HKIND[x.c[0]] + '">' + esc(x.n) + ' · ' + esc(dShort(x.d)) + '</span>'; }).join(' ') : '') +
      (fs ? '<span class="small">' + fs + (fs > 1 ? ' Friday/Saturday nights' : ' Friday/Saturday night') + ' in this stay</span>' : '');
    if (!h) { if (el) el.remove(); return; }
    h = h.replace(/&#39;/g, "'");
    if (!el) { el = document.createElement('div'); el.className = 'holnote'; host.parentNode.insertBefore(el, host.nextSibling); }
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  function holScan() { Object.keys(HPAIRS).forEach(function (k) { if (document.getElementById(k)) holNote(k); }); }
  document.addEventListener('input', function (e) { var id = e.target && e.target.id; if (HPAIRS[id]) holNote(id); else for (var k in HPAIRS) if (HPAIRS[k] === id) holNote(k); });
  document.addEventListener('change', function (e) { var id = e.target && e.target.id; if (HPAIRS[id]) holNote(id); else for (var k in HPAIRS) if (HPAIRS[k] === id) holNote(k); });
  new MutationObserver(function () { clearTimeout(holScan.t); holScan.t = setTimeout(holScan, 60); }).observe(document.documentElement, { childList: true, subtree: true });
  function wd(ymd) { return WD[new Date(String(ymd).slice(0, 10) + 'T00:00:00Z').getUTCDay()]; }
  function dLong(ymd) { return ymd ? wd(ymd) + ' ' + dShort(ymd) : ''; }
  function isDesk() { return window.matchMedia('(min-width: 1000px)').matches; }
  function refField(id) { return field('Transaction / reference no. (UPI, card or bank)', '<input class="input" id="' + id + '" maxlength="40" autocomplete="off" placeholder="Needed for UPI and bank transfer">'); }
  /* Paid by: cash, UPI, bank, card, or cash and UPI together. With both, two boxes appear and the amount is their sum. */
  var BOTH = 'Cash + UPI';
  function paySeg(def) {
    return seg('method', S.st.methods.concat(BOTH), def) + '</div><div class="split" hidden><div class="two">' + field('Cash (₹)', '<input class="input" data-sp="Cash" inputmode="numeric" autocomplete="off">') + field('UPI (₹)', '<input class="input" data-sp="UPI" inputmode="numeric" autocomplete="off">') + '</div><p class="small" data-spt></p>';
  }
  function wirePay(body, amtSel) { // call after wireSegs
    var sg = $('[data-seg="method"]', body), box = $('.split', body), A = $(amtSel, body), c = $('[data-sp="Cash"]', body), u = $('[data-sp="UPI"]', body), want = 0, own = false;
    function n(i) { return Number(i.value.replace(/\D/g, '')) || 0; }
    function put(v) { A.value = v || ''; A.dispatchEvent(new Event('input')); }
    function both() { return segVal(body, 'method') === BOTH; }
    function draw() { var t = n(c) + n(u); put(t); $('[data-spt]', body).textContent = t ? 'Together ' + inr(t) + (want && t < want ? ' · ' + inr(want - t) + ' left' : want && t > want ? ' · ' + inr(t - want) + ' more than before' : '') : 'Write how much was cash and how much was UPI.'; }
    sg.addEventListener('click', function () {
      var on = both(); if (on === !box.hidden) return; box.hidden = !on; A.readOnly = on;
      if (on) { want = n(A); own = false; c.value = ''; u.value = ''; draw(); c.focus(); } else put(want);
    });
    c.oninput = function () { if (!own) u.value = want > n(c) && n(c) ? want - n(c) : ''; draw(); }; // the UPI box fills with the rest until someone writes in it
    u.oninput = function () { own = true; draw(); };
  }
  function payArgs(body, refSel) { // what goes to the server
    var m = segVal(body, 'method'), ref = $(refSel, body).value; if (m !== BOTH) return { method: m, ref: ref };
    return { method: 'Cash', ref: ref, split: ['Cash', 'UPI'].map(function (k) { return { method: k, amount: Number($('[data-sp="' + k + '"]', body).value.replace(/\D/g, '')) || 0, ref: k === 'UPI' ? ref : '' }; }) };
  }
  function dShort(ymd) { if (!ymd) return ''; var p = String(ymd).slice(0, 10).split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1]; }
  function tShort(st) {
    if (!st) return ''; var t = String(st).slice(11, 16).split(':'), h = +t[0];
    var day = String(st).slice(0, 10) === (S.st && S.st.today) ? 'Today' : dShort(st);
    return day + ', ' + ((h % 12) || 12) + ':' + t[1] + (h < 12 ? ' AM' : ' PM');
  }
  function addDays(ymd, n) { var p = ymd.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }
  function nights(a, b) { var x = Date.parse(a + 'T00:00:00Z'), y = Date.parse(b + 'T00:00:00Z'); return Math.round((y - x) / 864e5); }
  /* Who can see what: the Owner chooses the pages each role gets (Settings). Before the first refresh the old rules apply. */
  function can(a) {
    if (!S.me) return false; if (S.me.role === 'Owner') return true;
    if (S.me.perm) return S.me.perm.indexOf(a) >= 0;
    var r = S.me.role, desk = r === 'Manager' || r === 'Receptionist' || r === 'Director';
    if (a === 'approve' || a === 'admin') return r === 'Manager' || r === 'Director';
    if (r === 'Laundry') return a === 'laundry';
    if (desk) return ['reports', 'attendance', 'employees', 'changelog'].indexOf(a) < 0 || r === 'Director' && a !== 'employees';
    return ['rooms', 'guest', 'inroom', 'calendar', 'housekeeping', 'add', 'stock', 'laundry'].indexOf(a) >= 0;
  }
  function mgr() { return can('money'); } // sees prices and money
  function approver() { return can('approve'); }
  function rcp() { return S.me && S.me.role === 'Receptionist'; }
  function reasonField(id, ph) { return field(rcp() ? 'Reason for the manager' : 'Reason', '<input class="input" id="' + id + '" maxlength="200" placeholder="' + esc(ph || 'Why is this needed?') + '">', true); }
  function approvalNote() { return rcp() ? '<div class="note gold"><b>Needs approval</b>Money already recorded can only be changed by a manager. This will be sent to the manager, and it happens once they approve it.</div>' : ''; }
  function goLabel(txt) { return rcp() ? 'Send for approval' : txt; }
  function owner() { return S.me && S.me.role === 'Owner'; }
  function kind(r) { return r.status === 'Needs cleaning' ? 'dirty' : r.status === 'Occupied' ? (r.stay && r.stay.leavesToday ? 'out' : 'occ') : r.arriving || r.shiftIn ? 'arr' : 'ready'; }
  var KLABEL = { ready: 'Ready', occ: 'Occupied', out: 'Leaves today', dirty: 'Needs cleaning', arr: 'Arriving today' };
  function roomOf(n) { return (S.st.rooms || []).filter(function (r) { return Number(r.room) === Number(n); })[0]; }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast fade'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function busy(btn, on) { if (btn) { btn.classList.toggle('busy', on); btn.disabled = on; } }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }
  function vibrate() { try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} }

  /* ---------- install as a phone app (Android: one tap; iPhone: Safari → Share → Add to Home Screen) ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; $$('[data-install]').forEach(installUi); });
  window.addEventListener('appinstalled', function () { deferredInstall = null; toast('Nikadi Staff is installed'); $$('[data-install]').forEach(installUi); });
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function installUi(el) {
    if (!el) return;
    if (standalone()) { el.innerHTML = ''; return; }
    if (deferredInstall) {
      el.innerHTML = '<button type="button" class="btn btn-line install-btn">' + ICON_DL + 'Install the app</button>';
      $('button', el).onclick = function () { var p = deferredInstall; deferredInstall = null; p.prompt(); p.userChoice.then(function () { installUi(el); }); };
    } else if (isIOS()) {
      var safari = /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
      el.innerHTML = '<div class="install-ios"><b>Install on iPhone</b>' + (safari ? 'Tap the <span class="ios-share" aria-label="Share">' + ICON_SHARE + '</span> Share button below, then <b>Add to Home Screen</b>.' : 'Open this page in <b>Safari</b>, tap Share, then <b>Add to Home Screen</b>.') + '</div>';
    } else el.innerHTML = '';
  }
  var ICON_DL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';

  /* ---------- login ---------- */
  /* Location + device, sent with log-in and log-out (attendance for reception and managers). */
  function deviceName() {
    var u = navigator.userAgent || '', os = /Windows/.test(u) ? 'Windows PC' : /Mac OS X/.test(u) && !/Mobile|iPhone|iPad/.test(u) ? 'Mac' : /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Linux/.test(u) ? 'Linux PC' : 'Device';
    var br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox\//.test(u) ? 'Firefox' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'browser';
    var app = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches ? ' (installed app)' : '';
    return os + ' · ' + br + app;
  }
  function getLoc(ms) {
    return new Promise(function (ok) {
      if (!navigator.geolocation) return ok({ locErr: 'unavailable' });
      var done = false, t = setTimeout(function () { if (!done) { done = true; ok({ locErr: 'timeout' }); } }, ms || 10000);
      navigator.geolocation.getCurrentPosition(function (p) {
        if (done) return; done = true; clearTimeout(t);
        ok({ loc: { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy } });
      }, function (e) { if (done) return; done = true; clearTimeout(t); ok({ locErr: e && e.code === 1 ? 'denied' : e && e.code === 3 ? 'timeout' : 'unavailable' }); },
      { enableHighAccuracy: true, timeout: (ms || 10000) - 500, maximumAge: 0 });
    });
  }
  /* Wi-Fi attendance: each time the app is opened (and every 10 min while it is on screen) it tells the server
     which internet connection it is on. On the guest house Wi-Fi that counts as being at work. */
  function publicIp() {
    if (demo) return Promise.resolve('203.0.113.7'); // demo: pretend to be on the guest house Wi-Fi
    function get(u, json) {
      return new Promise(function (ok, bad) {
        var t = setTimeout(function () { bad('timeout'); }, 6000);
        fetch(u, { cache: 'no-store' }).then(function (r) { return json ? r.json() : r.text(); }).then(function (v) { clearTimeout(t); ok(String(json ? v.ip : v).trim()); }, function (e) { clearTimeout(t); bad(e); });
      });
    }
    return get('https://api.ipify.org?format=json', true).catch(function () { return get('https://ipv4.icanhazip.com/', false); });
  }
  /* "still open" signal every minute (the owner sees live if the app is open on the guest house PC) */
  /* the phone's location goes with the signal (at most every 3 minutes) so the owner sees who is within 50 m of the guest house */
  var lastLoc = null, lastLocAt = 0;
  function beat() {
    if (!S.token || !S.me) return;
    function send() { api('deskBeat', { device: deviceName(), wifi: !!S.atHouse, shown: document.visibilityState === 'visible', loc: lastLoc }).catch(function () {}); }
    if (S.atHouse || document.visibilityState !== 'visible' || Date.now() - lastLocAt < 170000 || !navigator.geolocation) return send();
    lastLocAt = Date.now(); getLoc(9000).then(function (r) { if (r.loc) lastLoc = r.loc; send(); });
  }
  setInterval(beat, 60000);
  var lastPing = 0;
  function ping(force) {
    if (!S.token || !S.me || S.me.role === 'Owner' || document.visibilityState === 'hidden') return;
    if (!force && Date.now() - lastPing < 120000) return;
    lastPing = Date.now();
    publicIp().then(function (ip) { return api('deskPresence', { ip: ip, device: deviceName() }); }).then(function (r) { var was = S.atHouse; S.atHouse = !!(r && r.atHouse); if (S.atHouse !== was) beat(); }, function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ping(); });
  window.addEventListener('focus', function () { ping(); });
  setInterval(function () { ping(true); }, 600000);
  function renderLogin(msg) {
    closeAllSheets();
    var pin = '';
    app.innerHTML = (demo ? '<div class="demo-flag">Demo mode · sample data · PINs 1111 owner · 2222 reception · 3333 staff · 7777 laundry</div>' : '') + (typeof NIKADI_TEST_DB !== 'undefined' && NIKADI_TEST_DB ? '<div class="demo-flag test-db">Test copy on the new fast server · not real</div>' : '') +
      '<div class="login"><div class="brand"><img class="brand-logo big" src="../img/brand/logo-light.png" alt="Nikadi Guest House"><span>Staff</span></div>' +
      '<p class="sub" id="lp">' + esc(msg || 'Enter your PIN') + '</p><div class="dots" id="dots"></div>' +
      '<div class="pad3" id="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="' + n + '">' + n + '</button>'; }).join('') +
      '<button type="button" class="ghost" data-k="c">Clear</button><button type="button" data-k="0">0</button><button type="button" class="ghost" data-k="go">Enter</button></div>' +
      (!demo && !NIKADI_API_URL ? '<div class="note" style="max-width:340px"><b>Not connected yet</b><span>The staff app needs its Google Sheet. Until then you can <a href="?demo=1">try the demo</a>.</span></div>' : '') +
      '<div data-install></div>' +
      (demo ? '<p class="small"><a href="./">Leave demo</a> · <button type="button" class="refresh" id="reset">Reset demo data</button></p>' : '') + '</div>';
    function dots() { $('#dots').innerHTML = pin.split('').map(function () { return '<i class="on"></i>'; }).join('') + (pin.length < 4 ? new Array(5 - pin.length).join('<i></i>') : ''); }
    dots();
    var going = false;
    function go() {
      if (pin.length < 4 || going) return;
      going = true;
      $('#lp').textContent = 'Checking…';
      api('deskLogin', { pin: pin, device: deviceName() }).then(function (r) {
        S.token = r.token; S.me = r.me; nkStore(TK, r.token); nkStore(MK, JSON.stringify(r.me)); S.tab = 'rooms'; start();
        if (r.me.role !== 'Owner') { var tk = r.token; publicIp().then(function (ip) { return api('deskPresence', { token: tk, ip: ip, device: deviceName(), ev: 'login' }); }).catch(function () {}); }
      }, function (e) { going = false; pin = ''; dots(); $('#lp').textContent = errText(e); var d = $('#dots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); vibrate(); });
    }
    $('#pad').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.dataset.k;
      if (k === 'c') pin = ''; else if (k === 'go') return go(); else if (pin.length < 6) pin += k;
      dots(); if (pin.length === 6) go();
    });
    document.onkeydown = function (e) {
      if (S.token) return;
      if (/^\d$/.test(e.key) && pin.length < 6) { pin += e.key; dots(); if (pin.length === 6) go(); }
      else if (e.key === 'Backspace') { pin = pin.slice(0, -1); dots(); }
      else if (e.key === 'Enter') go();
    };
    installUi($('[data-install]'));
    var rs = $('#reset'); if (rs) rs.onclick = function () { window.nikadiStaffDemoReset(); toast('Demo data reset'); };
  }

  function logout(expired) {
    if (!expired && S.token) {
      var tk = S.token, who = S.me;
      (who && who.role !== 'Owner' ? publicIp().then(function (ip) { return api('deskPresence', { token: tk, ip: ip, device: deviceName(), ev: 'logout' }); }).catch(function () {}) : Promise.resolve())
        .then(function () { return api('deskLogout', { token: tk }); }).catch(function () {});
    }
    S.token = null; S.me = null; S.st = null; nkStore(TK, null); nkStore(MK, null);
    renderLogin(expired ? 'Please log in again' : 'Logged out');
  }

  /* ---------- shell: side menu on computers, tabs at the bottom on phones ---------- */
  var ICON = {
    photos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/></svg>',
    regs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3.5h6v2.5H9zM8.5 10h7M8.5 13.5h7M8.5 17h4"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
    changelog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16M4 10h10M4 15h12M4 20h8"/><circle cx="19" cy="17" r="3"/><path d="M19 15.6V17l1 .8"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 8.6c.2-.6.6-.7.9-.7h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.6 1.2 1.6 2.2 2.8 2.8l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.7-.7.9-.9.4-2.6.4-4.7-1.4-2-1.8-2.7-3.6-2.6-4.8z"/></svg>',
    idcopy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8.5" cy="11" r="2.2"/><path d="M5 16.5c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M14.5 10h4.5M14.5 13.5h3.5"/></svg>',
    expenses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/><path d="M7 6V4h10v2"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
    commission: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M17 7v6M14.5 9.5h3.2a1.3 1.3 0 0 1 0 2.6H16"/></svg>',
    housekeeping: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 3h6v4H9z"/><path d="M7 7h10l-1 14H8z"/><path d="M10 11h4M10 15h4"/></svg>',
    employees: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.3"/><path d="M5.8 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/></svg>',
    attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    bills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 7.5h6M9 11h6M9 14.5h4"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>',
    rooms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7 13.5h3M14 13.5h3M7 17h3"/></svg>',
    bookings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h12v18l-6-3.5L6 21V3z"/><path d="M9.5 8.5h5M9.5 12h5"/></svg>',
    add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
    laundry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M4 7h16"/><circle cx="12" cy="14" r="4.5"/><path d="M9.2 14.6c1-.9 1.9-.9 2.8 0s1.9.9 2.8 0"/><circle cx="7" cy="4.8" r=".5" fill="currentColor"/></svg>',
    stock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg>',
    approvals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 11l2.5 2.5L16 9"/><path d="M12 21s-7-3.5-7-9.5V5l7-2.5L19 5v6.5C19 17.5 12 21 12 21z"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/><path d="M15 6l3-2 3 2"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };
  var NAMES = { photos: 'Photos', regs: 'Registrations', help: 'Help', changelog: 'Change log', today: 'Today', rooms: 'Rooms', calendar: 'Calendar', bookings: 'Bookings', add: 'Add item', stock: 'Stock', settings: 'Settings', approvals: 'Approvals', more: 'More', reports: 'Sales', bills: 'Bills', attendance: 'Attendance', employees: 'Employees', housekeeping: 'Housekeeping', cash: 'Cash', expenses: 'Expenses', commission: 'Commission', idcopy: 'ID copies', whatsapp: 'WhatsApp', laundry: 'Laundry' };
  function navFor(desk) {
    if (S.me && S.me.perm) { // Who can see what
      var any = ['today', 'rooms', 'housekeeping', 'calendar', 'bookings', 'whatsapp', 'regs', 'photos', 'bills', 'idcopy', 'cash', 'expenses', 'commission', 'approvals', 'add', 'stock', 'laundry', 'reports', 'attendance', 'employees', 'changelog']
        .filter(function (t) { return t === 'approvals' ? can('approve') || can('money') : t === 'cash' ? can('money') : can(t); }).concat(owner() ? ['settings'] : []);
      if (!any.length) return ['rooms'];
      if (desk) return any;
      var front = ['today', 'rooms', 'calendar', 'bookings'].filter(function (t) { return any.indexOf(t) >= 0; });
      if (front.length >= 2 && (can('today') || can('bookings'))) return front.concat(any.length > front.length ? ['more'] : []);
      var five = any.slice(0, 5); return any.length > 5 ? any.slice(0, 4).concat(['more']) : five;
    }
    if (S.me && S.me.role === 'Laundry') return ['laundry'];
    if (!mgr()) return desk ? ['rooms', 'housekeeping', 'add', 'stock', 'laundry', 'calendar'] : ['rooms', 'housekeeping', 'add', 'stock', 'calendar'];
    if (desk) return ['today', 'rooms', 'housekeeping', 'calendar', 'bookings', 'whatsapp', 'regs', 'photos', 'bills', 'idcopy', 'cash', 'expenses', 'commission', 'approvals', 'add', 'stock', 'laundry'].concat(owner() ? ['reports', 'attendance', 'employees', 'changelog', 'settings'] : []);
    return ['today', 'rooms', 'calendar', 'bookings', 'more'];
  }
  function navName(t) { return t === 'approvals' && rcp() ? 'My requests' : NAMES[t]; }
  function badge(t) {
    if (!S.st) return '';
    var n = t === 'bookings' ? S.st.pending : t === 'stock' ? (S.st.toBuy || []).length : t === 'today' ? (S.st.arrivals || []).length
      : t === 'approvals' ? (S.st.approvals || S.st.myRequests || 0) : t === 'whatsapp' ? (S.st.waNew || 0) : t === 'laundry' ? (S.st.laundryNew || 0) : t === 'regs' ? (S.st.regNew || 0) : t === 'more' ? (S.st.approvals || S.st.myRequests || 0) + (S.st.waNew || 0) + (S.st.laundryNew || 0) + (S.st.regNew || 0) : 0;
    return n ? '<em class="badge">' + n + '</em>' : '';
  }
  function nav() {
    waSide();
    var side = $('#side-nav'), tabs = $('#tabs');
    if (side) side.innerHTML = navFor(true).map(function (t) { return '<button type="button" class="side-item" data-tab="' + t + '" aria-current="' + (S.tab === t) + '">' + ICON[t] + '<span>' + navName(t) + '</span>' + badge(t) + '</button>'; }).join('');
    if (tabs) { var list = navFor(false); tabs.className = 'tabs t' + list.length; tabs.innerHTML = list.map(function (t) { return '<button class="tab" role="tab" type="button" data-tab="' + t + '" aria-selected="' + (S.tab === t) + '">' + ICON[t] + navName(t) + badge(t) + '</button>'; }).join(''); }
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { go(b.dataset.tab); }; });
  }
  function go(tab) {
    closeAllSheetsQuiet();
    S.tab = tab; if (tab === 'approvals') REQ = null; if (tab === 'reports') REP.data = null; if (tab === 'bills') { BILLS.view = 'bills'; BILLS.list = null; RCPT.list = null; } if (tab === 'attendance') ATT.data = null; if (tab === 'housekeeping') HK.data = null; if (tab === 'expenses') EXP.data = null; if (tab === 'cash') CSH.data = null; if (tab === 'commission') COM.data = null; if (tab === 'idcopy') { IDC.stay = null; IDC.list = null; } if (tab === 'whatsapp') WA.list = null; if (tab === 'regs') REGS.list = null; if (tab === 'changelog') CL.rows = null; if (tab === 'laundry') { LAU.data = null; LAU.cl = null; } nav(); render(); window.scrollTo(0, 0);
    if (tab === 'calendar' || tab === 'bookings') loadExtra();
  }

  /* Two roles: the role under the name is a button to switch (owner, 8 Dec 2026). */
  function roleChip() {
    if (!S.me || !S.me.two || S.me.two.length < 2) return esc(S.me ? S.me.role : '');
    return '<button type="button" class="role-sw" data-role-sw>' + esc(S.me.role) + ' <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg></button>';
  }
  var ROLE_SUB = { Owner: 'Everything', Director: 'What the owner allows', Manager: 'Front desk and approvals', Receptionist: 'Front desk, bookings, bills', Staff: 'Rooms, cleaning, stock', Laundry: 'Bedding and towels' };
  function openRoleSwitch() {
    var body = openSheet('Work as'), pick = null;
    function draw() {
      body.innerHTML = '<div style="display:grid;gap:12px">' + S.me.two.map(function (r) {
        var now = r === S.me.role;
        return '<button type="button" class="rs-opt" data-r="' + esc(r) + '" aria-pressed="' + (r === pick) + '"' + (now ? ' disabled' : '') + '><span><b>' + esc(r) + '</b><small>' + esc(ROLE_SUB[r] || '') + '</small></span>' + (now ? '<span class="rs-now">Now</span>' : '<i></i>') + '</button>';
      }).join('') + '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go"' + (pick ? '' : ' disabled') + '>' + (pick ? 'Switch to ' + esc(pick) : 'Choose a role') + '</button>' +
        (pick ? '<p class="small" style="text-align:center;margin:0">Tap once more to confirm</p>' : '') + '</div>';
      $$('[data-r]', body).forEach(function (b) { b.onclick = function () { pick = b.dataset.r; draw(); }; });
      $('#go', body).onclick = function () {
        if (!pick) return;
        submit(this, $('#err', body), 'deskRoleSwitch', { to: pick }, function (r) {
          S.me.role = r.role; S.me.perm = null; nkStore(MK, JSON.stringify(S.me)); closeAllSheetsQuiet(); S.st = null; S.tab = 'rooms';
          toast('Working as ' + r.role); start();
        });
      };
    }
    draw();
  }
  function start() {
    document.onkeydown = null;
    setTimeout(function () { ping(true); }, 800); // app opened: Wi-Fi check-in
    if (!S.st) S.tab = S.me && S.me.role === 'Laundry' ? 'laundry' : mgr() ? (isDesk() && can('today') ? 'today' : 'rooms') : 'rooms';
    app.innerHTML = '<div class="app-frame">' +
      '<aside class="side" aria-label="Menu"><a class="brand brand-row" href="./"><img class="brand-logo" src="../img/brand/lockup-light.png" alt="Nikadi Guest House"><span>Staff</span></a>' + (demo ? '<p class="side-demo">Demo · sample data</p>' : '') +
      '<button type="button" class="side-wa" id="side-wa" hidden></button><nav id="side-nav"></nav><div class="side-me"><div class="chip-me"><b>' + esc(S.me.name) + '</b>' + roleChip() + '</div><button class="iconbtn" id="help2" type="button">Help</button><button class="iconbtn" id="out2" type="button">Log out</button></div></aside>' +
      '<div class="shell">' + (demo ? '<div class="demo-flag">Demo mode · sample data on this device only</div>' : '') + (typeof NIKADI_TEST_DB !== 'undefined' && NIKADI_TEST_DB ? '<div class="demo-flag test-db">Test copy on the new fast server · changes here are NOT real · open with ?api=old to go back</div>' : '') +
      '<header class="bar pad"><a class="brand brand-row" href="./"><img class="brand-logo" src="../img/brand/lockup-light.png" alt="Nikadi Guest House"><span>Staff</span></a><div class="who"><div class="chip-me"><b>' + esc(S.me.name) + '</b>' + roleChip() + '</div>' +
      '<button class="iconbtn" id="out" type="button">Log out</button><button class="iconbtn" id="help1" type="button">Help</button></div></header>' +
      '<main class="pad view" id="view"><div class="loading">Loading…</div></main>' +
      '<nav class="tabs" id="tabs" role="tablist"></nav></div></div>';
    $('#out').onclick = $('#out2').onclick = function () { logout(false); };
    $$('[data-role-sw]').forEach(function (b) { b.onclick = openRoleSwitch; });
    $('#help1').onclick = $('#help2').onclick = function () { go('help'); };
    nav();
    refresh();
  }
  window.matchMedia('(min-width: 1000px)').addEventListener('change', function () { if (S.token && S.st) { if (navFor(isDesk()).indexOf(S.tab) < 0 && ['add', 'stock', 'approvals', 'settings', 'reports', 'bills', 'attendance', 'housekeeping', 'expenses', 'commission', 'idcopy', 'whatsapp', 'regs', 'photos', 'help', 'changelog', 'laundry'].indexOf(S.tab) < 0) S.tab = S.me.role === 'Laundry' ? 'laundry' : 'rooms'; if (isDesk() && S.tab === 'more') S.tab = 'today'; nav(); render(); } });

  function refresh(btn) {
    if (S.loading) return Promise.resolve();
    S.loading = true; busy(btn, true);
    return api('deskState').then(function (st) {
      if (st === S.st) { var u = $('.upd'); if (u && u.firstChild && u.firstChild.nodeType === 3) u.firstChild.nodeValue = 'Updated ' + (tShort(st.now).split(', ')[1] || ''); } // nothing changed: no redraw
      else { S.st = st; S.me = st.me; nkStore(MK, JSON.stringify(st.me)); var okT = navFor(true).concat(navFor(false)); if (okT.indexOf(S.tab) < 0 && ['more', 'help', 'add', 'stock', 'approvals', 'settings'].indexOf(S.tab) < 0) S.tab = navFor(isDesk())[0]; nav(); render(); }
      if ((S.tab === 'calendar' && !X.cal) || (S.tab === 'bookings' && !X.bookings)) loadExtra();
    }, function (e) {
      if (S.token) { var v = $('#view'); if (v && !S.st) v.innerHTML = '<div class="note"><b>Could not load</b>' + esc(errText(e)) + '</div>'; else toast(errText(e)); }
    }).then(function () { S.loading = false; busy(btn, false); });
  }

  function render() {
    var v = $('#view'); if (!v || !S.st) return;
    ({ rooms: viewRooms, add: viewAdd, stock: viewStock, today: viewToday, calendar: viewCalendar, bookings: viewBookings, settings: viewSettings, approvals: viewApprovals, more: viewMore, reports: viewReports, bills: viewBills, attendance: viewAttendance, employees: viewEmployees, housekeeping: viewHousekeeping, cash: viewCash, expenses: viewExpenses, commission: viewCommission, idcopy: viewIdCopy, regs: viewRegs, photos: viewPhotos, whatsapp: viewWhatsApp, help: viewHelp, changelog: viewChangeLog, laundry: viewLaundry }[S.tab] || (S.me.role === 'Laundry' ? viewLaundry : viewRooms))(v);
    waBanner(v); onlineBar(v); pinBanner(v);
  }
  /* an easy PIN (a starter one, a repeat or a run) is shown on every page until it is changed */
  function pinBanner(v) {
    var w = S.st.pinWarn || []; if (!w.length || S.tab === 'settings' || v.querySelector('#pinwarn')) return;
    var me = S.me && S.me.name, mine = w.filter(function (x) { return x.name === me; })[0], own = owner();
    var txt = own ? w.map(function (x) { return esc(x.name) + ' (' + esc(x.role) + (x.why === 'short' ? ', needs 6 digits' : ', easy to guess') + ')'; }).join(', ') : '';
    var d = document.createElement('div'); d.id = 'pinwarn'; d.className = 'note'; d.setAttribute('role', 'status'); d.style.marginBottom = '12px';
    d.innerHTML = '<b>' + (own ? 'PIN' + (w.length > 1 ? 's' : '') + ' to change' : 'Your PIN is too easy to guess') + '</b>' +
      (own ? txt + '. An easy PIN lets anyone open the app. <button class="linkbtn" type="button" id="pinfix">Change in Team and PINs →</button>' : (mine && mine.why === 'short' ? 'A Manager needs a 6 digit PIN. ' : '') + 'Please ask the owner to give you a new PIN.');
    v.insertBefore(d, v.firstChild);
    var b = d.querySelector('#pinfix'); if (b) b.onclick = function () { go('settings'); };
  }
  /* ---------- Photos of GH: the website photos, ready to share on WhatsApp ----------
     Pick a folder, tap photos to select, then Share: on a phone the share sheet opens (choose WhatsApp).
     On a computer (no share sheet) each photo can be copied and pasted into WhatsApp Web, or downloaded. */
  var PH = { data: null, folder: null, sel: {} };
  function viewPhotos(v) {
    if (!mgr()) { S.tab = 'rooms'; return render(); }
    if (!PH.data) {
      v.innerHTML = '<div><p class="kicker">To share on WhatsApp</p><h1>Photos of GH</h1></div><div class="loading">Loading…</div>';
      fetch('photos.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (d) { PH.data = d; PH.folder = PH.folder || d.folders[0]; if (S.tab === 'photos') render(); }, function () { v.innerHTML = '<p class="note">Could not load the photos. Check the internet and refresh.</p>'; });
      return;
    }
    var D = PH.data, list = D.photos.filter(function (p) { return p.cat === PH.folder; }), nSel = Object.keys(PH.sel).length;
    var canFiles = !!(navigator.canShare && window.File && (function () { try { return navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; } })());
    v.innerHTML = '<div class="hrow"><div><p class="kicker">To share on WhatsApp</p><h1>Photos of GH</h1></div></div>' +
      '<div class="ph-folders">' + D.folders.map(function (f) { var n = D.photos.filter(function (p) { return p.cat === f; }).length; return '<button type="button" class="ph-f' + (f === PH.folder ? ' on' : '') + '" data-pf="' + esc(f) + '">📁 ' + esc(f) + ' <small>' + n + '</small></button>'; }).join('') + '</div>' +
      '<div class="ph-bar"><button class="btn btn-quiet sm" type="button" id="ph-all">' + (list.every(function (p) { return PH.sel[p.src]; }) ? 'Unselect all' : 'Select all in this folder') + '</button>' +
      '<button class="btn btn-gold sm" type="button" id="ph-share"' + (nSel ? '' : ' disabled') + '>' + (canFiles ? 'Share ' + (nSel || '') + ' on WhatsApp' : 'Download ' + (nSel || '')) + '</button>' + (nSel ? '<button class="linkbtn" type="button" id="ph-clear">Clear (' + nSel + ')</button>' : '') + '</div>' +
      (canFiles ? '<p class="small">Tap photos to select them, then Share and choose WhatsApp.</p>' : '<p class="small">On a computer: tap a photo, then <b>Copy</b> and paste it into the WhatsApp Web chat (Ctrl+V). Or select several and Download.</p>') +
      '<div class="ph-grid">' + list.map(function (p, i) {
        return '<button type="button" class="ph-t' + (PH.sel[p.src] ? ' sel' : '') + '" data-pi="' + i + '"><img loading="lazy" src="' + esc(p.thumb) + '" alt="' + esc(p.name) + '"><span>' + esc(p.name.replace(/\.[a-z]+$/i, '')) + '</span><i>✓</i></button>';
      }).join('') + '</div>';
    $$('[data-pf]', v).forEach(function (b) { b.onclick = function () { PH.folder = b.dataset.pf; render(); }; });
    $$('[data-pi]', v).forEach(function (b) { b.onclick = function () {
      var p = list[+b.dataset.pi];
      if (!canFiles && !nSel) return openPhoto(p);
      if (PH.sel[p.src]) delete PH.sel[p.src]; else PH.sel[p.src] = p; render();
    }; });
    $('#ph-all', v).onclick = function () { var all = list.every(function (p) { return PH.sel[p.src]; }); list.forEach(function (p) { if (all) delete PH.sel[p.src]; else PH.sel[p.src] = p; }); render(); };
    if ($('#ph-clear', v)) $('#ph-clear', v).onclick = function () { PH.sel = {}; render(); };
    $('#ph-share', v).onclick = function () {
      var x = this, ps = Object.keys(PH.sel).map(function (k) { return PH.sel[k]; }); if (!ps.length) return;
      busy(x, true);
      Promise.all(ps.map(function (p) { return fetch(p.src).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], p.name, { type: b.type || 'image/jpeg' }); }); })).then(function (files) {
        busy(x, false);
        if (canFiles && navigator.canShare({ files: files })) return navigator.share({ files: files, text: 'Nikadi Guest House · ' + PH.folder + ' · www.nikadiguesthouse.com' }).then(function () { PH.sel = {}; render(); }, function () {});
        files.forEach(function (f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); });
      }, function () { busy(x, false); toast('Could not load the photos. Try again.'); });
    };
  }
  function openPhoto(p) {
    var body = openSheet(p.name.replace(/\.[a-z]+$/i, ''));
    body.innerHTML = '<img class="ph-big" src="' + esc(p.src) + '" alt="' + esc(p.name) + '"><div class="btns"><button class="btn btn-gold" type="button" id="ph-copy">Copy (then paste in WhatsApp)</button><a class="btn btn-quiet" href="' + esc(p.src) + '" download="' + esc(p.name) + '">Download</a></div>';
    $('#ph-copy', body).onclick = function () {
      var x = this;
      fetch(p.src).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(function (bmp) {
        var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
        return new Promise(function (res) { c.toBlob(res, 'image/png'); });
      }).then(function (png) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); }).then(function () { x.textContent = 'Copied ✓ · paste it in the WhatsApp chat (Ctrl+V)'; }, function () { toast('Copy did not work here. Use Download instead.'); });
    };
  }
  /* ---------- Guest registration cards (filled on the website) ---------- */
  var REGS = { list: null };
  function viewRegs(v) {
    if (!mgr()) { S.tab = 'rooms'; return render(); }
    if (!REGS.list) { v.innerHTML = '<div><p class="kicker">From the website</p><h1>Registration cards</h1></div><div class="loading">Loading…</div>'; api('deskRegistrations', {}).then(function (r) { REGS.list = r.list; if (S.tab === 'regs') render(); }, function (e) { v.innerHTML = '<p class="note">' + esc(errText(e)) + '</p>'; }); return; }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Guest registration forms from the website</p><h1>Registration cards</h1></div><button class="refresh" id="rgrf" type="button">Refresh</button></div>' +
      '<p class="small">Send guests the form from Ready messages (“Registration form”). What they fill arrives here; they send their ID photo on WhatsApp.</p>' +
      (REGS.list.length ? '<div class="list">' + REGS.list.map(function (r, i) {
        return '<button type="button" class="bl bl-btn' + (r.status === 'New' ? ' unread' : '') + '" data-rg="' + i + '"><span class="t">' + esc(r.name) + (r.status === 'New' ? ' <span class="pill gold">New</span>' : '') + '</span>' +
          '<span class="d">' + esc(nkPhoneShow(r.phone)) + (r.checkin ? ' · ' + esc(dShort(r.checkin)) + (r.checkout ? ' to ' + esc(dShort(r.checkout)) : '') : '') + (r.booking ? ' · booking ' + esc(r.booking) : '') + '</span><span class="a">' + esc(dShort(r.at.slice(0, 10))) + '</span></button>';
      }).join('') + '</div>' : '<p class="note">No registration cards yet.</p>');
    $('#rgrf', v).onclick = function () { REGS.list = null; render(); };
    $$('[data-rg]', v).forEach(function (b) { b.onclick = function () { openReg(REGS.list[+b.dataset.rg]); }; });
  }
  function openReg(r) {
    var body = openSheet('Registration · ' + r.name);
    body.innerHTML = '<p class="small">Received ' + esc(r.at) + (r.seenBy ? ' · checked by ' + esc(r.seenBy) : '') + '</p>' +
      '<dl class="facts reg-facts">' + r.fields.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (r.people.length ? '<h3>Other guests</h3><ol class="small">' + r.people.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '') +
      '<div class="acts">' + (r.booking ? '<button class="btn btn-line" type="button" id="rg-bk">Open booking ' + esc(r.booking) + '</button>' : '') +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/' + esc(nkPhoneTel(r.phone).slice(1)) + '">Open WhatsApp chat</a>' +
      (r.status === 'New' ? '<button class="btn btn-gold" type="button" id="rg-ok">Mark as checked</button>' : '') + '</div>';
    var bk = $('#rg-bk', body); if (bk) bk.onclick = function () { openBooking(r.booking); };
    var ok = $('#rg-ok', body); if (ok) ok.onclick = function () { busy(ok, true); api('deskRegistrations', { seen: r.id }).then(function (x) { REGS.list = x.list; S.st.regNew = Math.max(0, (S.st.regNew || 1) - 1); closeSheet(); nav(); render(); }, function (e) { busy(ok, false); toast(errText(e)); }); };
  }
  /* ---------- Ready WhatsApp messages (front desk) ----------
     Two folders. Every guest has 4-5 messages already written with their name: tap one, WhatsApp opens with it ready, press send.
     "Edit" lets you change the words first. A sent message gets a tick (who and when). */
  var WK = { folder: 'enq', data: null, edit: {} };
  function waBanner(v) {
    var n = S.st && S.st.waToSend;
    if (!n || !mgr() || ['today', 'rooms', 'whatsapp', 'bookings'].indexOf(S.tab) < 0 || $('#wa-send-bar', v)) return;
    var bar = document.createElement('button');
    bar.type = 'button'; bar.id = 'wa-send-bar'; bar.className = 'wa-send-bar';
    bar.innerHTML = '<b>' + n + ' guest' + (n > 1 ? 's' : '') + ' to message on WhatsApp</b><i>→</i><span>Enquiry, advance, welcome, bill and review messages are ready · tap to send</span>';
    bar.onclick = function () { openWaSend(); };
    v.insertBefore(bar, v.firstChild);
  }
  /* online bookings and payments the guests reported: on every page of the app, with a sound the first time (the app looks every 30 seconds) */
  var onSeen = null;
  function chime() { try { var A = window.AudioContext || window.webkitAudioContext, a = new A(); [660, 880].forEach(function (f, i) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, a.currentTime + i * .18); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + i * .18 + .35); o.connect(g); g.connect(a.destination); o.start(a.currentTime + i * .18); o.stop(a.currentTime + i * .18 + .4); }); setTimeout(function () { a.close(); }, 1200); } catch (e) {} }
  function onlineBar(v) {
    var l = S.st && S.st.online || []; if (!mgr()) return;
    var keys = l.map(function (x) { return x.id + (x.cancel ? 'x' : x.paid ? '$' : ''); }), fresh = onSeen && keys.filter(function (k) { return onSeen.indexOf(k) < 0; }).length; onSeen = keys;
    if (fresh) { chime(); vibrate(); toast(l[0].cancel ? 'Cancellation request: ' + l[0].guest : l[0].paid ? 'Payment to check: ' + l[0].guest : 'New online booking: ' + l[0].guest); }
    l.slice(0, 4).reverse().forEach(function (x) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'wa-send-bar on-bar' + (x.cancel ? ' on-cancel' : x.paid ? ' on-paid' : '');
      b.innerHTML = '<b>' + (x.cancel ? 'Guest wants to cancel · ' : x.paid ? (x.full ? 'Full payment ' : '50% advance ') + inr(x.paid) + '? Check the account · ' : 'New online booking · ') + esc(x.guest) + '</b><i>→</i><span>' + esc(dShort(x.checkin)) + ' to ' + esc(dShort(x.checkout)) + ' · ' + x.rooms + (x.rooms > 1 ? ' rooms' : ' room') + ' · ' + esc(tShort(x.at)) + (x.cancel ? ' · tap to cancel or keep' : x.paid ? ' · tap to approve or cancel' : ' · waiting for the guest to pay') + '</span>';
      b.onclick = function () { openBooking(x.id); }; v.insertBefore(b, v.firstChild);
    });
  }
  function waHref(phone, text) { return 'https://wa.me/' + nkPhoneTel(phone).slice(1) + '?text=' + encodeURIComponent(text); }
  /* ---------- WhatsApp beside the staff app (owner, 24 Dec 2026) ----------
     The guest house number, on WhatsApp's own app or website (linked device). Nothing is read or sent by us.
     On a computer the free WhatsApp app is best: one window that stays connected, and every message from this app opens in it.
     (WhatsApp Web cannot be shown inside another website, and it opens a new window each time.) Chosen once per computer. */
  var WA_LOGO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.4 8.4 0 1 1 8 19.3z"/><path d="M9 8.6c0 3.4 3 6.4 6.4 6.4l1-1.7-2-1.1-1 .8a5.4 5.4 0 0 1-2.4-2.4l.8-1-1.1-2z"/></svg>';
  function waSees() { return !!S.me && navFor(true).indexOf('whatsapp') >= 0; }
  function onPhone() { return isIOS() || /android/i.test(navigator.userAgent); }
  function waVia(v) { try { if (v != null) localStorage.setItem('nk-wa-via', v); return localStorage.getItem('nk-wa-via') || ''; } catch (e) { return v || ''; } }
  function waApp(url) { var q = String(url).split('?')[1] || '', ph = (String(url).match(/wa\.me\/(\d+)/) || [])[1]; return 'whatsapp://send?' + (ph ? 'phone=' + ph + (q ? '&' : '') : '') + q; }
  /* open a wa.me link: in the WhatsApp app on computers that use it, else as before */
  /* open the guest's own chat after some work is done: the window is opened with the tap (phones block it later) and sent to the chat at the end */
  /* On a computer never through the wa.me page ("Open WhatsApp?" / "Continue to WhatsApp Web"): straight into the WhatsApp chosen on this computer,
     on the guest's own chat with the message written (owner, 27 Dec 2026). WhatsApp Web cannot reuse a window we opened before; only the app keeps one. */
  function waAsked(v) { try { if (v) localStorage.setItem('nk-wa-ask', '1'); return localStorage.getItem('nk-wa-ask') === '1'; } catch (e) { return true; } }
  function waTo() { var v = waVia(); return v === 'app' || (v && waAsked()) ? v : ''; } // people on WhatsApp Web are asked once more: the app is what opens in one window
  function waWeb(url) { var q = String(url).split('?')[1] || '', ph = (String(url).match(/wa\.me\/(\d+)/) || [])[1]; return 'https://web.whatsapp.com/send/?' + (ph ? 'phone=' + ph + '&' : '') + (q ? q + '&' : '') + 'type=' + (ph ? 'phone_number' : 'custom_url') + '&app_absent=0'; }
  function waPop(url) {
    var sw = screen.availWidth, w = Math.max(780, Math.round(sw * 0.45)), n = window.open(url, '_blank', 'popup=yes,width=' + w + ',height=' + screen.availHeight + ',left=' + ((screen.availLeft || 0) + sw - w) + ',top=' + (screen.availTop || 0));
    if (!n) toast('Allow pop-ups for this site to open WhatsApp'); return n;
  }
  function waWin() { return onPhone() ? window.open('', '_blank') : waTo() === 'web' ? waPop('about:blank') : null; }
  function waChat(win, phone, text) { var u = phone ? waHref(phone, text) : 'https://wa.me/?text=' + encodeURIComponent(text); if (win && !win.closed) win.location.href = onPhone() ? u : waWeb(u); else if (onPhone()) location.href = u; else waOpen(u); }
  /* Second step after the message: the PDF itself. WhatsApp lets no website put a file into a chosen chat, but after the message is sent this guest is the
     first chat in the list. The PDF must be ready before the tap (phones refuse to share later). ready() = the PDF or null, make() = promise that makes it. */
  function pdfStep(btn, ready, make, note, who) {
    var r = ready();
    function give(r) {
      if (!onPhone()) { NikadiBillPdf.download(r); note('The PDF is downloaded. Drag it into ' + who + '’s chat in WhatsApp, or attach it with 📎.'); return; }
      NikadiBillPdf.share(r).then(function (ok) {
        if (ok === true) note('PDF sent to WhatsApp.');
        else if (ok === false) { NikadiBillPdf.download(r); note('This phone cannot share the file directly, so it is downloaded. Attach it in ' + who + '’s chat with 📎.'); }
      });
    }
    if (r) return give(r);
    busy(btn, true); note('Making the PDF…');
    make().then(function () { busy(btn, false); if (onPhone()) note('The PDF is ready. Tap “' + btn.textContent.trim() + '” again.'); else give(ready()); }, function (e) { busy(btn, false); note(''); toast(errText(e)); });
  }
  function pdfNext(what) { return ' Then send the PDF (' + what + '): this guest is first in the WhatsApp list.'; }
  function waOpen(url) {
    if (onPhone()) { window.open(url, '_blank', 'noopener'); return; }
    var v = waTo();
    if (v === 'app') location.href = waApp(url); else if (v === 'web') waPop(waWeb(url)); else openWaConnect(url);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || e.defaultPrevented || e.button || onPhone()) return;
    e.preventDefault(); waOpen(a.href);
  });
  function waOpenBeside() {
    if (onPhone()) { // the WhatsApp Business app on this phone
      location.href = isIOS() ? 'whatsapp-smb://' : 'intent://send#Intent;scheme=whatsapp;package=com.whatsapp.w4b;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=com.whatsapp.w4b') + ';end';
      return;
    }
    var via = waVia();
    if (via === 'app') { location.href = 'whatsapp://'; return; }
    if (via === 'web') {
      waPop('https://web.whatsapp.com/');
      return;
    }
    openWaConnect();
  }
  function openWaConnect(msg) { // msg = the wa.me link of a message that is waiting for this choice
    msg = typeof msg === 'string' ? msg : '';
    var body = openSheet(msg ? 'Where is WhatsApp on this computer?' : 'Connect WhatsApp'), ph = onPhone();
    function go(v) { waVia(v); waAsked(1); waSide(); if (msg) { closeSheet(); setTimeout(function () { waOpen(msg); }, 300); } else waOpenBeside(); }
    function steps(a) { return '<ol class="wac-s">' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; }
    var link = 'On the <b>main guest house phone</b>: WhatsApp Business → Settings (or ⋮) → <b>Linked devices</b> → Link a device.';
    var via = waVia();
    if (msg) { // a message is waiting: only the choice, and how to install the app
      body.innerHTML = '<div class="btns"><button class="btn btn-gold wide big-cta" type="button" id="wac-m1">WhatsApp app: stays open</button><button class="btn btn-line wide" type="button" id="wac-m2">WhatsApp Web: opens again each time</button></div>' +
        '<p class="small">Asked once on this computer. If the browser asks, tick <b>Always allow</b> and choose <b>Open WhatsApp</b>.</p><h3 class="wac-h">No WhatsApp app here yet?</h3>' +
        steps(['<a href="https://www.whatsapp.com/download" target="_blank" rel="noopener">Download WhatsApp</a> (free) and open it. It shows a QR code.', link + ' Scan the code.', 'Come back and tap <b>WhatsApp app</b> above.']);
      $('#wac-m1', body).onclick = function () { go('app'); }; $('#wac-m2', body).onclick = function () { go('web'); };
      return;
    }
    body.innerHTML = '<p class="small">This connects our number, +91 75011 01137. You do it once on each device, and it stays connected.</p>' + (ph ?
      steps(['Install <b>WhatsApp Business</b> on this phone. If it already has your own number, do not use it here: ask the owner first.', 'Open it and choose <b>Link as companion device</b> (in the ⋮ menu on the first page). It shows a QR code.', link + ' Scan the code.']) +
      '<button class="btn btn-gold big-cta" type="button" id="wac-open">Open WhatsApp</button>' :
      '<h3 class="wac-h">Best: the free WhatsApp app' + (via === 'app' ? ' <em>in use here</em>' : '') + '</h3><p class="small">One window that stays open next to the staff app. Every message you tap here opens in it.</p>' +
      steps(['<a href="https://www.whatsapp.com/download" target="_blank" rel="noopener">Download WhatsApp</a> on this computer and open it. It shows a QR code.', link + ' Scan the code.', 'Tap the button below. If the browser asks, tick <b>Always allow</b> and choose <b>Open WhatsApp</b>.', 'Put the two windows side by side: on Windows press <b>Windows key + →</b>; on a Mac hold the green button.']) +
      '<button class="btn btn-gold big-cta" type="button" id="wac-app">The app is ready: open it</button>' +
      '<h3 class="wac-h">Or: WhatsApp Web, nothing to install' + (via === 'web' ? ' <em>in use here</em>' : '') + '</h3><p class="small">Opens in its own window on the right side of the screen. Each message opens a new window on the guest’s chat, and WhatsApp may ask you to press “Use here”.</p>' +
      '<button class="btn btn-line" type="button" id="wac-web">Use WhatsApp Web</button>') +
      '<div class="note"><b>Good to know</b>Up to 4 devices can be linked besides the main phone. Everyone on a linked device sees all guest chats. Use the main phone at least once every 14 days, or the others are logged out. When someone leaves, remove their device in Linked devices.</div>';
    var o = $('#wac-open', body), a = $('#wac-app', body), w = $('#wac-web', body);
    if (o) o.onclick = waOpenBeside;
    if (a) a.onclick = function () { go('app'); };
    if (w) w.onclick = function () { go('web'); };
  }
  function waCard() { return '<div class="wac-card">' + WA_LOGO + '<div><b>+91 75011 01137</b><small>' + (onPhone() ? 'The guest house WhatsApp, on this phone' : waVia() ? 'Opens next to the staff app and stays connected' : 'Connect it once on this computer; it stays connected') + '</small></div><button class="btn btn-gold sm" type="button" id="wac-go">' + (onPhone() || waVia() ? 'Open WhatsApp' : 'Connect') + '</button><button class="linkbtn" type="button" id="wac-how">' + (onPhone() || waVia() ? 'How to connect' : 'How it works') + '</button></div>'; }
  function waSide() { var b = $('#side-wa'); if (b) { b.hidden = !waSees(); b.innerHTML = WA_LOGO + '<span>' + (waVia() ? 'Open WhatsApp' : 'Connect WhatsApp') + '</span>'; b.onclick = waOpenBeside; } }
  function openWaSend(folder) {
    if (folder) WK.folder = folder;
    var body = openSheet('Ready WhatsApp messages');
    body.innerHTML = '<div class="loading">Loading…</div>';
    function draw() {
      var F = WK.data, list = F[WK.folder];
      var cnt = function (k) { return F[k].filter(function (g) { return g.todo; }).length; };
      body.innerHTML = '<div class="wk-tabs" role="tablist">' + [['enq', 'Enquiry & advance'], ['in', 'Welcome & check-in'], ['out', 'Check-out, bill & review']].map(function (t) {
          return '<button type="button" role="tab" data-wk="' + t[0] + '" aria-selected="' + (WK.folder === t[0]) + '">📁 ' + t[1] + (cnt(t[0]) ? ' <b>' + cnt(t[0]) + '</b>' : '') + '</button>'; }).join('') + '</div>' +
        '<p class="small">Tap a message: WhatsApp opens on the guest house number with it written. Press send. Use <b>Edit</b> to change the words first.</p>' +
        (WK.folder === 'enq' ? genBox() + enqForm() : '') +
        ((WK.folder === 'out' || WK.folder === 'enq') && list.length > 1 ? '<div class="wk-all"><button class="btn btn-line sm" type="button" id="wk-alldone">Mark all ' + list.length + ' as done</button></div>' : '') +
        (WK.folder === 'enq' && list.length ? '<h3 class="wk-sec">Booking requests & cancellations · tap a name to see their messages</h3>' : '') +
        (list.length ? '<div class="wk-list">' + list.map(function (g, gi) {
          var canDone = WK.folder === 'out' || WK.folder === 'enq'; // Done: Check-out folder and Enquiry folder (not Welcome)
          var fold = WK.folder === 'enq', open = !fold || WK.open === g.key; // Enquiry: tap a name to open that guest's messages
          var nm = fold ? '<button class="wk-name" type="button" data-open="' + gi + '" aria-expanded="' + open + '"><b>' + esc(g.name) + '</b><i>' + (open ? '▾' : '▸') + '</i></button>' : '<b>' + esc(g.name) + '</b>';
          return '<div class="wk-guest' + (g.todo ? ' todo' : '') + (fold ? ' fold' + (open ? ' open' : '') : '') + '"><div class="wk-h"><div class="wk-hl">' + nm + '<small>' + esc(g.sub) + ' · ' + esc(nkPhoneShow(g.phone)) + '</small>' + (g.booking ? '<button class="linkbtn" type="button" data-bk="' + esc(g.booking) + '">Open booking →</button>' : '') + '</div>' +
            (canDone ? '<span class="wk-donebox" data-dbox="' + gi + '"><button class="btn btn-gold sm wk-done" type="button" data-done="' + gi + '">Done</button></span>' : '') + '</div>' +
            (!open ? '' : g.msgs.map(function (m, mi) {
              var k = g.key + '|' + m.kind, txt = WK.edit[k] != null ? WK.edit[k] : m.text;
              return '<div class="wk-msg' + wkCls(m.kind) + (m.sent ? ' sent' : '') + '"><a class="wk-send" target="_blank" rel="noopener" data-g="' + gi + '" data-m="' + mi + '" href="' + esc(waHref(g.phone, txt)) + '">' +
                '<span class="wk-l">' + esc(m.label) + (WK.edit[k] != null ? ' <em>edited</em>' : '') + '</span><span class="wk-p">' + esc(txt) + '</span><span class="wk-s">' + (m.sent ? '✓ Sent ' + esc(m.sent) : 'Tap to send') + '</span></a>' +
                '<button class="wk-ed" type="button" data-eg="' + gi + '" data-em="' + mi + '">Edit</button>' + wkQr(m.kind) + '</div>';
            }).join('')) + '</div>';
        }).join('') + '</div>' : WK.folder === 'enq' ? '<p class="small">Pending booking requests (website, phone, WhatsApp) also show here, with their prices and advance.</p>' : '<p class="note">' + (WK.folder === 'in' ? 'No arriving bookings or guests in house with a WhatsApp number.' : 'No one leaving today or checked out in the last 3 days.') + '</p>');
      $$('[data-wk]', body).forEach(function (b) { b.onclick = function () { WK.folder = b.dataset.wk; draw(); }; });
      $$('[data-bk]', body).forEach(function (b) { b.onclick = function () { openBooking(b.dataset.bk); }; });
      $$('[data-open]', body).forEach(function (b) { b.onclick = function () {
        var i = +b.dataset.open, k = list[i].key, top = b.getBoundingClientRect().top;
        WK.open = WK.open === k ? null : k; draw();
        var nb = $$('[data-open]', body)[i], sc = body.closest('.sheet-in') || body;
        if (nb) sc.scrollTop += nb.getBoundingClientRect().top - top;
      }; });
      function markDone(refs, undo, btn) {
        if (btn) busy(btn, true);
        api('deskWaKitDone', { folder: WK.folder, refs: refs, undo: !!undo }).then(function (r) { WK.data = r; S.st.waToSend = cnt('in') + cnt('out') + cnt('enq'); draw(); var bar = $('#wa-send-bar'); if (bar && !S.st.waToSend) bar.remove(); }, function (e) { if (btn) busy(btn, false); toast(errText(e)); });
      }
      function ask(box, label, onYes) { // Done → "Confirm / Cancel" before the guest leaves the list
        var keep = box.innerHTML;
        box.innerHTML = '<span class="wk-ask">' + esc(label) + '</span><button class="btn btn-gold sm" type="button" data-yes>Confirm</button><button class="btn btn-quiet sm" type="button" data-no>Cancel</button>';
        $('[data-yes]', box).onclick = function () { onYes(this); };
        $('[data-no]', box).onclick = function () { box.innerHTML = keep; wireDone(); };
      }
      function wireDone() {
        $$('[data-done]', body).forEach(function (b) { b.onclick = function () {
          var g = list[+b.dataset.done];
          ask(b.parentNode, 'Remove ' + g.name + ' from the list?', function (y) { markDone([g.key], false, y); });
        }; });
        if ($('#wk-alldone', body)) $('#wk-alldone', body).onclick = function () {
          var keys = list.map(function (g) { return g.key; });
          ask(this.parentNode, 'Remove all ' + keys.length + ' from the list?', function (y) { markDone(keys, false, y); });
        };
      }
      wireDone();
      if (WK.folder === 'enq') { wireEnq(); wireGen(); }
      $$('.wk-send[data-g]', body).forEach(function (a) { a.onclick = function () {
        var g = list[+a.dataset.g], m = g.msgs[+a.dataset.m], k = g.key + '|' + m.kind;
        api('deskWaKitSent', { ref: g.key, kind: m.kind, phone: g.phone, name: g.name, edited: WK.edit[k] != null }).then(function (r) { WK.data = r; S.st.waToSend = cnt('in') + cnt('out') + cnt('enq'); draw(); }, function () {});
      }; });
      $$('.wk-send[data-g]', body).forEach(function (a) { a.addEventListener('wk-sent', function () { a.onclick(); }); }); // sent together with the QR picture
      $$('.wk-ed[data-eg]', body).forEach(function (b) { b.onclick = function () {
        var g = list[+b.dataset.eg], m = g.msgs[+b.dataset.em], k = g.key + '|' + m.kind;
        var box = openSheet('Edit · ' + m.label);
        box.innerHTML = '<p class="small">To ' + esc(g.name) + ' · ' + esc(nkPhoneShow(g.phone)) + '</p><textarea id="wk-t" class="wk-ta" rows="12">' + esc(WK.edit[k] != null ? WK.edit[k] : m.text) + '</textarea>' +
          '<div class="acts"><a class="btn btn-gold" id="wk-go" target="_blank" rel="noopener" href="#">Send on WhatsApp</a><button class="btn btn-quiet" type="button" id="wk-rs">Back to the original</button></div>';
        var ta = $('#wk-t', box), go = $('#wk-go', box);
        function upd() { go.href = waHref(g.phone, ta.value); }
        ta.oninput = function () { WK.edit[k] = ta.value; upd(); }; upd();
        $('#wk-rs', box).onclick = function () { delete WK.edit[k]; ta.value = m.text; upd(); };
        go.onclick = function () {
          WK.edit[k] = ta.value;
          api('deskWaKitSent', { ref: g.key, kind: m.kind, phone: g.phone, name: g.name, edited: ta.value !== m.text }).then(function (r) { WK.data = r; S.st.waToSend = cnt('in') + cnt('out') + cnt('enq'); closeSheet(); draw(); }, function () {});
        };
      }; });
    }
    function genBox() { // messages for anyone: no name or dates needed
      var gen = WK.data.gen || [];
      if (!gen.length) return '';
      return '<details class="wk-guest wk-gen"' + (WK.genOpen !== false ? ' open' : '') + '><summary class="wk-h"><div class="wk-hl"><b>Quick replies for anyone</b><small>No name needed · type the phone in New enquiry below to send to that number, or choose the chat in WhatsApp</small></div></summary>' +
        gen.map(function (m, mi) {
          var ph = WK.q && WK.q.phone, href = ph ? waHref(ph, m.text) : 'https://wa.me/?text=' + encodeURIComponent(m.text);
          return '<div class="wk-msg' + wkCls(m.kind) + '"><a class="wk-send" target="_blank" rel="noopener" href="' + esc(href) + '"><span class="wk-l">' + esc(m.label) + '</span><span class="wk-p">' + esc(m.text) + '</span><span class="wk-s">' + (ph ? 'Tap to send to ' + esc(nkPhoneShow(ph)) : 'Tap to send · choose the chat') + '</span></a>' +
            '<button class="wk-ed" type="button" data-ge="' + mi + '">Edit</button>' + wkQr(m.kind) + '</div>';
        }).join('') + '</details>';
    }
    function enqForm() {
      var q = WK.q || {}, t = S.st.today;
      return '<div class="wk-guest wk-enq"><div class="wk-h"><b>New enquiry</b><small>Type what the guest asked; the messages are written for you</small></div>' +
        '<div class="grid2">' + field('Phone', nkPhoneHtml('q-ph', q.phone || '')) + field('Name', '<input class="input" id="q-nm" maxlength="60" value="' + esc(q.name || '') + '">') + '</div>' +
        '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="q-in" value="' + esc(q.checkin || t) + '">') + field('Check-out', '<input class="input" type="date" id="q-out-d" value="' + esc(q.checkout || addDays(q.checkin || t, 1)) + '">') + '</div>' +
        '<div class="grid2">' + field('Guests', '<input class="input" id="q-g" inputmode="numeric" value="' + esc(q.guests || 2) + '">') + field('Rooms', '<input class="input" id="q-r" inputmode="numeric" value="' + esc(q.rooms || 1) + '">') + '</div>' +
        field('Room type', '<select class="input" id="q-t">' + ['Any', 'Deluxe Double', 'Deluxe Twin', 'Large Twin'].map(function (x) { return '<option' + (x === (q.type || 'Any') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
        '<p class="err" id="q-err"></p><div class="acts"><button class="btn btn-gold" type="button" id="q-go">Write the messages</button><button class="btn btn-quiet" type="button" id="q-bk">Save as booking (pending)</button></div>' +
        '<div id="q-out">' + (WK.qres ? enqOut(WK.qres) : '') + '</div></div>';
    }
    function enqOut(r) {
      return r.msgs.map(function (m, mi) {
        return '<div class="wk-msg' + wkCls(m.kind) + '"><a class="wk-send q-send" target="_blank" rel="noopener" data-qm="' + mi + '" href="' + esc(r.phone ? waHref(r.phone, m.text) : 'https://wa.me/?text=' + encodeURIComponent(m.text)) + '"><span class="wk-l">' + esc(m.label) + '</span><span class="wk-p">' + esc(m.text) + '</span><span class="wk-s">' + (r.phone ? 'Tap to send to ' + esc(nkPhoneShow(r.phone)) : 'Tap to send · choose the chat in WhatsApp') + '</span></a>' +
          '<button class="wk-ed" type="button" data-qe="' + mi + '">Edit</button>' + wkQr(m.kind) + '</div>';
      }).join('');
    }
    function readEnq() {
      return { phone: nkPhoneVal('q-ph', body), name: $('#q-nm', body).value.trim(), checkin: $('#q-in', body).value, checkout: $('#q-out-d', body).value, guests: Number($('#q-g', body).value) || 2, rooms: Number($('#q-r', body).value) || 1, type: $('#q-t', body).value };
    }
    function wireGen() {
      var d = $('.wk-gen', body); if (d) d.ontoggle = function () { WK.genOpen = d.open; };
      $$('[data-ge]', body).forEach(function (b) { b.onclick = function () {
        var m = WK.data.gen[+b.dataset.ge], ph = WK.q && WK.q.phone, box = openSheet('Edit · ' + m.label);
        box.innerHTML = '<textarea id="wk-t" class="wk-ta" rows="10">' + esc(m.text) + '</textarea><div class="acts"><a class="btn btn-gold" id="wk-go" target="_blank" rel="noopener" href="#">Send on WhatsApp</a></div>';
        var ta = $('#wk-t', box), go = $('#wk-go', box);
        function upd() { go.href = ph ? waHref(ph, ta.value) : 'https://wa.me/?text=' + encodeURIComponent(ta.value); }
        ta.oninput = upd; upd(); go.onclick = function () { setTimeout(closeSheet, 300); };
      }; });
    }
    function wireEnq() {
      function wireOut() {
        $$('[data-qe]', body).forEach(function (b) { b.onclick = function () {
          var r = WK.qres, m = r.msgs[+b.dataset.qe], box = openSheet('Edit · ' + m.label);
          box.innerHTML = '<textarea id="wk-t" class="wk-ta" rows="12">' + esc(m.text) + '</textarea><div class="acts"><a class="btn btn-gold" id="wk-go" target="_blank" rel="noopener" href="#">Send on WhatsApp</a></div>';
          var ta = $('#wk-t', box), go = $('#wk-go', box);
          function upd() { go.href = r.phone ? waHref(r.phone, ta.value) : 'https://wa.me/?text=' + encodeURIComponent(ta.value); }
          ta.oninput = upd; upd(); go.onclick = function () { setTimeout(closeSheet, 300); };
        }; });
      }
      wireOut();
      var qph = $('#q-ph', body); if (qph) qph.addEventListener('change', function () { WK.q = readEnq(); var y = window.scrollY; draw(); window.scrollTo(0, y); });
      $('#q-in', body).onchange = function () { var o = $('#q-out-d', body); if (!o.value || o.value <= this.value) o.value = addDays(this.value, 1); };
      $('#q-go', body).onclick = function () {
        var x = this, q = WK.q = readEnq(); busy(x, true); $('#q-err', body).textContent = '';
        api('deskWaEnquiry', { phone: q.phone, name: q.name, checkin: q.checkin, checkout: q.checkout, rooms: q.rooms, type: q.type === 'Any' ? '' : q.type }).then(function (r) {
          busy(x, false); WK.qres = r; $('#q-out', body).innerHTML = enqOut(r); wireOut();
        }, function (e) { busy(x, false); $('#q-err', body).textContent = errText(e); });
      };
      $('#q-bk', body).onclick = function () {
        var q = WK.q = readEnq();
        openBookingForm({ guest: q.name, phone: q.phone, checkin: q.checkin, checkout: q.checkout, guests: q.guests, roomsNeeded: q.rooms, roomType: q.type === 'Deluxe Double' ? 'Deluxe Double (King)' : q.type === 'Any' ? '' : q.type });
      };
    }
    api('deskWaKit', {}).then(function (r) { WK.data = r; draw(); var o = $('.wk-guest.fold.open', body); if (o) setTimeout(function () { o.scrollIntoView({ block: 'start' }); }, 50); }, function (e) { body.innerHTML = '<p class="note">' + esc(errText(e)) + '</p>'; });
  }

  /* auto refresh every 30 s while the app is open and no form is open */
  /* never redraw the page while someone is filling something in */
  var viewTouched = 0;
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#view')) viewTouched = Date.now(); }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#view') && e.target.closest('input,select,textarea,.field,.toggle,.seg,[data-seg],.pick,.items')) viewTouched = Date.now(); }, true);
  function busyTyping() {
    var a = document.activeElement;
    return !!document.querySelector('.sheet') || (a && a.closest && a.closest('#view') && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) ||
      Date.now() - viewTouched < 180000 || (S.tab === 'idcopy' && IDC.stay) || ['add', 'settings'].indexOf(S.tab) >= 0 && Date.now() - viewTouched < 600000;
  }
  setInterval(function () {
    if (S.token && !document.hidden && !busyTyping()) { refresh(); if (S.tab === 'calendar' || S.tab === 'bookings') loadExtra(); if (S.tab === 'whatsapp') waLoad(); }
  }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.token && S.st && !busyTyping()) refresh(); });

  /* ---------- Rooms tab ---------- */
  /* A room that is still taken or not clean, with the next guest booked for today: a Leaving / Arriving swipe button turns these tiles
     from "Leaves today / Needs cleaning" to "Arriving today" and back. */
  var FLIP = {}, flipOn = false;
  function flipPhase() { return flipOn ? 1 : 0; }
  function tileFace(f) { return '<span class="g">' + f.g + '</span><span class="st"><span>' + f.label + '</span>' + f.bal + '</span>'; }
  function flipTo(t, f) { t.className = 'tile k-' + f.k; $('.g', t).remove(); $('.st', t).remove(); t.insertAdjacentHTML('beforeend', tileFace(f)); }
  function flipFit(v) { // both sides get the same height, so the board never jumps
    $$('.tile[data-flip]', v).forEach(function (t) {
      var F = FLIP[t.dataset.room], p = flipPhase(), box = t.style; box.alignSelf = 'start';
      var h = t.offsetHeight; flipTo(t, F[1 - p]); h = Math.max(h, t.offsetHeight); flipTo(t, F[p]); box.alignSelf = ''; box.minHeight = h + 'px';
    });
  }
  function viewRooms(v) {
    var rooms = S.st.rooms, c = { ready: 0, occ: 0, out: 0, dirty: 0, arr: 0, dummy: 0 }, D = S.st.dummy || { on: false, rooms: [] };
    var isDummy = function (r) { return D.on && D.rooms.indexOf(Number(r.room)) >= 0 && kind(r) === 'ready'; };
    var nNext = rooms.filter(function (r) { return r.next; }).length;
    rooms.forEach(function (r) { c[isDummy(r) ? 'dummy' : kind(r)]++; });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">' + esc(dShort(S.st.today)) + ' · ' + rooms.length + ' rooms</p><h1>Rooms</h1></div>' +
      '<div class="upd">Updated ' + esc(tShort(S.st.now).split(', ')[1] || '') + '<button class="refresh" id="rf" type="button">Refresh</button>' +
      (mgr() ? '<button class="refresh gold" id="addi" type="button">+ Add item</button>' : '') + '</div></div>' +
      '<div class="counts"><div class="count c-ready"><b>' + (c.ready + c.arr) + '</b><span>Ready</span></div><div class="count c-occ"><b>' + (c.occ + c.out + c.dummy) + '</b><span>Occupied</span></div>' +
      '<div class="count c-out"><b>' + c.out + '</b><span>Leave today</span></div><div class="count c-dirty"><b>' + c.dirty + '</b><span>To clean</span></div>' +
      (mgr() ? '<button type="button" class="dummy-t' + (D.on ? ' on' : '') + '" id="dmy" aria-pressed="' + D.on + '"><i></i><span>Dummy</span><small>' + (D.on ? 'on' : 'off') + '</small></button>' : '') + '</div>' +
      (nNext ? '<button type="button" role="switch" class="flip-b' + (flipOn ? ' on' : '') + '" id="flp" aria-checked="' + flipOn + '" aria-label="Show arriving guests"><i></i><span>Leaving</span><span>Arriving · ' + rooms.filter(function (r) { return r.next || r.arriving; }).length + '</span></button>' : '') +
      '<div class="board">' + rooms.map(function (r) {
        var k = kind(r), s = r.stay;
        if (isDummy(r)) return '<button type="button" class="tile k-dummy" data-room="' + r.room + '" data-dummy="1" aria-label="Room ' + r.room + ', booked">' +
          '<span class="n">' + r.room + '</span><span class="ty">' + esc(r.type) + '</span><span class="g">' + esc(dummyGuest(r.room).name) + '<small>' + dummyGuest(r.room).sub + '</small></span><span class="st"><span>Booked</span></span></button>';
        var g = s ? esc(s.guest) + '<small>' + s.guests + (s.guests > 1 ? ' guests' : ' guest') + ' · till ' + esc(dShort(s.checkout)) + (s.shift ? '<br><b class="warn-t">' + (s.shift.on <= S.st.today ? 'Shifts to room ' + s.shift.room + ' today' : 'Room ' + s.shift.room + ' from ' + esc(dShort(s.shift.on))) + '</b>' : '') + '</small>'
          : r.arriving && k === 'arr' ? esc(r.arriving.guest) + '<small>' + (r.arriving.comp === HOLD ? 'On hold' : (r.arriving.comp ? 'Free stay · ' : '') + 'Booked · ' + (r.arriving.late ? 'was due earlier' : 'arrives today')) + '</small>'
          : r.shiftIn && k === 'arr' ? esc(r.shiftIn.guest) + '<small>Shifting from room ' + r.shiftIn.from + ' today</small>'
          : k === 'dirty' ? '<small>' + (r.shiftIn ? '<b class="warn-t">Needed today: guest shifts from room ' + r.shiftIn.from + '</b><br>' : '') + esc(r.by ? 'Since ' + tShort(r.updated) : 'Clean before next guest') + '</small>' : '<small>' + esc(r.beds) + '</small>';
        var bal = s && s.comp ? '<span class="bal comp">Free · ' + esc(s.comp) + '</span>' : mgr() && s && s.balance > 0 ? '<span class="bal">' + inr(s.balance) + ' due</span>' : '';
        if (r.service) bal += '<span class="hk-tag ' + (r.service.done ? 'done' : '') + '">' + (r.service.done ? '✓ Serviced' : 'Housekeeping') + '</span>';
        var face = { k: k, g: g, label: s && s.shift && s.shift.on <= S.st.today ? 'Shifts to ' + s.shift.room : r.shiftIn && k === 'arr' ? 'From room ' + r.shiftIn.from : KLABEL[k], bal: bal }, nx = r.next, two = '';
        if (nx) {
          var lab = nx.comp === HOLD ? 'On hold next' : 'Arriving today';
          FLIP[r.room] = [face, { k: 'arr', g: (nx.guest ? esc(nx.guest) : 'Next guest') + '<small>' + (nx.guests ? nx.guests + (nx.guests > 1 ? ' guests' : ' guest') + ' · ' : '') + (nx.late ? 'was due earlier' : nx.comp && nx.comp !== HOLD ? 'free stay' : 'booked') + '</small>', label: lab, bal: '' }];
          face = FLIP[r.room][flipPhase()]; two = ', then ' + lab + (nx.guest ? ': ' + nx.guest : '');
        } else delete FLIP[r.room];
        return '<button type="button" class="tile k-' + face.k + '"' + (nx ? ' data-flip="1"' : '') + ' data-room="' + r.room + '" aria-label="Room ' + r.room + ', ' + KLABEL[k] + esc(two) + '">' +
          '<span class="n">' + r.room + '</span><span class="ty">' + esc(r.type) + '</span>' + tileFace(face) + '</button>';
      }).join('') + '</div>' +
      '<div class="legend"><span class="k-ready"><i></i>Ready for guests</span><span class="k-arr"><i></i>Booked, arriving today</span><span class="k-occ"><i></i>Guest staying</span><span class="k-out"><i></i>Leaves today</span><span class="k-dirty"><i></i>Needs cleaning</span></div>';
    flipFit(v);
    if ($('#flp', v)) (function (b) { // tap a side, or swipe across
      var x0 = null, swiped = false;
      var set = function (on) {
        if (on === flipOn) return; flipOn = on; b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
        $$('.tile[data-flip]', v).forEach(function (t) { flipTo(t, FLIP[t.dataset.room][flipPhase()]); t.classList.add('turn'); });
      };
      b.onpointerdown = function (e) { x0 = e.clientX; swiped = false; try { b.setPointerCapture(e.pointerId); } catch (x) { } };
      b.onpointermove = function (e) { if (x0 === null) return; var d = e.clientX - x0; if (Math.abs(d) > 24) { swiped = true; set(d > 0); x0 = e.clientX; } };
      b.onpointerup = b.onpointercancel = function () { x0 = null; };
      b.onclick = function (e) {
        if (swiped) { swiped = false; return; }
        var r = b.getBoundingClientRect(); set(e.detail ? e.clientX > r.left + r.width / 2 : !flipOn); // keyboard: just switch
      };
    })($('#flp', v));
    $('#rf').onclick = function () { refresh(this); };
    if ($('#addi')) $('#addi').onclick = function () { openAdd(null); };
    $$('.tile', v).forEach(function (t) { t.onclick = function () {
      var n = Number(t.dataset.room), r = rooms.filter(function (x) { return x.room === n; })[0];
      if (mgr() && D.on && r && kind(r) === 'ready') return dummyToggle(n); // dummy mode: tap a free room = booked / free again
      openRoom(n);
    }; });
    if ($('#dmy', v)) $('#dmy', v).onclick = function () { var D2 = S.st.dummy || {}; dummySave({ on: !D2.on }, D2.on ? 'Dummy bookings off' : 'Dummy bookings on'); };
  }
  /* Dummy bookings: free rooms shown as Booked (pink) on this screen only. Green switch = on. No details to fill. */
  var DUMMY_NAMES = ['Ramesh Agarwal', 'Sunita Banerjee', 'Gopal Krishna Das', 'Anjali Sharma', 'Subhash Chatterjee', 'Radhika Iyer', 'Madhav Prasad', 'Priya Mukherjee', 'Vikram Malhotra', 'Lalita Devi', 'Arun Kumar Sen', 'Meera Joshi', 'Sanjay Gupta', 'Kavita Rao', 'Nitai Chandra Das', 'Deepa Nair'];
  function dummyGuest(room) { // same name for the room all day, a different one tomorrow
    var key = String(S.st.today) + '|' + room, h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    var n = 1 + (h >> 4) % 3, out = addDays(S.st.today, 1 + (h >> 8) % 3);
    return { name: DUMMY_NAMES[h % DUMMY_NAMES.length], sub: n + (n > 1 ? ' guests' : ' guest') + ' · till ' + esc(dShort(out)) };
  }
  function dummySave(d) {
    var D = S.st.dummy || { on: false, rooms: [] };
    S.st.dummy = { on: d.on != null ? d.on : D.on, rooms: d.rooms || D.rooms }; render(); // show it at once
    return api('deskDummy', d).then(function (r) { S.st.dummy = r; render(); }, function (e) { S.st.dummy = D; render(); toast(errText(e)); });
  }
  function dummyToggle(n) {
    var D = S.st.dummy || { rooms: [] };
    dummySave({ rooms: D.rooms.indexOf(n) >= 0 ? D.rooms.filter(function (x) { return x !== n; }) : D.rooms.concat([n]) });
  }

  /* ---------- sheets (panels) ----------
     A panel stays open until ✕ (or a Save/Done button) closes it. Clicking or tapping outside does nothing,
     and if something was typed, closing (✕, phone back gesture) first asks "Close without saving?". */
  var sheets = [], closingOk = 0, scrim = null;
  function openSheet(title, k) {
    var el = document.createElement('div'); el.className = 'sheet fade'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
    el.innerHTML = '<div class="sheet-in">' + (k ? '<div class="status-band k-' + k + '"></div>' : '') + '<div class="sheet-bar"><h2>' + esc(title) + '</h2><button class="back x" type="button" aria-label="Close">✕</button></div>' +
      '<div class="sheet-ask" hidden><span>Close without saving? What you typed will be lost.</span><button type="button" class="btn btn-quiet sm" data-keep>Keep editing</button><button type="button" class="btn btn-line sm danger" data-drop>Close</button></div><div class="sheet-body"></div></div>';
    if (!scrim) {
      scrim = document.createElement('div'); scrim.className = 'sheet-scrim';
      scrim.onclick = function () { var top = sheets[sheets.length - 1]; if (top) { top.classList.remove('nudge'); void top.offsetWidth; top.classList.add('nudge'); } toast('Use ✕ to close'); };
      document.body.appendChild(scrim);
    }
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    sheets.push(el);
    try { history.pushState({ sheet: sheets.length }, ''); } catch (e) {}
    el.addEventListener('input', function (e) { if (e.target.matches('input,textarea,select')) el.dataset.dirty = '1'; });
    el.addEventListener('change', function (e) { if (e.target.matches('input,textarea,select')) el.dataset.dirty = '1'; });
    el.addEventListener('click', function (e) { if (e.target.closest('.seg button,.field button,[data-seg] button,.pick button,.items button')) el.dataset.dirty = '1'; });
    $('.back', el).onclick = function () { askClose(el); };
    $('[data-keep]', el).onclick = function () { $('.sheet-ask', el).hidden = true; };
    $('[data-drop]', el).onclick = function () { el.dataset.dirty = ''; closingOk++; history.back(); };
    return $('.sheet-body', el);
  }
  function askClose(el) {
    if (el.dataset.dirty === '1') { var a = $('.sheet-ask', el); a.hidden = false; a.scrollIntoView({ block: 'nearest' }); return; }
    closingOk++; history.back();
  }
  function popSheet() { var el = sheets.pop(); if (el) el.remove(); if (!sheets.length) { document.body.style.overflow = ''; if (scrim) { scrim.remove(); scrim = null; } } }
  function closeSheet() { if (sheets.length) { closingOk++; history.back(); } }
  function closeAllSheets() { while (sheets.length) popSheet(); }
  window.addEventListener('popstate', function (e) {
    var target = (e.state && e.state.sheet) || 0;
    if (sheets.length <= target) return;
    if (closingOk > 0) closingOk = Math.max(0, closingOk - 1);
    else { // phone back gesture / browser back: don't lose what was typed
      var top = sheets[sheets.length - 1];
      if (top && top.dataset.dirty === '1' && sheets.length - target === 1) {
        try { history.pushState({ sheet: sheets.length }, ''); } catch (er) {}
        askClose(top); return;
      }
    }
    while (sheets.length > target) popSheet();
    if (!sheets.length) refresh();
  });
  function after(n) { var k = Math.min(n, sheets.length); if (!k) return; closingOk += 1; history.go(-k); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheets.length) { e.preventDefault(); askClose(sheets[sheets.length - 1]); } });

  /* ---------- Housekeeping checklist: every line ticked (or an option picked) before Done / Room ready ---------- */
  function openHkCheck(room, kind, send) {
    var ro = roomOf(room) || {}, twin = /twin|single/i.test(String(ro.type || '') + ' ' + String(ro.beds || ''));
    var list = ((S.st && S.st.hk && S.st.hk[kind]) || []).map(function (l) { // twin rooms: 2 single beds, so single sheets and covers
      if (!l[3] || !twin) return l;
      var d = {}; Object.keys(l[3]).forEach(function (k) { if (/\(king size\)/.test(k)) d[k.replace('(king size)', '(single)')] = l[3][k] * 2; else d[k] = l[3][k]; });
      return [l[0], l[1], l[2], d];
    }), body = openSheet((kind === 'out' ? 'Clean after check-out' : 'Housekeeping') + ' · Room ' + room, kind === 'out' ? 'dirty' : '');
    var got = {};
    body.innerHTML = '<p class="small">' + (kind === 'out' ? 'Everything fresh for the next guest. Tick each line when it is done.' : 'Guest is staying on. Tick each line, and pick what you changed.') + '</p>' +
      '<div class="hkc">' + list.map(function (l) {
        return l[2] ? '<div class="hkc-row opt" data-k="' + esc(l[0]) + '"><span class="hkc-l">' + esc(l[1]) + '</span>' + seg('hk-' + l[0], l[2], '') +
            (l[3] ? '<div class="hkc-lin" id="lin-' + esc(l[0]) + '" hidden><small class="small">How many fresh ones went in, and how many used ones came out (a guest may keep one).</small>' + Object.keys(l[3]).map(function (k) {
              return '<div class="lc-row hk-io"><span>' + esc(k) + '</span><span class="hk-q"><small>Fresh in</small><span class="lc-q"><button type="button" data-d="-1" aria-label="Fewer fresh">−</button><input class="input" type="number" inputmode="numeric" min="0" max="20" data-lk="' + esc(k) + '" value="' + l[3][k] + '" aria-label="Fresh ' + esc(k) + ' put in"><button type="button" data-d="1" aria-label="More fresh">+</button></span></span>' +
                '<span class="hk-q"><small>Used out</small><span class="lc-q"><button type="button" data-d="-1" aria-label="Fewer used">−</button><input class="input" type="number" inputmode="numeric" min="0" max="20" data-lo="' + esc(k) + '" value="' + l[3][k] + '" aria-label="Used ' + esc(k) + ' taken out"><button type="button" data-d="1" aria-label="More used">+</button></span></span></div>'; }).join('') +
              '<div class="hk-src"><span class="small">Fresh ones from</span>' + seg('src-' + l[0], ['Clean store', 'Reuse'], 'Clean store') + '</div>' +
              '<div class="hk-src"><span class="small">Used ones go</span>' + seg('dest-' + l[0], ['To wash', 'Keep for reuse'], 'To wash') + '</div>' +
              '<small class="small">Pillows and blankets are never washed: used ones always go back to the store.</small></div>' : '') + '</div>'
          : '<button type="button" class="hkc-row tick" data-k="' + esc(l[0]) + '" aria-pressed="false"><i aria-hidden="true"></i><span class="hkc-l">' + esc(l[1]) + '</span></button>';
      }).join('') + '</div>' +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-ok big-cta" id="go" type="button" disabled></button>';
    function upd() {
      var left = list.filter(function (l) { return l[2] ? !got[l[0]] : got[l[0]] !== true; }).length, go = $('#go', body);
      go.disabled = left > 0;
      go.textContent = left ? left + (left > 1 ? ' things' : ' thing') + ' left to tick' : (kind === 'out' ? 'Room is ready' : 'Housekeeping done');
      list.forEach(function (l) { var row = $('[data-k="' + l[0] + '"]', body); if (row) row.classList.toggle('ok', l[2] ? !!got[l[0]] : got[l[0]] === true); });
    }
    $$('.hkc-row.tick', body).forEach(function (b) { b.onclick = function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); got[b.dataset.k] = on; upd(); }; });
    wireSegs(body, function () { list.forEach(function (l) { if (l[2]) { var v = segVal(body, 'hk-' + l[0]); if (v) got[l[0]] = v; if (l[3]) $('#lin-' + l[0], body).hidden = got[l[0]] !== l[2][0]; } }); upd(); });
    $$('.hkc-lin .lc-q', body).forEach(function (w) { w.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var i = $('input', w); i.value = Math.max(0, Math.min(20, (Number(i.value) || 0) + Number(b.dataset.d))); }; });
    upd();
    function linen() { list.forEach(function (l) { if (!l[3]) return; var o = {}, u = {}; $$('#lin-' + l[0] + ' input[data-lk]', body).forEach(function (i) { var n = Math.round(Number(i.value) || 0); if (n > 0) o[i.dataset.lk] = n; });
      $$('#lin-' + l[0] + ' input[data-lo]', body).forEach(function (i) { var n = Math.round(Number(i.value) || 0); if (n > 0) u[i.dataset.lo] = n; });
      var on = got[l[0]] === l[2][0]; got['linen_' + l[0]] = on ? o : {}; got['out_' + l[0]] = on ? u : {};
      got['src_' + l[0]] = segVal(body, 'src-' + l[0]) === 'Reuse' ? 'reuse' : 'store'; got['dest_' + l[0]] = segVal(body, 'dest-' + l[0]) === 'Keep for reuse' ? 'reuse' : 'wash'; }); return got; }
    $('#go', body).onclick = function () { var x = this; if (x.disabled) return; busy(x, true); send(linen()).then(function (r) { closeSheet(); return r; }, function (e) { busy(x, false); $('#err', body).textContent = errText(e); vibrate(); }); };
  }

  /* ---------- Room panel ---------- */
  function openRoom(n) {
    var r = roomOf(n); if (!r) return;
    var k = kind(r), body = openSheet('Room ' + r.room + ' · ' + r.type, k);
    if (r.status === 'Occupied' && r.stay) { body.innerHTML = '<div class="loading">Loading bill…</div>'; loadStay(body, r.stay.id); return; }
    if (r.status === 'Needs cleaning') {
      body.innerHTML = '<div class="note"><b>Needs cleaning</b>' + esc(r.by ? 'Marked by ' + r.by + ' · ' + tShort(r.updated) : 'Clean this room before the next guest.') + '</div>' +
        '<button class="btn btn-ok big-cta" id="cl" type="button">Open cleaning checklist</button><button class="btn btn-line" id="rl" type="button">Bedding &amp; towels in this room</button><p class="small">Tick every line of the checklist. Then the room turns green and can be given to a guest.</p>' +
        (mgr() && S.st.backToReady ? '<button class="btn btn-line" id="br" type="button">Back to ready (room was not used)</button><p class="small">For a room nobody used, e.g. a guest moved out of it straight away. No cleaning checklist; it is noted in the housekeeping log.</p>' : '');
      if ($('#br', body)) $('#br', body).onclick = function () {
        var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again: Room ' + r.room + ' back to ready'; return; }
        busy(b, true);
        api('deskRoomStatus', { room: r.room, status: 'Ready', asIs: true }).then(function () { vibrate(); toast('Room ' + r.room + ' is ready again'); closeSheet(); refresh(); }, function (e) { busy(b, false); toast(errText(e)); });
      };
      $('#rl', body).onclick = function () { openRoomLinen(r.room); };
      $('#cl', body).onclick = function () {
        openHkCheck(r.room, 'out', function (check) { return api('deskRoomStatus', { room: r.room, status: 'Ready', check: check }).then(function () { vibrate(); toast('Room ' + r.room + ' is ready'); closeSheet(); refresh(); }); });
      };
      return;
    }
    if (r.shiftIn) {
      body.innerHTML = '<div class="note gold"><b>' + esc(r.shiftIn.guest) + ' shifts here from room ' + r.shiftIn.from + ' today</b>This room is ready. When the guest has moved, open the stay and tap “Shift now”.</div>' +
        '<button class="btn btn-gold big-cta" id="si" type="button">Open the stay in room ' + r.shiftIn.from + '</button><button class="btn btn-line" id="rl" type="button">Bedding &amp; towels in this room</button>';
      $('#si', body).onclick = function () { $('h2', body.parentNode).textContent = 'Room ' + r.shiftIn.from; body.innerHTML = '<div class="loading">Loading bill…</div>'; loadStay(body, r.shiftIn.stay); };
      $('#rl', body).onclick = function () { openRoomLinen(r.room); };
      return;
    }
    body.innerHTML = (r.arriving && r.arriving.comp === HOLD ? '<div class="note gold"><b>On hold for: ' + esc(r.arriving.guest) + '</b>' + (mgr() ? 'When the guest is here, open the hold and fill in the details. <button class="linkbtn" type="button" id="ob">Open hold</button>' : '') + '</div>' : r.arriving ? '<div class="note gold"><b>Booked: ' + esc(r.arriving.guest) + '</b>' + (r.arriving.late ? 'This booking was due earlier and has not checked in.' : 'Arrives today.') +
        (mgr() ? ' <button class="linkbtn" type="button" id="ob">Open booking</button>' : '') + '</div>' : '') +
      '<div class="note"><b>Ready for guests</b>' + esc(r.beds) + (mgr() ? ' · usual rate ' + inr(r.rate) + ' per night' : '') + '</div>' +
      (mgr() ? '<button class="btn ' + (r.arriving ? 'btn-line' : 'btn-gold big-cta') + '" id="ci" type="button">' + (r.arriving ? 'Check in a walk-in guest instead' : 'Check in a guest') + '</button><button class="btn btn-line" id="hold" type="button">Hold this room for someone</button>' : '') +
      '<button class="btn btn-quiet" id="dirty" type="button">Mark as needs cleaning</button><button class="btn btn-line" id="rl" type="button">Bedding &amp; towels in this room</button>';
    if (mgr()) { $('#ci', body).onclick = function () { openCheckIn(r); }; $('#hold', body).onclick = function () { openHold({ rooms: r.arriving ? [] : [r.room] }); }; }
    $('#rl', body).onclick = function () { openRoomLinen(r.room); };
    if ($('#ob', body)) $('#ob', body).onclick = function () { openBooking(r.arriving.id); };
    $('#dirty', body).onclick = function () { var b = this; busy(b, true); api('deskRoomStatus', { room: r.room, status: 'Needs cleaning' }).then(function () { toast('Room ' + r.room + ' marked for cleaning'); closeSheet(); }, function (e) { busy(b, false); toast(errText(e)); }); };
  }

  function loadStay(body, id) {
    return api('deskStay', { id: id }).then(function (r) { drawStay(body, r.stay); }, function (e) { body.innerHTML = '<div class="note"><b>Could not load</b>' + esc(errText(e)) + '</div>'; });
  }

  /* the guest's own laundry on the room and check-out screens */
  function clStay(s, out) {
    var L = (s.clothes || []).filter(function (x) { return !out || x.clear === false || (mgr() && !x.billed && !s.comp); }); if (!L.length) return '';
    return '<div class="note' + (out ? ' gold' : '') + '"><b>' + (out ? 'Guest laundry: check before the guest leaves' : 'Guest laundry') + '</b>' + L.map(function (x) {
      return esc(x.tag) + ' · ' + x.pieces + (x.pieces === 1 ? ' piece' : ' pieces') + ' · ' + (x.clear ? 'all received' : { 'Waiting for approval': 'not taken by the laundry yet', 'At laundry': 'at the laundry', 'Return to check': 'back, not counted yet', 'Part returned': 'some not back yet' }[x.status] || 'difference to check') + (mgr() && !s.comp ? (x.billed ? ' · on the bill' : ' · <b class="warn-t" style="display:inline">not on the bill</b>') : ''); }).join('<br>') + (out ? '' : '<br><button class="linkbtn" type="button" id="cl-go">Open guest laundry →</button>') + '</div>';
  }
  /* bought for the guest: we paid at a shop, the guest pays back the same amount; no GST, not in the bill total */
  function dueOf(s) { return (Number(s.balance) || 0) + (Number(s.buyDue) || 0); } // all the guest still has to pay: room bill + purchases (owner, 31 Dec 2026)
  function buyLine(p) { var n = NikadiBill.buyName(p.what); return '<span class="t">' + esc(n.t) + (p.photo ? ' 📷' : '') + '</span><span class="d">' + (n.d ? esc(n.d) + ' · ' + esc(n.day) + '<br>' : '') + 'Purchased for the guest, no GST · ' + esc(tShort(p.at)) + ' · ' + esc(p.by) + '</span>'; }
  function buyRows(s) { // inside the room's bill: the purchases, the full total, and what was paid for them
    var L = s.bought || []; if (!L.length) return '';
    return L.map(function (p) { return '<div class="bl tap" data-bgt="' + esc(p.id) + '">' + buyLine(p) + '<span class="a">' + inr(p.amount) + '</span></div>'; }).join('') +
      '<div class="bl sum"><span class="t">Total to pay</span><span class="d">Room and extras + purchases</span><span class="a">' + inr(s.roomTotal + s.extras + L.reduce(function (a, p) { return a + p.amount; }, 0)) + '</span></div>' +
      L.map(function (p) { return p.pays.map(function (x) { return '<div class="bl paid"><span class="t">Paid for ' + esc(NikadiBill.buyName(p.what).t) + ' · ' + esc(x.method) + '</span><span class="d">' + esc(tShort(x.at)) + ' · ' + esc(x.by) + (x.ref ? ' · Ref ' + esc(x.ref) : '') + '</span><span class="a">− ' + inr(x.amount) + '</span></div>'; }).join(''); }).join('');
  }
  function boughtBox(s, out) {
    var L = (s.bought || []).filter(function (p) { return !out || !p.paidAt; }), due = L.reduce(function (a, p) { return a + p.left; }, 0); if (!L.length) return '';
    return '<div class="bill bgt"><h3>Purchased for the guest <small>no GST' + (out && !s.comp ? ', added to the amount below' : '') + '</small></h3>' + L.map(function (p) {
      return '<div class="bl' + (out ? '' : ' tap') + '" data-bgt="' + esc(p.id) + '"><span class="t">' + esc(NikadiBill.buyName(p.what).t) + (p.photo ? ' 📷' : '') + '</span><span class="d">' + (NikadiBill.buyName(p.what).d ? esc(NikadiBill.buyName(p.what).d + ' · ' + NikadiBill.buyName(p.what).day) + '<br>' : '') + esc(tShort(p.at)) + ' · ' + esc(p.by) + ' · ' + (p.paidAt ? 'paid by ' + esc(p.method) : '<b class="warn-t">not paid yet</b>') + '</span><span class="a">' + inr(p.amount) + '</span></div>'; }).join('') +
      (due ? '<div class="bl due"><span class="t">Guest still pays for these</span><span class="a">' + inr(due) + '</span></div><button class="' + (s.comp ? 'btn btn-gold' : 'linkbtn') + '" type="button" id="bgt-pay" data-due="' + due + '"' + (s.comp ? '' : ' style="margin:12px 20px 16px"') + '>Take ' + (s.comp ? '' : 'only ') + inr(due) + ' for these' + (s.comp ? '' : ' now') + '</button>' : '') + '</div>';
  }
  function openBought(s, parentBody) {
    var body = openSheet('Purchased for the guest · Room ' + s.room), photo = null;
    body.innerHTML = field('What did we purchase', '<input class="input" id="bg-w" maxlength="120" placeholder="e.g. Medicine from the pharmacy">', true) + field('Price at the shop (₹)', '<input class="input" id="bg-a" inputmode="numeric">', true) +
      '<div class="field"><span>Photo of the shop bill</span><label class="btn btn-line ph-add" id="bg-l">📷 Take a photo<input type="file" accept="image/*" id="bg-f" hidden></label><div class="ph-grid" id="bg-p"></div></div>' +
      shopBox() + '<div id="bg-s" hidden>' + field('Which shop do we owe', '<input class="input" id="bg-sn" maxlength="60" placeholder="e.g. Mayapur Pharmacy">', true) + '</div><div class="field"><span>The guest pays</span>' + seg('bg-pay', ['Now', 'At check-out'], 'Now') + '</div><div id="bg-m"><div class="field"><span>Paid by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + refField('bg-r') + '</div>' +
      '<div class="note"><b>No GST</b>Write only the exact shop price, nothing added. It is added to the guest’s bill and to the amount to pay.</div><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button>';
    function lab() { $('#bg-s', body).hidden = segVal(body, 'shopPot') !== 'Not paid yet'; var now = segVal(body, 'bg-pay') === 'Now', a = Number($('#bg-a', body).value.replace(/\D/g, '')) || 0; $('#bg-m', body).hidden = !now; $('#go', body).textContent = now ? 'Save · received ' + inr(a) : 'Save · collect ' + inr(a) + ' at check-out'; }
    wireSegs(body, lab); $('#bg-a', body).oninput = lab; lab();
    $('#bg-f', body).onchange = function () { var f = this.files[0]; if (!f) return; shrinkPhoto(f).then(function (p) { photo = p; $('#bg-p', body).innerHTML = '<img src="' + p.url + '" alt="Shop bill" style="width:110px;border-radius:8px">'; }, function () { toast('Could not read this photo'); }); };
    $('#go', body).onclick = function () {
      var now = segVal(body, 'bg-pay') === 'Now';
      submit(this, $('#err', body), 'deskBoughtSave', { stay: s.id, shopPot: segVal(body, 'shopPot'), shop: $('#bg-sn', body).value, what: $('#bg-w', body).value, amount: $('#bg-a', body).value.replace(/\D/g, ''), pay: now ? 'now' : 'later', method: now ? segVal(body, 'method') : '', ref: now ? $('#bg-r', body).value : '', photo: photo ? photo.data : '' }, function (r) { vibrate(); toast(now ? 'Saved and received' : 'Saved: collect it at check-out'); closeSheet(); drawStay(parentBody, r.stay); refresh(); });
    };
  }
  /* Prasadam for a room: which day (also one already taken), how many, paid now or on the bill. Same list and prices as the website */
  function openCoupons(s, parentBody) {
    var body = openSheet('Prasadam · Room ' + s.room); body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskCoupons', {}).then(function (r) {
      var L = r.list, off = r.off || [], T = S.st.today, late = new Date(Date.now() + 198e5).toISOString().slice(11, 16) > '10:00', DAY = { 'Taken yesterday': addDays(T, -1), 'Taking today': T, 'Needs tomorrow': addDays(T, 1), 'Another day': '' };
      if (s.checkin > DAY['Taken yesterday']) delete DAY['Taken yesterday'];
      body.innerHTML = '<div class="field"><span>For which day <i>*</i></span>' + seg('cp-w', Object.keys(DAY), 'Taking today') + '</div><div id="cp-o" hidden>' + field('Date', '<input class="input" type="date" id="cp-d" min="' + (s.checkin < T ? s.checkin : T) + '" value="' + T + '">') + '</div><p class="small" id="cp-t"></p><p class="note gold" id="cp-k" hidden><b>Ekadashi</b>Our coupon service is off that day. Pick another day.</p>' +
        (approver() ? '<button class="btn btn-line" type="button" id="cp-e">Change prices (also on the website)</button>' : '') +
        L.map(function (k) { return '<div class="cpk"><h3>' + esc(k.name) + '</h3>' + k.rows.map(function (x) {
          return '<div class="cpr"><span><b>' + esc(x.name) + '</b><small>' + esc(x.time) + (x.deliver && k.delivery ? '<br>+ ' + inr(k.delivery) + ' delivery once, any number' : '') + '</small></span>' + (x.price ? '<span class="cpp">' + inr(x.price) + '</span>' : '<input class="input cpi" data-own="' + esc(x.key) + '" inputmode="numeric" placeholder="₹ each" aria-label="Price of ' + esc(k.name + ' ' + x.name) + '">') +
            '<span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" data-k="' + esc(x.key) + '" data-p="' + x.price + '"' + (x.deliver ? ' data-dl="' + k.id + '"' : '') + ' inputmode="numeric" placeholder="0" aria-label="' + esc(k.name + ' ' + x.name) + '"><button type="button" data-d="1" aria-label="More">+</button></span></div>'; }).join('') + '</div>'; }).join('') +
        '<div class="field"><span>Has the guest paid</span>' + seg('cp-pay', ['Paid now', 'Put on the bill'], 'Paid now') + '</div><div id="cp-m"><div class="field"><span>The guest paid by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + refField('bg-r') + '</div>' + shopBox() + '<div class="note"><b>No GST</b>It is added to the guest’s bill and to the amount to pay.</div>' +
        '<div class="clsum"><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go"></button></div>';
      function own(k) { var i = $('[data-own="' + k + '"]', body); return i ? Number(i.value.replace(/\D/g, '')) || 0 : 0; }
      function day() { var w = segVal(body, 'cp-w'); return DAY[w] || $('#cp-d', body).value; }
      function sum() {
        var n = 0, a = 0, fee = {}, d = day(), now = segVal(body, 'cp-pay') === 'Paid now'; $$('input[data-k]', body).forEach(function (i) { var q = Number(i.value) || 0; n += q; a += q * (Number(i.dataset.p) || own(i.dataset.k)); if (q && i.dataset.dl) fee[i.dataset.dl] = 1; });
        L.forEach(function (k) { if (fee[k.id]) a += k.delivery || 0; });
        $('#cp-o', body).hidden = segVal(body, 'cp-w') !== 'Another day'; $('#cp-m', body).hidden = !now;
        $('#go', body).textContent = !n ? 'Add the prasadam above' : now ? 'Save · received ' + inr(a) : 'Save · ' + inr(a) + ' on the bill';
        var ek = d >= T && off.indexOf(d) >= 0; $('#cp-k', body).hidden = !ek; $('#go', body).disabled = !n || ek || !d;
        $('#cp-t', body).textContent = !d ? '' : 'For ' + dShort(d) + '. ' + (d < T ? 'Already taken: only written down.' : d === T && late ? 'It is after 10 AM: if they have not got it yet, check that lunch is still available.' : '');
      }
      wireSegs(body, sum); clothWire(body, sum); $$('[data-own]', body).forEach(function (i) { i.oninput = sum; }); $('#cp-d', body).onchange = sum; sum();
      if ($('#cp-e', body)) $('#cp-e', body).onclick = function () { openCouponPrices(L, function () { closeSheet(); openCoupons(s, parentBody); }); };
      $('#go', body).onclick = function () {
        var it = {}, pr = {}, now = segVal(body, 'cp-pay') === 'Paid now'; $$('input[data-k]', body).forEach(function (i) { if (Number(i.value) > 0) { it[i.dataset.k] = Number(i.value); if (own(i.dataset.k)) pr[i.dataset.k] = own(i.dataset.k); } });
        submit(this, $('#err', body), 'deskCouponSave', { stay: s.id, shopPot: segVal(body, 'shopPot'), day: day(), items: it, prices: pr, pay: now ? 'now' : 'later', method: now ? segVal(body, 'method') : '', ref: now ? $('#bg-r', body).value : '' }, function (r) { vibrate(); toast(now ? 'Saved and paid' : 'Saved: it is on the guest’s bill'); closeSheet(); drawStay(parentBody, r.stay); refresh(); });
      };
    }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  function openCouponPrices(L, done) {
    var body = openSheet('Prasadam prices and timings');
    body.innerHTML = '<p class="small">What you save here shows on the website too. Leave a price empty if you are not sure: guests then read “price from reception”.</p>' + L.map(function (k) { return '<div class="cpk"><h3>' + esc(k.name) + '</h3>' + k.rows.map(function (x) { return '<div class="cpr ed" data-r="' + esc(x.key) + '"><b>' + esc(x.name) + '</b><input class="input" data-f="time" maxlength="40" value="' + esc(x.time) + '" aria-label="Time"><input class="input" data-f="price" inputmode="numeric" placeholder="₹" value="' + (x.price || '') + '" aria-label="Price"></div>'; }).join('') +
      (k.delivery != null ? '<div class="cpr ed" data-r="' + esc(k.id) + '.delivery"><b>Delivery charge</b><span class="small">Lunch Thali, once per order. 0 = free</span><input class="input" data-f="price" inputmode="numeric" placeholder="₹" value="' + k.delivery + '" aria-label="Delivery charge"></div>' : '') + '</div>'; }).join('') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button>';
    $('#go', body).onclick = function () { var o = {}; $$('[data-r]', body).forEach(function (r) { var t = $('[data-f=time]', r); o[r.dataset.r] = { time: t ? t.value.trim() : '', price: Number($('[data-f=price]', r).value.replace(/\D/g, '')) || 0 }; }); submit(this, $('#err', body), 'deskCouponPrices', { rows: o }, function () { toast('Saved. The website shows it too.'); closeSheet(); if (done) done(); }); };
  }
  function couponPanel() { // Today page: coupons that are paid but not in the guest's hand yet
    var L = S.st.couponsOpen || []; if (!L.length) return '';
    return '<div class="panel" id="cpn-p"><div class="sec-h"><h2>Prasadam to give <em class="badge">' + L.length + '</em></h2></div><div class="list">' + L.map(function (x) { return '<div class="bl cpo"><span class="t"><b>Room ' + esc(x.room) + ' · ' + esc(x.guest) + '</b><small>' + (x.day === S.st.today ? '<b class="warn-t">Today</b>' : esc(dShort(x.day))) + ' · ' + esc(x.what) + (x.due ? ' · <b class="warn-t">' + inr(x.due) + ' on the bill</b>' : '') + '</small></span><button class="btn btn-line" type="button" data-cpg="' + esc(x.id) + '">Given</button></div>'; }).join('') + '</div></div>';
  }
  function wireCouponPanel(v) { $$('[data-cpg]', v).forEach(function (b) { b.onclick = function () { busy(b, true); api('deskCouponGiven', { id: b.dataset.cpg }).then(function () { vibrate(); toast('Given to the guest'); refresh(); }, function (e) { busy(b, false); toast(errText(e)); }); }; }); }
  function openBoughtPay(s, due, done) {
    var body = openSheet('Purchased for the guest · Room ' + s.room);
    body.innerHTML = '<div class="calc">To collect: <b>' + inr(due) + '</b></div><div class="field"><span>Paid by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + refField('bg-r') + '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Received ' + inr(due) + '</button>';
    wireSegs(body);
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskBoughtPay', { stay: s.id, method: segVal(body, 'method'), ref: $('#bg-r', body).value }, function (r) { vibrate(); toast(inr(due) + ' received'); closeSheet(); done(r.stay); refresh(); }); };
  }
  function openBoughtOne(p, s, parentBody) {
    var body = openSheet(p.what), can1 = approver() || (!p.paidAt && p.by === S.me.name);
    body.innerHTML = '<dl class="facts"><div><dt>Shop price</dt><dd>' + inr(p.amount) + '</dd></div><div><dt>Purchased</dt><dd>' + esc(tShort(p.at)) + '<small> · ' + esc(p.by) + '</small></dd></div><div><dt>Guest</dt><dd>' + (p.paidAt ? 'Paid by ' + esc(p.method) + (p.ref ? ' ' + esc(p.ref) : '') + '<small> · ' + esc(tShort(p.paidAt)) + ', ' + esc(p.paidTo) + '</small>' : p.pays.length ? inr(p.amount - p.left) + ' paid, ' + inr(p.left) + ' not paid yet' : 'Not paid yet') + '</dd></div>' + (p.pot ? '<div><dt>The shop</dt><dd>' + (p.pot === 'Not paid yet' ? 'See “Shops we owe”' : 'Paid from ' + esc(p.pot)) + '</dd></div>' : '') + '</dl>' + (p.photo ? '<div id="bg-ph" class="small">Loading the shop bill…</div>' : '') +
      '<p class="err" id="err" role="alert"></p>' + (can1 ? '<button class="btn btn-danger" type="button" id="bg-x">Remove</button>' : '<p class="small">Only a manager can remove this.</p>');
    if (p.photo) api('deskBoughtPhoto', { id: p.id }).then(function (r) { $('#bg-ph', body).innerHTML = '<img src="' + r.data + '" alt="Shop bill" style="max-width:100%;border-radius:10px">'; }, function () { $('#bg-ph', body).textContent = 'Could not load the photo.'; });
    if (can1) $('#bg-x', body).onclick = function () { var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = p.pays.length ? 'Give ' + inr(p.amount - p.left) + ' back and tap again' : 'Tap again to remove'; return; } submit(b, $('#err', body), 'deskBoughtRemove', { id: p.id }, function (r) { toast('Removed'); closeSheet(); drawStay(parentBody, r.stay); refresh(); }); };
  }
  function drawStay(body, s) {
    var m = mgr(), inHouse = s.status === 'In house';
    var h = '<div class="hrow"><div><p class="kicker">' + (inHouse ? (s.leavesToday ? 'Leaves today' : 'Staying') : 'Checked out') + '</p><h2 style="font-size:1.9rem">' + esc(s.guest) + '</h2></div></div>' +
      '<dl class="facts"><div><dt>Guests</dt><dd>' + s.guests + '</dd></div><div><dt>Nights</dt><dd>' + s.nights + '</dd></div>' +
      '<div><dt>Check-in</dt><dd>' + esc(dShort(s.checkin)) + '</dd></div><div><dt>Check-out</dt><dd>' + esc(dShort(s.checkout)) + '</dd></div>' +
      (m ? '<div><dt>Phone</dt><dd>' + (s.phone ? '<a href="tel:' + esc(nkPhoneTel(s.phone)) + '">' + esc(nkPhoneShow(s.phone)) + '</a>' : '—') + '</dd></div><div><dt>Checked in by</dt><dd>' + esc(s.inBy) + '</dd></div>' : '') +
      '</dl>';
    if (s.comp) h += '<div class="note comp-note"><b>Free stay · ' + esc(s.comp) + '</b>' + (s.compRef ? esc(s.compRef) : 'No charge') + ' · items given are counted and taken from stock</div>';
    if (m && s.companions && s.companions.length) h += '<div class="note"><b>Other guests in the room</b>' + s.companions.map(esc).join(' · ') + '</div>';
    h += legBox(s);
    if (s.member) h += memberBox(s.member, false);
    if (s.service) h += serviceBox(s.service);
    if (inHouse) h += kitBox(s);
    if (inHouse) h += '<button class="btn btn-line" type="button" id="b-extra">Extra bedding &amp; towels (not on the bill)</button>';
    h += '<button class="btn btn-quiet" type="button" id="b-rl">Bedding &amp; towels in this room</button>';
    if (inHouse && (can('laundry') || m)) h += '<div class="btns">' + (can('laundry') ? '<button class="btn btn-line" type="button" id="b-cl">Laundry Service</button>' : '') + (m ? '<button class="btn btn-line" type="button" id="b-cp">Prasadam</button>' : '') + '</div>';
    if (can('laundry')) h += clStay(s, false);
    if (m && s.notes) h += '<div class="note"><b>Notes</b>' + esc(s.notes) + '</div>';
    if (m && s.booking) h += '<button class="linkbtn" type="button" id="b-bk">From booking ' + esc(s.booking) + ' →</button>';
    if (m) h += '<button class="idc-room ' + (s.ids ? 'has' : 'none') + '" type="button" id="b-ids">' + ICON.idcopy + '<span><b>ID copies' + (s.ids ? ' · ' + s.ids + (s.ids === 1 ? ' ID' : ' IDs') + ' taken' : '') + '</b><small>' + (s.ids ? 'Open, add more or print on A4' : 'No ID saved yet for this stay · add Aadhaar, licence or passport') + '</small></span><i aria-hidden="true">›</i></button>';
    if (s.drive) h += '<a class="linkbtn" href="' + esc(s.drive) + '" target="_blank" rel="noopener">Open this stay in Google Drive (details, bill, IDs) →</a>';
    if (m && s.comp) {
      h += '<div class="bill"><h3>Items given (free stay)</h3>' + (s.charges.length ? s.charges.map(function (c) {
        return '<div class="bl tap" data-charge="' + esc(c.id) + '"><span class="t">' + esc(itemQty(c)) + freeTag(c.note && freeWhy(c.note)) + '</span><span class="d">' + esc(tShort(c.at)) + ' · ' + esc(c.by) + (c.note ? ' · ' + esc(c.note) : '') + '</span></div>';
      }).join('') : '<div class="bl"><span class="d">Nothing given yet</span></div>') + '</div>' +
        '<div class="btns">' + (inHouse ? '<button class="btn btn-gold" id="b-add" type="button">Add item</button><button class="btn btn-line" id="b-shift" type="button">Extend / shift room</button><button class="btn btn-quiet" id="b-edit" type="button">Edit</button><button class="btn btn-quiet" id="b-out" type="button">Check out</button>' : '') + '</div>';
      if (inHouse && s.undoIn && mgr()) h += undoInBox(s.undoIn, s.undoInRooms, !!s.booking);
      if (!inHouse && s.undo) h += s.undo === 'ok' ? '<div class="undo-box"><b>Checked out by mistake?</b><span>If the guest is still staying, bring the room back.</span><button class="btn btn-line" id="b-undo" type="button">' + (rcp() ? 'Ask manager to reverse check-out' : 'Reverse check-out') + '</button></div>' : '';
    } else if (m) {
      h += '<div class="bill"><h3>Bill</h3>' +
        (s.legs ? s.legs.filter(function (g) { return g.nights > 0; }).map(function (g) { return '<div class="bl sum"><span class="t">Room ' + g.room + ' · ' + nn(g.nights) + ' × ' + inr(g.rate) + '</span><span class="d">' + esc(dShort(g.from)) + ' to ' + esc(dShort(g.to)) + (g.done ? '' : ' · planned') + (s.rateNote ? ' · ' + esc(s.rateNote) : '') + '</span><span class="a">' + inr(g.nights * g.rate) + '</span></div>'; }).join('') : '<div class="bl sum"><span class="t">Room · ' + s.nights + (s.nights > 1 ? ' nights' : ' night') + ' × ' + inr(s.rate) + '</span><span class="d">' + esc(s.rateNote || 'Agreed rate per night') + '</span><span class="a">' + inr(s.roomTotal + (s.discount || 0)) + '</span></div>') + (s.discount ? '<div class="bl paid"><span class="t">' + esc(s.discText) + '</span><span class="a">− ' + inr(s.discount) + '</span></div>' : '') +
        s.charges.map(function (c) {
          return '<div class="bl tap' + (S.st.fine && c.item === S.st.fine.item ? ' fine' : '') + '" data-charge="' + esc(c.id) + '"><span class="t">' + (c.mats ? esc(itemQty(c)) : esc(c.item) + ' × ' + c.qty) + (isFree(c) ? freeTag(c.note && freeWhy(c.note)) : '') + '</span>' +
            '<span class="d">' + esc(tShort(c.at)) + ' · ' + esc(c.by) + (c.note ? ' · ' + esc(c.note) : '') + '</span><span class="a">' + (isFree(c) ? '₹0' : inr(c.total)) + '</span></div>';
        }).join('') +
        '<div class="bl sum"><span class="t">Total</span><span class="d">Room ' + inr(s.roomTotal) + ' + extras ' + inr(s.extras) + '</span><span class="a">' + inr(s.roomTotal + s.extras) + '</span></div>' + buyRows(s) +
        s.payments.map(function (p) {
          return '<div class="bl ' + (p.amount < 0 ? 'refund' : 'paid') + (p.method === 'From advance' ? '' : ' tap') + '" data-pay="' + esc(p.id) + '"><span class="t">' + (p.method === 'From advance' ? 'Advance (booking)' : (p.amount < 0 ? 'Refunded · ' : 'Paid · ') + esc(p.method)) + '</span><span class="d">' + esc(tShort(p.at)) + ' · ' + esc(p.by) + (p.ref ? ' · Ref ' + esc(p.ref) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</span><span class="a">' + (p.amount < 0 ? '+ ' + inr(-p.amount) : '− ' + inr(p.amount)) + '</span></div>';
        }).join('') +
        '<div class="bl due"><span class="t">' + (dueOf(s) > 0 ? 'Balance due' : dueOf(s) < 0 ? 'Refund due to guest' : 'Fully paid') + '</span>' + (s.buyDue > 0 && dueOf(s) > 0 ? '<span class="d">' + (s.balance > 0 ? 'Room ' + inr(s.balance) + ' + purchases ' + inr(s.buyDue) : 'For the purchases') + '</span>' : '') + '<span class="a">' + inr(Math.abs(dueOf(s))) + '</span></div></div>' +
        (s.buyDue > 0 && s.balance > 0 ? '<button class="linkbtn" type="button" id="bgt-pay" data-due="' + s.buyDue + '">Take only ' + inr(s.buyDue) + ' for the purchases</button>' : '') +
        '<p class="small">Tap an extra to change or remove it. Tap a payment to edit it: amount, cash or UPI.' + (rcp() ? ' Changes to recorded money go to the manager for approval.' : '') + '</p>';
      h += '<div class="btns">' + (inHouse ? '<button class="btn btn-gold" id="b-add" type="button">Add item</button>' : '') +
        '<button class="btn btn-line" id="b-pay" type="button">Take payment</button>' + (inHouse || approver() ? '<button class="btn btn-line" id="b-disc" type="button">' + (s.discount ? 'Change discount' : 'Give discount') + '</button>' : '') +
        (can('bills') ? '<button class="btn btn-line" id="b-rcpt" type="button">Payment receipt</button>' : '') +
        (S.st.fine && (inHouse || approver()) ? '<button class="btn btn-danger" id="b-fine" type="button">Add fine ' + inr(S.st.fine.amount) + '</button>' : '') +
        (s.paid > 0 ? '<button class="btn btn-quiet" id="b-ref" type="button">' + (dueOf(s) < 0 ? 'Refund ' + inr(-dueOf(s)) : 'Refund money') + '</button>' : '') +
        (inHouse ? '<button class="btn btn-line" id="b-shift" type="button">Extend / shift room</button><button class="btn btn-quiet" id="b-edit" type="button">Edit</button><button class="btn btn-quiet" id="b-out" type="button">Check out</button>' : '') + '</div>';
      if (inHouse && s.undoIn) h += undoInBox(s.undoIn, s.undoInRooms, !!s.booking);
      if (!inHouse && s.undo) h += s.undo === 'ok'
        ? '<div class="undo-box"><b>Checked out by mistake?</b><span>If the guest is still staying, bring the room back.</span><button class="btn btn-line" id="b-undo" type="button">' + (rcp() ? 'Ask manager to reverse check-out' : 'Reverse check-out') + '</button></div>'
        : '<p class="small">Check-out can\'t be reversed now: ' + esc(errText(s.undo)) + '</p>';
    } else {
      h += '<div class="bill"><h3>Items given</h3>' + (s.charges.length ? s.charges.map(function (c) {
        return '<div class="bl"><span class="t">' + esc(itemQty(c)) + (isFree(c) ? freeTag(c.note && freeWhy(c.note)) : '') + '</span><span class="d">' + esc(tShort(c.at)) + ' · ' + esc(c.by) + '</span></div>';
      }).join('') : '<div class="bl"><span class="d">Nothing added yet</span></div>') + '</div>' +
        (inHouse ? '<button class="btn btn-gold big-cta" id="b-add" type="button">Add item to this room</button>' : '');
    }
    if (m) h += (s.comp ? boughtBox(s) : '') + (inHouse || approver() ? '<button class="btn btn-line" type="button" id="b-bgt">+ Purchase for the guest</button>' : '');
    /* one bill for a guest with several rooms */
    var others = (s.billWith || []), allRooms = others.concat([Number(s.room)]).sort(function (a, c) { return a - c; });
    if (mgr() && inHouse && !s.comp && (others.length || s.billSolo)) {
      h += s.billSolo ? '<div class="note"><b>Separate bill for this room</b>Room ' + s.room + ' gets its own bill.<button class="btn btn-line" id="b-solo" type="button" data-solo="0">Put it on the guest\'s one bill</button></div>'
        : '<div class="note gold"><b>One bill for rooms ' + allRooms.join(', ') + '</b>The same guest is paying, so all these rooms go on one bill, each room and its extras shown separately.<button class="btn btn-line" id="b-solo" type="button" data-solo="1">Someone else pays for room ' + s.room + ': separate bill</button></div>';
    } else if (mgr() && !inHouse && !s.comp && others.length) h += '<div class="note gold"><b>One bill for rooms ' + allRooms.join(', ') + '</b>This room is on one bill with the guest\'s other rooms.</div>';
    body.innerHTML = h;
    var b;
    if ((b = $('#b-solo', body))) b.onclick = function () { var x = this; busy(x, true); api('deskBillSolo', { id: s.id, solo: x.dataset.solo === '1' }).then(function () { toast(x.dataset.solo === '1' ? 'Room ' + s.room + ' will get its own bill' : 'Room ' + s.room + ' is on the one bill again'); loadStay(body, s.id); }, function (e) { busy(x, false); toast(errText(e)); }); };
    if ((b = $('#hk-done', body))) b.onclick = function () { openHkCheck(s.room, 'stay', function (check) { return api('deskServiceDone', { room: s.room, check: check }).then(function () { vibrate(); toast('Housekeeping done · Room ' + s.room); loadStay(body, s.id); refresh(); }); }); };
    if ((b = $('#hk-undo', body))) b.onclick = function () { var x = this; busy(x, true); api('deskServiceUndo', { room: s.room }).then(function () { toast('Undone'); loadStay(body, s.id); refresh(); }, function (e) { busy(x, false); toast(errText(e)); }); };
    if ((b = $('#b-add', body))) b.onclick = function () { openAdd(s.room); };
    if ((b = $('#b-extra', body))) b.onclick = function () { openExtra(s.room, function () { refresh(); }); };
    if ((b = $('#b-bgt', body))) b.onclick = function () { openBought(s, body); };
    if ((b = $('#bgt-pay', body))) b.onclick = function () { openBoughtPay(s, Number(this.dataset.due), function (st) { drawStay(body, st); }); };
    $$('[data-bgt].tap', body).forEach(function (r) { r.onclick = function () { var p = s.bought.filter(function (z) { return z.id === r.dataset.bgt; })[0]; if (p) openBoughtOne(p, s, body); }; });
    if ((b = $('#b-cp', body))) b.onclick = function () { openCoupons(s, body); };
    if ((b = $('#b-cl', body))) b.onclick = function () { LAU.cl = null; openClothNew('guest', null, s.room); };
    if ((b = $('#cl-go', body))) b.onclick = function () { LAU.tab = 'guest'; go('laundry'); };
    if ((b = $('#b-rl', body))) b.onclick = function () { openRoomLinen(s.room); };
    if ((b = $('#b-bk', body))) b.onclick = function () { openBooking(s.booking); };
    if ((b = $('#b-ids', body))) b.onclick = function () { openIds(s); };
    if ((b = $('#b-kit', body))) b.onclick = function () { openKit(s, body); };
    if ((b = $('#b-disc', body))) b.onclick = function () { openDiscount('stay', s, body); };
    if ((b = $('#b-pay', body))) b.onclick = function () { openPay(s, body); };
    if ((b = $('#b-rcpt', body))) b.onclick = function () { openReceipt({ stay: s.id }); };
    if ((b = $('#b-fine', body))) b.onclick = function () { openFine(s, body); };
    if ((b = $('#b-edit', body))) b.onclick = function () { openEdit(s, body); };
    if ((b = $('#b-shift', body))) b.onclick = function () { openShift(s, body); };
    wireLegBox(s, body);
    if ((b = $('#b-ref', body))) b.onclick = function () { openRefund('stay', s, body); };
    if (m) $$('[data-pay].tap', body).forEach(function (row) { row.onclick = function () { var p = s.payments.filter(function (x) { return x.id === row.dataset.pay; })[0]; if (p) openVoid(p, 'stay', body); }; });
    if ((b = $('#b-out', body))) b.onclick = function () { openCheckOut(s, body); };
    if ((b = $('#b-undo', body))) b.onclick = function () { openUndoCheckout(s, body); };
    if ((b = $('#b-undoin', body))) b.onclick = function () { openUndoCheckin({ id: s.id }, s.guest, s.undoInRooms || [s.room], !!s.booking, 2); };
    if (m) $$('[data-charge]', body).forEach(function (row) {
      row.onclick = function () { var c = s.charges.filter(function (x) { return x.id === row.dataset.charge; })[0]; if (c) openEditCharge(c, s, body); };
    });
  }

  /* Checked out by mistake: Manager / Owner reverse it at once, a receptionist sends it for approval */
  /* Reverse a check-in made by mistake: from a room, or from the booking (then all of its rooms go back together) */
  function undoInBox(state, rooms, fromBooking) {
    var n = (rooms || []).length, all = n > 2 ? 'all ' + n + ' rooms (' + rooms.join(', ') + ')' : n === 2 ? 'both rooms (' + rooms.join(', ') + ')' : 'the room';
    if (state === 'ok') return '<div class="undo-box"><b>Checked in by mistake?</b><span>' + (fromBooking ? 'This puts ' + all + ' back to Ready and the booking back to Confirmed, with its advance kept.' : 'This puts the room back to Ready, as if the guest had not arrived.') + '</span><button class="btn btn-line" id="b-undoin" type="button">' + (rcp() ? 'Ask manager to reverse check-in' : n > 1 ? 'Reverse check-in · ' + n + ' rooms' : 'Reverse check-in') + '</button></div>';
    if (state === 'undo_has_money' || state === 'undo_has_items' || state === 'undo_some_left') return '<div class="undo-box"><b>Checked in by mistake?</b><span>' + esc(errText(state)) + '</span></div>';
    return '';
  }
  function openUndoCheckin(data, guest, rooms, fromBooking, closeN) {
    var n = rooms.length, body = openSheet('Reverse check-in · Room' + (n > 1 ? 's ' : ' ') + rooms.join(', '));
    body.innerHTML = '<p class="small"><b>' + esc(guest) + '</b> · room' + (n > 1 ? 's ' : ' ') + esc(rooms.join(', ')) + '</p>' +
      '<div class="note"><b>What happens</b>' + (n > 2 ? 'All ' + n + ' rooms go' : n === 2 ? 'Both rooms go' : 'Room ' + esc(rooms[0]) + ' goes') + ' back to Ready. ' +
      (fromBooking ? 'The booking is Confirmed again with its advance kept, ready to check in when the guest really arrives. ' : 'The stay is removed from the room. ') +
      'The free water and welcome kit go back to stock, and the welcome WhatsApp is stopped if it has not gone yet.</div>' +
      (rcp() ? '<div class="note gold"><b>Needs approval</b>This is sent to the manager. The rooms go back once they approve it.</div>' : '') +
      reasonField('ui-why', 'e.g. Checked in the advance booking by mistake, guest has not arrived') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + goLabel(n > 1 ? 'Reverse check-in for ' + n + ' rooms' : 'Reverse check-in') + '</button>';
    $('#go', body).onclick = function () {
      var x = this;
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again to confirm'; return; }
      var d = { reason: $('#ui-why', body).value }; Object.keys(data).forEach(function (k) { d[k] = data[k]; });
      submit(x, $('#err', body), 'deskUndoCheckin', d, function (r) {
        vibrate(); toast('Check-in reversed · room' + (r.rooms.length > 1 ? 's ' : ' ') + r.rooms.join(', ') + ' ready again'); X.cal = null; after(closeN); refresh();
      });
    };
  }
  function openUndoCheckout(s, parentBody) {
    var t = S.st.today, tmr = addDaysYmd(t, 1), def = s.checkout > t ? s.checkout : tmr;
    var body = openSheet('Reverse check-out · Room ' + s.room);
    body.innerHTML = '<p class="small"><b>' + esc(s.guest) + '</b> was checked out by ' + esc(s.outBy || '—') + (s.outAt ? ' at ' + esc(tShort(s.outAt)) : '') + '.</p>' +
      '<div class="note"><b>What happens</b>The guest is shown as staying again and Room ' + esc(s.room) + ' is occupied. The bill is put on hold (nothing is emailed or sent on WhatsApp) and keeps the same invoice number for the real check-out. Member points for this stay come back at the real check-out.</div>' +
      (rcp() ? '<div class="note gold"><b>Needs approval</b>This is sent to the manager. The room comes back once they approve it.</div>' : '') +
      field('Guest now leaving on', '<input class="input" id="u-out" type="date" min="' + esc(t) + '" value="' + esc(def) + '">', true) +
      reasonField('u-why', 'e.g. Wrong room checked out, guest is still staying') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + goLabel('Reverse check-out') + '</button>';
    $('#go', body).onclick = function () {
      var x = this;
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again to confirm'; return; }
      submit(x, $('#err', body), 'deskUndoCheckout', { id: s.id, checkout: $('#u-out', body).value, reason: $('#u-why', body).value }, function (r) {
        vibrate(); toast('Check-out reversed · Room ' + s.room + ' is occupied again'); closeSheet(); if (r.stay) drawStay(parentBody, r.stay); refresh();
      });
    };
  }
  function addDaysYmd(ymd, n) { var p = String(ymd).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.toISOString().slice(0, 10); }

  /* WhatsApp ready messages: advance & payment glow green, welcome & thank-you glow yellow, festival orange.
     Payment messages also get a button that shares the payment QR picture (JPEG) together with the words. */
  var WK_PAY = /^(advance|advpending|gpay|paid)$/, WK_QR = /^(advance|advpending)$/, WK_WARM = /^(welcome|ghello|gthanks|review)$/;
  function wkCls(k) { return k === 'gfest' ? ' wk-fest' : WK_PAY.test(k) ? ' wk-pay' : WK_WARM.test(k) ? ' wk-warm' : ''; }
  function wkQr(k) { return WK_QR.test(k) ? '<button class="wk-qr" type="button">' + '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>' + 'Send with the payment QR picture</button>' : ''; }
  var WK_QR_IMG = '/img/pay/nikadi-pay-qr-hd.jpg', WK_QR_NAME = 'Nikadi Guest House - payment QR.jpg';
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.wk-qr'); if (!b) return;
    var box = b.closest('.wk-msg'), txt = $('.wk-p', box).textContent, send = $('.wk-send', box);
    function copy() { try { return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return false; }); } catch (x) { return Promise.resolve(false); } }
    busy(b, true);
    fetch(WK_QR_IMG).then(function (r) { if (!r.ok) throw new Error('img'); return r.blob(); }).then(function (bl) {
      var f = new File([bl], WK_QR_NAME, { type: 'image/jpeg' });
      busy(b, false);
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        return copy().then(function () { return navigator.share({ files: [f], text: txt }); }).then(function () {
          toast('Choose the guest\'s chat in WhatsApp · the words are also copied, paste them if they do not appear');
          if (send && send.dataset.g != null) send.dispatchEvent(new CustomEvent('wk-sent'));
        }, function () {});
      }
      /* computer: no picture sharing here, so open the picture and copy the words */
      copy().then(function (ok) { window.open(WK_QR_IMG, '_blank'); toast(ok ? 'Words copied. Save or drag the QR picture into WhatsApp, then paste the words.' : 'Save or drag the QR picture into WhatsApp, then copy the words from the message.'); });
    }, function () { busy(b, false); toast('Could not load the QR picture. Check the internet and try again.'); });
  });
  /* anything given at no charge wears the green FREE tag */
  /* an item and how many: a mattress says how many and for how many nights */
  function nn(n) { return n + (n > 1 ? ' nights' : ' night'); }
  function itemQty(c) { return c.mats ? c.mats + ' × ' + c.item + ' · ' + nn(c.nights) : c.qty + ' × ' + c.item; }
  /* Extra mattress: how many, and for how many nights. st = the stay, cur = what is saved now (when changing) */
  function matBox(st, cur) {
    var all = Math.max(1, nights(st.checkin, st.checkout)), left = Math.min(all, Math.max(1, nights(S.st.today, st.checkout)));
    var n = cur ? cur.nights : left, till = cur ? cur.till : true, full = cur && cur.till ? cur.nights : left;
    return '<div class="field"><span class="label">How many mattresses</span>' + stepper('m-q', cur ? cur.mats : 1, 1, 20) + '</div>' +
      '<div class="field" data-all="' + all + '" data-left="' + full + '" id="m-n-w"><span class="label">For how many nights</span><div class="seg" id="m-how"><button type="button" data-t="1" aria-pressed="' + till + '">Till check-out<br><small>' + nn(full) + ', till ' + esc(dShort(st.checkout)) + '</small></button><button type="button" data-t="" aria-pressed="' + !till + '">Choose nights<br><small>1 to ' + all + '</small></button></div>' +
      '<div id="m-pick"' + (till ? ' hidden' : '') + '>' + stepper('m-n', n, 1, all) + '</div><small class="small" id="m-tip"></small></div><div class="calc" id="m-sum"></div>';
  }
  function matVals(root) {
    var till = !!$('#m-how [data-t="1"][aria-pressed="true"]', root);
    return { qty: Number($('#m-q', root).textContent), nights: till ? Number($('#m-n-w', root).dataset.left) : Number($('#m-n', root).textContent), till: till };
  }
  function wireMat(root, priceEl, freeEl) {
    function sum() {
      var m = matVals(root), p = Number(priceEl.value.replace(/\D/g, '')) || 0;
      $('#m-pick', root).hidden = m.till; $('#m-tip', root).textContent = m.till ? 'If the stay is extended or shortened, these nights change by themselves.' : 'Stays at ' + nn(m.nights) + ', even if the stay changes.';
      $('#m-sum', root).innerHTML = freeEl && freeEl.checked ? 'Free' : m.qty + (m.qty > 1 ? ' mattresses' : ' mattress') + ' × ' + nn(m.nights) + ' × ' + inr(p) + ' = <b>' + inr(m.qty * m.nights * p) + '</b>';
    }
    wireSteppers(root, sum);
    $('#m-how', root).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('#m-how button', root).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); sum(); };
    priceEl.addEventListener('input', sum); if (freeEl) freeEl.addEventListener('change', sum); sum();
  }
  /* extras when the stay is n nights: a mattress kept till check-out follows the nights */
  function extrasFor(st, n) { return st.extras + (st.charges || []).reduce(function (a, c) { return a + (c.till && !c.free ? c.price * c.mats * Math.max(1, n - c.off) - c.total : 0); }, 0); }
  function isFree(c) { return !!c.free || !(Number(c.total) > 0); }
  function freeTag(why) { return '<span class="free">Free' + (why ? ' (' + esc(why) + ')' : '') + '</span>'; }
  function freeWhy(note) { note = String(note || ''); return /^Check-in/.test(note) ? 'check-in' : note === 'Welcome kit' ? 'welcome kit' : /^Daily housekeeping/.test(note) ? note.replace(/^Daily housekeeping \(day (\d+)\).*/, 'daily · day $1') : note; }
  /* what housekeeping gives today: water is chosen in the checklist (1 to 4 bottles, or none), the rest is fixed */
  function giveText(items) { return (items || []).map(function (i) { return i.item === 'Water bottle' ? 'Water bottles (choose 1 to 4, or none)' : i.qty + ' × ' + i.item; }).join(', '); }
  /* Extra bedding and towels for a staying guest: taken from the clean store into the room, never on the bill */
  /* tables marked "stack" turn into cards on a phone: every number gets its column name, nothing hides off the side */
  (function () {
    function label(t) {
      var hs = $$('thead th', t).map(function (th) { return th.textContent.trim(); });
      $$('tbody tr', t).forEach(function (tr) { var cells = $$('td', tr); if (cells.length === 1 && cells[0].colSpan > 1) { tr.classList.add('grp'); return; } cells.forEach(function (td, i) { if (hs[i] != null && !td.hasAttribute('data-l')) td.setAttribute('data-l', hs[i]); }); });
    }
    function scan(root) { $$('table.stack', root).forEach(label); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('table.stack')) label(n); else scan(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
  })();

  /* the bill shows only what the guest pays for; free things (water, toilet roll, kits, extra bedding) are written on the room instead */
  function onBill(c) { return !c.free && Number(c.total) > 0; }
  function roomOnlyBox(s) {
    var l = s.charges.filter(function (c) { return !onBill(c); });
    if (!l.length) return '';
    return '<div class="bill"><h3>Given to the room · not on the bill</h3>' + l.map(function (c) {
      return '<div class="bl tap" data-charge="' + esc(c.id) + '"><span class="t">' + esc(itemQty(c)) + freeTag() + '</span><span class="d">' + esc(tShort(c.at)) + ' · ' + esc(c.by) + (c.note ? ' · ' + esc(freeWhy(c.note) || c.note) : '') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- Bedding & towels in each room: what is there, take out (to wash / for reuse), put in, count ---------- */
  function openRoomLinen(roomNo, after) {
    var body = openSheet('Bedding & towels in the rooms', ''), D = null, pick = roomNo ? 'Room ' + roomNo : '', mode = 'Take out';
    body.innerHTML = '<div class="loading">Loading…</div>';
    function load(p) { return api('deskRoomLinen', p || {}).then(function (r) { D = r; draw(); return r; }); }
    function cur() { var n = Number(String(pick).replace(/\D/g, '')); return D.rooms.filter(function (r) { return r.room === n; })[0] || null; }
    function itemOf(k) { return D.items.filter(function (i) { return i.item === k; })[0] || { item: k, wash: true, store: 0, reuse: 0 }; }
    function q(name, val, label) { return '<span class="hk-q"><small>' + label + '</small><span class="lc-q"><button type="button" data-d="-1" aria-label="Less ' + esc(label) + '">−</button><input class="input" type="number" inputmode="numeric" min="0" max="50" ' + name + ' value="' + val + '" aria-label="' + esc(label) + '"><button type="button" data-d="1" aria-label="More ' + esc(label) + '">+</button></span></span>'; }
    function summary(r) { var k = Object.keys(r.linen || {}); return k.length ? k.map(function (x) { return r.linen[x] + ' × ' + esc(x); }).join(' · ') : 'nothing counted yet'; }
    function draw() {
      if (!cur() && D.rooms.length === 1) pick = 'Room ' + D.rooms[0].room;
      var r = cur(), h = '<p class="small">What is in each room now, kept up to date by every checklist, extra and change here. Tap a room.</p>' +
        '<div class="list rl-all">' + D.rooms.map(function (x) { return '<button type="button" class="rl-room' + (r && r.room === x.room ? ' on' : '') + '" data-room="' + x.room + '"><b>Room ' + x.room + '</b><span>' + summary(x) + '</span></button>'; }).join('') + '</div>';
      if (r) {
        var have = Object.keys(r.linen || {}).filter(function (k) { return r.linen[k] > 0; }), groups = [], by = {};
        D.items.forEach(function (i) { if (!by[i.group]) { by[i.group] = []; groups.push(i.group); } by[i.group].push(i); });
        h += '<div class="sec-h" style="margin-top:16px"><h2 style="font-size:1.1rem">Room ' + r.room + '</h2><span class="small">' + esc(r.status || '') + '</span></div>' +
          seg('rl-mode', ['Take out', 'Put in', 'Count the room'], mode);
        if (mode === 'Take out') h += have.length ? '<p class="small" style="margin-top:10px">How many came out of the room, and where they go. Leave 0 for what stays in the room (a guest may keep one).</p><div class="list">' + have.map(function (k) {
            var it = itemOf(k);
            return '<div class="lc-row hk-io"><span>' + esc(k) + '<small>' + r.linen[k] + ' in the room</small></span>' + (it.wash ? q('data-w="' + esc(k) + '"', 0, 'To wash') + q('data-u="' + esc(k) + '"', 0, 'For reuse') : q('data-s="' + esc(k) + '"', 0, 'Back to store')) + '</div>'; }).join('') + '</div>'
          : '<p class="small" style="margin-top:10px">The app shows nothing in this room. If there are things in it, use <b>Count the room</b> first.</p>';
        else if (mode === 'Put in') h += '<p class="small" style="margin-top:10px">Fresh pieces put into the room (not for a guest\'s extra request: that is "+ Bedding &amp; towels").</p>' + groups.map(function (g) {
            return '<p class="small" style="margin:10px 0 6px"><b>' + esc(g) + '</b></p><div class="list">' + by[g].map(function (i) {
              return '<div class="ex-item"><div class="lc-row"><span>' + esc(i.item) + (/mattress/i.test(i.item) ? '' : freeTag()) + '<small>' + i.store + ' clean' + (i.wash ? ' · ' + i.reuse + ' for reuse' : '') + '</small></span><span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" type="number" inputmode="numeric" min="0" max="50" data-p="' + esc(i.item) + '" value="0" aria-label="How many ' + esc(i.item) + '"><button type="button" data-d="1" aria-label="More">+</button></span></div>' +
                (i.wash ? '<div class="ex-src" hidden><span class="small">Take it from</span>' + seg('rs-' + D.items.indexOf(i), ['Clean store', 'Reuse'], 'Clean store') + '</div>' : '') + '</div>'; }).join('') + '</div>'; }).join('');
        else h += '<p class="small" style="margin-top:10px">Count what is really in room ' + r.room + ' now and set the numbers. Extra pieces come from the clean store; pieces not found are written off as missing.</p>' + groups.map(function (g) {
            return '<p class="small" style="margin:10px 0 6px"><b>' + esc(g) + '</b></p><div class="list">' + by[g].map(function (i) {
              var n = Number((r.linen || {})[i.item] || 0);
              return '<div class="lc-row"><span>' + esc(i.item) + '</span><span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" type="number" inputmode="numeric" min="0" max="50" data-c="' + esc(i.item) + '" data-was="' + n + '" value="' + n + '" aria-label="' + esc(i.item) + ' in the room"><button type="button" data-d="1" aria-label="More">+</button></span></div>'; }).join('') + '</div>'; }).join('');
        h += '<p class="err" id="err" role="alert"></p>' + (mode !== 'Take out' || have.length ? '<button class="btn btn-ok big-cta" id="go" type="button">' + (mode === 'Take out' ? 'Save what came out' : mode === 'Put in' ? 'Save what went in' : 'Save the count') + '</button>' : '');
      }
      body.innerHTML = h;
      $$('[data-room]', body).forEach(function (b) { b.onclick = function () { pick = 'Room ' + b.dataset.room; draw(); var t = $('.sec-h', body); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); }; });
      wireSegs(body, function () { var m = segVal(body, 'rl-mode'); if (m && m !== mode) { mode = m; draw(); return; } });
      $$('.lc-q', body).forEach(function (w) { w.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var i = $('input', w); i.value = Math.max(0, Math.min(50, (Number(i.value) || 0) + Number(b.dataset.d))); i.dispatchEvent(new Event('input')); }; });
      $$('input[data-p]', body).forEach(function (i) { i.oninput = function () { var w = i.closest('.ex-item').querySelector('.ex-src'); if (w) w.hidden = !(Number(i.value) > 0); }; });
      var go = $('#go', body); if (!go) return;
      go.onclick = function () {
        var p = { room: cur().room }, n = 0;
        if (mode === 'Take out') { p.out = {}; $$('.hk-io', body).forEach(function (row) { var w = $('input[data-w]', row), u = $('input[data-u]', row), st = $('input[data-s]', row), k = (w || st).dataset.w || (w || st).dataset.s;
            var o = { wash: w ? Number(w.value) || 0 : 0, reuse: u ? Number(u.value) || 0 : 0, store: st ? Number(st.value) || 0 : 0 }; if (o.wash + o.reuse + o.store) { p.out[k] = o; n++; } }); }
        else if (mode === 'Put in') { p.put = {}; p.from = {}; $$('input[data-p]', body).forEach(function (i) { var v = Math.round(Number(i.value) || 0); if (v > 0) { var it = itemOf(i.dataset.p); p.put[i.dataset.p] = v; p.from[i.dataset.p] = it.wash && segVal(body, 'rs-' + D.items.indexOf(it)) === 'Reuse' ? 'reuse' : 'store'; n++; } }); }
        else { p.set = {}; $$('input[data-c]', body).forEach(function (i) { var v = Math.round(Number(i.value) || 0); if (v !== Number(i.dataset.was)) { p.set[i.dataset.c] = v; n++; } }); }
        if (!n) { $('#err', body).textContent = mode === 'Count the room' ? 'Nothing changed.' : 'Set how many first.'; return; }
        busy(go, true);
        load(p).then(function () { vibrate(); toast('Saved · Room ' + p.room); if (after) after(); }, function (e) { busy(go, false); $('#err', body).textContent = errText(e); vibrate(); });
      };
    }
    load().then(null, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }

  /* Extra bedding and towels for a staying guest. Every piece comes from the clean store or from the pieces kept for reuse;
     taking it back, washable ones go to the wash or are kept for reuse, pillows / blankets / mattresses go back to the store. Never on the bill. */
  var MATTRESS_SET = [['Extra mattress (single)', 1], ['Pillow', 1], ['Pillow cover', 1], ['Bedsheet (single)', 1], ['Blanket cover (single)', 1], ['Blanket (single)', 1]];
  function openExtra(roomNo, after) {
    var body = openSheet('Bedding & towels', ''), D = null, pick = roomNo ? 'Room ' + roomNo : '';
    body.innerHTML = '<div class="loading">Loading…</div>';
    function load(p) { return api('deskLinenExtra', p || {}).then(function (r) { D = r; draw(); return r; }); }
    function cur() { var n = Number(String(pick).replace(/\D/g, '')); return (D.rooms || []).filter(function (r) { return r.room === n; })[0] || null; }
    function itemOf(name) { return D.items.filter(function (i) { return i.item === name; })[0] || null; }
    function srcName(i) { return 'src-' + D.items.indexOf(i); }
    function draw(keep) {
      keep = keep || {};
      if (!D.rooms.length) { body.innerHTML = '<p class="small">No guest is staying in any room right now.</p>' + reuseBox(); wireReuse(); return; }
      if (!cur()) pick = D.rooms.length === 1 ? 'Room ' + D.rooms[0].room : '';
      var groups = [], by = {};
      D.items.forEach(function (i) { if (!by[i.group]) { by[i.group] = []; groups.push(i.group); } by[i.group].push(i); });
      var r = cur(), matGiven = r ? r.given.filter(function (g) { return /mattress/i.test(g.item); }).reduce(function (a, g) { return a + g.qty; }, 0) : 0;
      body.innerHTML = '<p class="small">For a guest who is staying and asks for something extra, or for an extra mattress. Each piece is written on the room and taken from the <b>clean store</b> or from the pieces <b>kept for reuse</b>. <b>Nothing here goes on the bill.</b> The extra mattress itself is charged by reception with Add item.</p>' +
        '<p class="kicker">Which room?</p>' + seg('ex-room', D.rooms.map(function (x) { return 'Room ' + x.room; }), pick) +
        (r && matGiven && !r.comp && r.mattressCharged < matGiven ? '<p class="warn-t small" style="margin-top:10px"><b>The extra mattress is not on room ' + r.room + '\'s bill yet.</b> Tell reception to add it with Add item.</p>' : '') +
        (r && r.given.length ? '<p class="kicker" style="margin-top:14px">In room ' + r.room + ' now (extras)</p><div class="list">' + r.given.map(function (g) {
          return '<div class="lc-row ex-given"><span>' + g.qty + ' × ' + esc(g.item) + (/mattress/i.test(g.item) ? '' : freeTag()) + '<small>from ' + esc(String(g.from).toLowerCase()) + ' · ' + esc(g.by) + ' · ' + esc(tShort(g.at)) + '</small></span><span class="ex-acts">' +
            (g.wash ? '<button class="btn btn-quiet sm" type="button" data-back="' + esc(g.id) + '" data-to="wash">To wash</button><button class="btn btn-line sm" type="button" data-back="' + esc(g.id) + '" data-to="reuse">Keep for reuse</button>'
              : '<button class="btn btn-quiet sm" type="button" data-back="' + esc(g.id) + '" data-to="store">Back to store</button>') + '</span></div>'; }).join('') + '</div>' +
          (r.given.length > 1 ? '<div class="ex-all"><span class="small">Take everything back (pillows, blankets and the mattress go back to the store). Sheets and covers:</span><span class="ex-acts"><button class="btn btn-quiet sm" type="button" data-all="wash">All to wash</button><button class="btn btn-line sm" type="button" data-all="reuse">All for reuse</button></span></div>' : '') : '') +
        '<div class="sec-h" style="margin-top:16px"><h2 style="font-size:1.05rem">What are you giving?</h2><button class="btn btn-gold sm" type="button" id="ex-mat">Extra mattress set</button></div>' +
        groups.map(function (g) { return '<p class="small" style="margin:10px 0 6px"><b>' + esc(g) + '</b></p><div class="list">' + by[g].map(function (i) {
          var q = keep[i.item] ? keep[i.item].q : 0, src = keep[i.item] ? keep[i.item].src : 'Clean store';
          return '<div class="ex-item"><div class="lc-row"><span>' + esc(i.item) + (/mattress/i.test(i.item) ? '' : freeTag()) + '<small>' + i.store + ' clean in store' + (i.wash ? ' · ' + i.reuse + ' kept for reuse' : '') + '</small></span><span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" type="number" inputmode="numeric" min="0" max="20" data-lk="' + esc(i.item) + '" value="' + q + '" aria-label="How many ' + esc(i.item) + '"><button type="button" data-d="1" aria-label="More">+</button></span></div>' +
            (i.wash ? '<div class="ex-src"' + (q ? '' : ' hidden') + '><span class="small">Take it from</span>' + seg(srcName(i), ['Clean store', 'Reuse'], src) + '</div>' : '') + '</div>'; }).join('') + '</div>'; }).join('') +
        '<p class="err" id="err" role="alert"></p><button class="btn btn-ok big-cta" id="go" type="button" disabled></button>' + reuseBox();
      function counts() { var o = {}; $$('input[data-lk]', body).forEach(function (i) { var n = Math.round(Number(i.value) || 0); if (n > 0) o[i.dataset.lk] = n; }); return o; }
      function sources() { var o = {}; Object.keys(counts()).forEach(function (k) { var it = itemOf(k); o[k] = it && it.wash && segVal(body, srcName(it)) === 'Reuse' ? 'reuse' : 'store'; }); return o; }
      function upd() {
        var c = counts(), src = sources(), n = Object.keys(c).length, go = $('#go', body), short = '';
        $$('input[data-lk]', body).forEach(function (i) { var w = i.closest('.ex-item').querySelector('.ex-src'); if (w) w.hidden = !(Number(i.value) > 0); });
        Object.keys(c).forEach(function (k) { var it = itemOf(k); if (src[k] === 'reuse' && it && it.reuse < c[k]) short = short || k; });
        $('#err', body).textContent = short ? (itemOf(short).reuse ? 'Only ' + itemOf(short).reuse + ' × ' + short + ' kept for reuse. Take the rest from the clean store.' : 'No ' + short + ' is kept for reuse now. Take it from the clean store.') : '';
        go.disabled = !pick || !n || !!short; go.textContent = !pick ? 'Choose the room first' : !n ? 'Choose what you are giving' : short ? 'Change where it comes from' : 'Give to ' + pick + ' (not on the bill)';
      }
      wireSegs(body, function () { var v = segVal(body, 'ex-room'); if (v && v !== pick) { var k = {}, c = counts(), sr = sources(); Object.keys(c).forEach(function (x) { k[x] = { q: c[x], src: sr[x] === 'reuse' ? 'Reuse' : 'Clean store' }; }); pick = v; draw(k); return; } upd(); });
      $$('.lc-q', body).forEach(function (w) { w.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var i = $('input', w); i.value = Math.max(0, Math.min(20, (Number(i.value) || 0) + Number(b.dataset.d))); upd(); }; });
      $$('input[data-lk]', body).forEach(function (i) { i.oninput = upd; });
      $('#ex-mat', body).onclick = function () {
        MATTRESS_SET.forEach(function (m) { var i = $$('input[data-lk]', body).filter(function (x) { return x.dataset.lk === m[0]; })[0]; if (i && !(Number(i.value) > 0)) i.value = m[1]; });
        upd(); toast('Mattress set filled in: change anything you are not giving');
      };
      $$('[data-back]', body).forEach(function (b) { b.onclick = function () { busy(b, true); var to = b.dataset.to;
        load({ back: b.dataset.back, to: to, unused: to === 'store' ? false : undefined }).then(function () { toast(to === 'reuse' ? 'Taken back · kept for reuse' : to === 'wash' ? 'Taken back · to wash' : 'Taken back · in the store'); if (after) after(); }, function (e) { busy(b, false); toast(errText(e)); }); }; });
      $$('[data-all]', body).forEach(function (b) { b.onclick = function () { var n = cur() && cur().room; if (!n) return; busy(b, true);
        load({ backAll: n, to: b.dataset.all }).then(function () { toast('Everything taken back from room ' + n); if (after) after(); }, function (e) { busy(b, false); toast(errText(e)); }); }; });
      $('#go', body).onclick = function () { var x = this, n = Number(pick.replace(/\D/g, '')), c = counts(), src = sources(); if (x.disabled) return; busy(x, true);
        load({ room: n, items: c, from: src }).then(function () { vibrate(); toast('Given to room ' + n + ' · not on the bill'); if (after) after(); }, function (e) { busy(x, false); $('#err', body).textContent = errText(e); vibrate(); }); };
      wireReuse();
      upd();
    }
    /* pieces kept for reuse, and used pieces that are still clean */
    function reuseBox() {
      var w = D.items.filter(function (i) { return i.wash; });
      if (!w.length) return '';
      var have = w.filter(function (i) { return i.reuse > 0; });
      return '<details class="panel ex-reuse" style="margin-top:18px"><summary><h2 style="font-size:1.05rem;display:inline">Kept for reuse</h2> <span class="small">' + (have.length ? have.map(function (i) { return i.reuse + ' × ' + esc(i.item); }).join(', ') : 'nothing kept now') + '</span></summary>' +
        '<p class="small">Sheets and covers that came back still clean are kept here instead of going to the laundry, and are given again first. Here you can move used pieces that are still clean into reuse, or send reuse pieces to the wash.</p>' +
        field('Item', '<select class="input" id="ru-i">' + w.map(function (i) { return '<option value="' + esc(i.item) + '">' + esc(i.item) + ' (' + i.dirty + ' used · ' + i.reuse + ' for reuse)</option>'; }).join('') + '</select>') +
        '<div class="field"><span>What</span>' + seg('ru-m', ['Still clean: keep for reuse', 'Send to the wash'], 'Still clean: keep for reuse') + '</div>' +
        field('How many', '<input class="input" id="ru-q" inputmode="numeric" value="1">') + '<p class="err" id="ru-err" role="alert"></p><button class="btn btn-line" type="button" id="ru-go">Save</button></details>';
    }
    function wireReuse() {
      var b = $('#ru-go', body); if (!b) return;
      wireSegs($('.ex-reuse', body));
      b.onclick = function () {
        var m = segVal(body, 'ru-m'), q = Number(String($('#ru-q', body).value).replace(/\D/g, ''));
        busy(b, true); var open = $('.ex-reuse', body).open;
        api('deskLinenExtra', { reuse: /keep/i.test(m) ? 'keep' : 'wash', item: $('#ru-i', body).value, qty: q }).then(function (r) { D = r; draw(); var d = $('.ex-reuse', body); if (d) d.open = open; toast('Saved'); }, function (e) { busy(b, false); $('#ru-err', body).textContent = errText(e); });
      };
    }
    load().then(null, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  function serviceBox(sv) {
    var list = giveText(sv.items) || 'Room service';
    return '<div class="hk-box ' + (sv.done ? 'done' : 'due') + '"><div class="hk-h">' + ICON.housekeeping + '<b>Housekeeping today · day ' + sv.day + ' of ' + sv.of + '</b></div>' +
      (sv.done ? '<p>Done by ' + esc(sv.done.by) + ' at ' + esc(tShort(sv.done.at).split(', ').pop()) + ' · gave ' + esc(String(sv.done.items || list).split(' · Checked')[0]) + '</p><button class="btn btn-quiet sm" type="button" id="hk-undo">Undo</button>'
        : '<p>Free today: <b>' + esc(list) + '</b></p><button class="btn btn-ok" type="button" id="hk-done">Open housekeeping checklist</button>') + '</div>';
  }

  /* ---------- Housekeeping checklist (everyone) ---------- */
  var HK = { data: null };
  function viewHousekeeping(v) {
    if (!HK.data) {
      v.innerHTML = '<div><p class="kicker">Today</p><h1>Housekeeping</h1></div><div class="loading">Loading…</div>';
      api('deskHousekeeping').then(function (r) { HK.data = r; if (S.tab === 'housekeeping') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = HK.data, due = d.rooms.filter(function (r) { return r.due; }), left = due.filter(function (r) { return !r.done; }).length;
    var daily = giveText(d.daily) || 'nothing set';
    v.innerHTML = '<div class="hrow"><div><p class="kicker">' + esc(dShort(d.date)) + ' · daily per room ' + freeTag() + ': ' + esc(daily) + '</p><h1>Housekeeping</h1></div><div class="upd"><button class="btn btn-gold" type="button" id="hex">+ Bedding &amp; towels</button><button class="btn btn-line" type="button" id="hrl">Rooms: bedding &amp; towels</button><button class="btn btn-quiet" type="button" id="hrf">Refresh</button></div></div>' +
      '<div class="counts"><div class="count c-dirty"><b>' + left + '</b><span>To do</span></div><div class="count c-ready"><b>' + (due.length - left) + '</b><span>Done</span></div></div>' +
      (due.length ? '<div class="list hk-list">' + due.map(function (r) {
        return '<div class="hk-row ' + (r.done ? 'done' : '') + '"><div class="hk-room"><b>' + r.room + '</b><small>' + esc(r.type) + '</small></div>' +
          '<div class="hk-what"><b>' + esc(r.guest) + ' · ' + r.guests + (r.guests > 1 ? ' guests' : ' guest') + ' · day ' + r.day + ' of ' + r.of + '</b>' +
          '<span>' + (r.done ? '✓ Done by ' + esc(r.done.by) + ' at ' + esc(tShort(r.done.at).split(', ').pop()) + ' · ' + esc(String(r.done.items).split(' · Checked')[0]) + freeTag() : 'Give: ' + esc(giveText(r.items) || '—') + freeTag()) + '</span></div>' +
          (r.done ? '<button class="btn btn-quiet sm" type="button" data-undo="' + r.room + '">Undo</button>' : '<button class="btn btn-ok" type="button" data-done="' + r.room + '">Checklist</button>') + '</div>';
      }).join('') + '</div>' : '<p class="small">No rooms need daily housekeeping today. Rooms are on this list from the guest\'s 2nd day until the day before they leave (the first day gets the free check-in water).</p>') +
      (function () { var other = d.rooms.filter(function (r) { return !r.due; }); return other.length ? '<p class="small">Not on today\'s list: ' + other.map(function (r) { return 'Room ' + r.room + (r.firstDay ? ' (arrived today)' : r.leaves ? ' (leaves today)' : ''); }).join(', ') + '.</p>' : ''; })();
    v.insertAdjacentHTML('beforeend', listLink('stay', 'Edit the checklist: guest staying') + listLink('out', 'Edit the checklist: after check-out')); wireLists(v);
    $('#hrf', v).onclick = function () { HK.data = null; render(); };
    $('#hex', v).onclick = function () { openExtra(0); };
    $('#hrl', v).onclick = function () { openRoomLinen(0); };
    $$('[data-done]', v).forEach(function (b) { b.onclick = function () { var n = Number(b.dataset.done); openHkCheck(n, 'stay', function (check) { return api('deskServiceDone', { room: n, check: check }).then(function (r) { vibrate(); toast('Room ' + n + ' done'); HK.data = r; render(); refresh(); }); }); }; });
    $$('[data-undo]', v).forEach(function (b) { b.onclick = function () { busy(b, true); api('deskServiceUndo', { room: Number(b.dataset.undo) }).then(function (r) { toast('Undone'); HK.data = r; render(); refresh(); }, function (e) { busy(b, false); toast(errText(e)); }); }; });
  }

  /* ---------- Guest ID copies (front desk) ---------- */
  var IDC = { stay: null, list: null, q: '' };
  function openIds(s) {
    go('idcopy');
    IDC.stay = { id: s.id, room: s.room, guest: s.guest, checkin: s.checkin, checkout: s.checkout, status: s.status };
    render();
  }
  function viewIdCopy(v) {
    if (IDC.stay) {
      if (v._idcFor === IDC.stay.id && v.querySelector('.idc-top')) return; // keep the page as it is (nothing is lost on refresh)
      var st = IDC.stay;
      v.innerHTML = '<div class="hrow"><div><p class="kicker">' + (st.id === 'free' ? 'Quick copy · not saved' : 'ID copies · ' + esc(st.status === 'In house' ? 'staying now' : 'checked out')) + '</p><h1>' + (st.id === 'free' ? 'ID copies' : 'Room ' + esc(st.room)) + '</h1></div>' +
        '<button class="btn btn-quiet" type="button" id="idb">‹ All guests</button></div><div id="idc"></div>';
      v._idcFor = st.id;
      $('#idb', v).onclick = function () { IDC.stay = null; IDC.list = null; v._idcFor = null; render(); };
      var free = st.id === 'free';
      NikadiID.mount($('#idc', v), free ? { today: S.st.today, toast: toast, base: '' } : {
        today: S.st.today, toast: toast, base: '', kind: IDC.kind,
        stay: st, stayLine: dShort(st.checkin) + ' → ' + dShort(st.checkout),
        load: function () { return api('deskIdList', { stay: st.id }).then(function (r) { return r.list; }); },
        fetch: function (id) { return api('deskIdGet', { id: id }).then(function (r) { return r.data; }); },
        save: function (kind, slot, data) { return api('deskIdSave', { stay: st.id, kind: kind, slot: slot, data: data }).then(function (r) { return r.saved; }); },
        remove: function (id) { return api('deskIdRemove', { id: id }); },
        rooms: function () { return api('deskIdStays', { q: '' }).then(function (r) { return r.list.map(function (x) { return { id: x.id, room: x.room, guest: x.guest, ids: x.ids, now: x.status === 'In house', line: dShort(x.checkin) + ' → ' + dShort(x.checkout) }; }); }); },
        move: function (ids, to) { return api('deskIdMove', { ids: ids, to: to }).then(function (r) { IDC.list = null; return r; }); }, errText: errText
      });
      return;
    }
    v._idcFor = null;
    if (!IDC.list) {
      v.innerHTML = '<div><p class="kicker">Front desk</p><h1>ID copies</h1></div><div class="loading">Loading…</div>';
      api('deskIdStays', { q: IDC.q }).then(function (r) { IDC.list = r.list; if (S.tab === 'idcopy' && !IDC.stay) render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var L = IDC.list, now = L.filter(function (x) { return x.status === 'In house'; }), past = L.filter(function (x) { return x.status !== 'In house'; });
    function row(x) {
      return '<button type="button" class="bl bl-btn" data-sid="' + esc(x.id) + '"><span class="t"><b>Room ' + esc(x.room) + ' · ' + esc(x.guest) + '</b><small>' + esc(dShort(x.checkin)) + ' → ' + esc(dShort(x.checkout)) + ' · ' + x.guests + (x.guests > 1 ? ' guests' : ' guest') + '</small></span>' +
        '<span class="a"><span class="ptag ' + (x.ids ? 'k-ok' : 'k-warn') + '">' + (x.ids ? x.ids + (x.ids === 1 ? ' ID' : ' IDs') + ' taken' : 'No ID yet') + '</span></span></button>';
    }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Front desk · Aadhaar, driving licence, passport and visa</p><h1>ID copies</h1></div><button class="btn btn-quiet" type="button" id="idfree">Quick copy (not saved)</button></div>' +
      '<p class="small">Pick the guest. Photos of their ID are cropped, straightened and saved to the stay, and print 3 people (front and back) on one A4 page, or passport, back page and visa on another.</p>' +
      '<form class="idc-find" id="idq"><input class="input" type="search" placeholder="Find a guest: name, phone or room" value="' + esc(IDC.q) + '"><button class="btn btn-line" type="submit">Find</button></form>' +
      (IDC.q ? '<div class="list">' + (L.length ? L.map(row).join('') : '<p class="small">No stays found.</p>') + '</div>' :
        '<h3 class="idc-h">Staying now</h3>' + (now.length ? '<div class="list">' + now.map(row).join('') + '</div>' : '<p class="small">Nobody is checked in right now.</p>') +
        (past.length ? '<h3 class="idc-h">Checked out · last 45 days</h3><div class="list">' + past.map(row).join('') + '</div>' : ''));
    $('#idq', v).onsubmit = function (e) { e.preventDefault(); IDC.q = this.querySelector('input').value.trim(); IDC.list = null; render(); };
    $('#idfree', v).onclick = function () { IDC.stay = { id: 'free' }; render(); };
    $$('[data-sid]', v).forEach(function (b) { b.onclick = function () { var x = L.filter(function (y) { return y.id === b.dataset.sid; })[0]; IDC.stay = x; render(); }; });
  }

  /* ---------- WhatsApp: guest chats filed into 4 lists ---------- */
  var WA = { list: null, tab: 'new' };
  var WA_TABS = [['new', 'New enquiry'], ['paid', 'Advance paid'], ['in', 'Checked in'], ['member', 'Member']];
  function waLoad() { return api('deskWaChats', {}).then(function (r) { if (WA.list === r.chats && WA.list) return; WA.list = r.chats; if (S.tab === 'whatsapp' && !document.querySelector('.sheet')) render(); }, function (e) { toast(errText(e)); }); }
  function waWhen(t) { if (!t) return ''; return String(t).slice(0, 10) === S.st.today ? String(t).slice(11, 16) : dShort(String(t).slice(0, 10)); }
  function viewWhatsApp(v) {
    if (!WA.list) { v.innerHTML = '<div><p class="kicker">Front desk</p><h1>WhatsApp</h1></div><div class="loading">Loading…</div>'; waLoad(); return; }
    var L = WA.list, cnt = {}, hot = {};
    WA_TABS.forEach(function (t) { cnt[t[0]] = 0; hot[t[0]] = 0; });
    L.forEach(function (c) { c.lists.forEach(function (k) { cnt[k]++; if (c.unread || c.important) hot[k]++; }); });
    var rows = L.filter(function (c) { return c.lists.indexOf(WA.tab) >= 0; });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Guest chats on +91 75011 01137 · filed automatically</p><h1>WhatsApp</h1></div><div class="upd"><button class="refresh gold" id="wakit" type="button">Ready messages</button><button class="refresh" id="warf" type="button">Refresh</button></div></div>' + waCard() +
      '<div class="wa-tabs" role="tablist">' + WA_TABS.map(function (t) {
        return '<button type="button" role="tab" data-wt="' + t[0] + '" aria-selected="' + (WA.tab === t[0]) + '"><span>' + t[1] + '</span><b>' + cnt[t[0]] + '</b>' + (hot[t[0]] ? '<i class="wa-dot blink" aria-label="needs attention"></i>' : '') + '</button>';
      }).join('') + '</div>' +
      (rows.length ? '<div class="list wa-list">' + rows.map(function (c) {
        return '<button type="button" class="bl bl-btn wa-row' + (c.important ? ' imp' : c.unread ? ' unread' : '') + '" data-ph="' + esc(c.phone) + '">' +
          '<span class="t"><b>' + esc(c.name || nkPhoneShow(c.phone)) + (c.stay ? ' · Room ' + esc(c.stay.room) : '') + '</b>' +
          (c.important ? '<em class="wa-imp blink">⚠ ' + esc(c.important) + '</em>' : '') +
          '<small>' + esc(c.lastText || '') + '</small>' +
          '<small class="wa-meta">' + (c.name ? esc(nkPhoneShow(c.phone)) + ' · ' : '') + (c.booking ? 'Booking ' + esc(c.booking.id) + ' · ' + esc(c.booking.status) + ' · ' + esc(dShort(c.booking.checkin)) : 'No booking') + '</small></span>' +
          '<span class="a wa-a"><span class="wa-time">' + esc(waWhen(c.last)) + '</span>' + (c.unread ? '<span class="wa-count blink">' + c.unread + '</span>' : '') + '</span></button>';
      }).join('') + '</div>' : '<p class="small">No chats in this list right now.</p>') +
      '<p class="small">Chats are filed by themselves: <b>New enquiry</b> (no paid booking yet) · <b>Advance paid</b> (advance received, or a payment screenshot sent for a booking) · <b>Checked in</b> (staying now) · <b>Member</b> (Nikadi members). Blinking = unread or needs checking. Opening a chat marks it read.</p>';
    $('#warf', v).onclick = function () { refresh(this); waLoad(); };
    $('#wakit', v).onclick = function () { openWaSend(); };
    $('#wac-go', v).onclick = waOpenBeside; $('#wac-how', v).onclick = openWaConnect;
    $$('[data-wt]', v).forEach(function (b) { b.onclick = function () { WA.tab = b.dataset.wt; render(); }; });
    $$('[data-ph]', v).forEach(function (b) { b.onclick = function () { openWaChat(b.dataset.ph); }; });
  }
  function openWaChat(ph) {
    var body = openSheet('WhatsApp chat'), first = true, lastKey = '', photo = null;
    body.innerHTML = '<div class="loading">Loading…</div>';
    function msgsHTML(c) {
      return c.msgs.length ? c.msgs.map(function (m) {
        var who = m.dir === 'Guest' ? 'guest' : /^Reception/.test(m.dir) ? 'me' : 'bot';
        return '<div class="wa-msg ' + who + '"><span>' + (m.file ? '<button type="button" class="wa-file" data-file="' + esc(m.file) + '" data-type="' + esc(m.type) + '">' + (m.type === 'image' ? '📷 Photo' : '📄 File') + ' · tap to see</button>' : '') + esc(m.text && m.text.charAt(0) !== '[' ? m.text : m.text && m.type === 'out' ? m.text : '') + '</span><small>' + esc(who === 'guest' ? (c.name || 'Guest') : m.dir) + ' · ' + esc(tShort(m.at)) + '</small></div>';
      }).join('') : '<p class="small">No messages saved yet.</p>';
    }
    function wireFiles(root) {
      $$('[data-file]', root).forEach(function (b) { b.onclick = function () {
        if (b.dataset.type !== 'image') { window.open('https://drive.google.com/file/d/' + b.dataset.file + '/view', '_blank'); return; }
        busy(b, true); api('deskWaPhoto', { file: b.dataset.file }).then(function (x) { busy(b, false); waBig(x.data); }, function (e) { busy(b, false); toast(errText(e)); });
      }; });
    }
    function scrollEnd() { var m = $('#wa-msgs', body); if (m) m.scrollTop = m.scrollHeight; }
    function load() {
      return api('deskWaChat', { phone: ph, photo: first }).then(function (r) {
        var c = r.chat, key = c.msgs.length + '|' + (c.msgs.length ? c.msgs[c.msgs.length - 1].at + c.msgs[c.msgs.length - 1].text : '') + '|' + c.canReply + '|' + c.important;
        if (!first) { if (key !== lastKey && $('#wa-msgs', body)) { lastKey = key; $('#wa-msgs', body).innerHTML = msgsHTML(c); wireFiles($('#wa-msgs', body)); scrollEnd(); var cl = $('#wa-closed', body); if (cl) cl.hidden = c.canReply; var cp = $('#wa-comp', body); if (cp) cp.hidden = !c.canReply; } return; }
        first = false; lastKey = key;
        var bk = c.booking;
        var h = '<div class="hrow"><div><p class="kicker">' + c.lists.map(function (k) { return WA_TABS.filter(function (t) { return t[0] === k; })[0][1]; }).join(' · ') + '</p><h2 style="font-size:1.7rem">' + esc(c.name || '+91 ' + c.phone) + '</h2><p class="small">+91 ' + esc(c.phone) + (c.member ? ' · ' + esc(c.member.tier) + ' member' : '') + '</p></div></div>';
        if (c.important) h += '<div class="note wa-note"><b>⚠ Needs attention</b>' + esc(c.important) + '</div>';
        if (c.proof) h += '<div class="wa-proof"><p class="kicker">Payment screenshot · ' + esc(tShort(c.proof.at)) + '</p>' + (c.proof.data ? '<img id="wa-img" alt="Payment screenshot" src="' + c.proof.data + '">' : '<a class="linkbtn" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(c.proof.file) + '/view">Open the file in Google Drive →</a>') + '</div>';
        if (bk) h += '<div class="bl"><span class="t"><b>Booking ' + esc(bk.id) + ' · ' + esc(bk.status) + '</b><small>' + esc(dShort(bk.checkin)) + ' → ' + esc(dShort(bk.checkout)) + ' · advance ' + inr(bk.advancePaid || 0) + ' of ' + inr(bk.advanceDue || 0) + '</small></span><span class="a"><button class="btn btn-line sm" type="button" id="wa-bk">' + (bk.status === 'Pending' ? 'Confirm booking' : 'Open') + '</button></span></div>';
        if (c.stay) h += '<button class="linkbtn" type="button" id="wa-st">Staying in room ' + esc(c.stay.room) + ' →</button>';
        h += '<div class="btns">' + (c.important ? '<button class="btn btn-line" type="button" id="wa-done">' + (c.proof ? 'Payment checked ✓' : 'Done ✓') + '</button>' : '') +
          '<button class="btn btn-quiet" type="button" id="wa-unr">Mark unread</button><a class="btn btn-quiet" href="https://wa.me/' + esc(nkPhoneTel(c.phone).slice(1)) + '" target="_blank" rel="noopener">Open in WhatsApp</a></div>';
        h += '<div class="wa-chat"><div class="wa-msgs" id="wa-msgs">' + msgsHTML(c) + '</div>' +
          (c.connected ? '<p class="note wa-closed" id="wa-closed"' + (c.canReply ? ' hidden' : '') + '><b>Can\'t write here right now</b>WhatsApp allows free messages only within 24 hours of the guest\'s last message. Call the guest, or wait until they write again.</p>' +
            '<div class="wa-comp" id="wa-comp"' + (c.canReply ? '' : ' hidden') + '><div class="wa-ph" id="wa-ph" hidden></div><div class="wa-row2">' +
            '<label class="wa-att" title="Send a photo"><input type="file" accept="image/*" id="wa-pf" hidden>📎</label>' +
            '<textarea class="input" id="wa-tx" rows="1" maxlength="3000" placeholder="Write to ' + esc(String(c.name || 'the guest').split(/\s+/)[0]) + '…"></textarea>' +
            '<button class="btn btn-gold wa-send" type="button" id="wa-go" aria-label="Send">➤</button></div>' +
            '<p class="small">Sent from +91 75011 01137 (shows in the phone\'s WhatsApp too). The automatic assistant stays quiet for this guest for 6 hours.</p></div>' : '<p class="small">WhatsApp is not connected.</p>') + '</div>';
        body.innerHTML = h;
        var img = $('#wa-img', body); if (img) img.onclick = function () { waBig(img.src); };
        if ($('#wa-bk', body)) $('#wa-bk', body).onclick = function () { closeSheet(); openBooking(bk.id); };
        if ($('#wa-st', body)) $('#wa-st', body).onclick = function () { closeSheet(); openRoom(c.stay.room); };
        if ($('#wa-done', body)) $('#wa-done', body).onclick = function () { var b = this; busy(b, true); api('deskWaDone', { phone: c.phone }).then(function () { toast('Marked as checked'); b.remove(); var n = $('.wa-note', body); if (n) n.remove(); refresh(); waLoad(); }, function (e) { busy(b, false); toast(errText(e)); }); };
        $('#wa-unr', body).onclick = function () { api('deskWaMark', { phone: c.phone, unread: true }).then(function () { toast('Marked unread'); closeSheet(); refresh(); waLoad(); }); };
        wireFiles(body); scrollEnd();
        var tx = $('#wa-tx', body);
        if (tx) {
          tx.addEventListener('input', function () { tx.style.height = 'auto'; tx.style.height = Math.min(160, tx.scrollHeight) + 'px'; });
          tx.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); send(); } });
          $('#wa-pf', body).onchange = function () {
            var f = this.files[0]; this.value = ''; if (!f) return;
            shrinkPhoto(f).then(function (p) { photo = p; var box = $('#wa-ph', body); box.hidden = false; box.innerHTML = '<img src="' + p.url + '" alt=""><button type="button" class="btn btn-quiet sm" id="wa-px">Remove photo</button>'; $('#wa-px', body).onclick = function () { photo = null; box.hidden = true; box.innerHTML = ''; }; }, function () { toast('That photo could not be opened'); });
          };
          $('#wa-go', body).onclick = send;
        }
        function send() {
          var t = tx.value.trim(), b = $('#wa-go', body); if (!t && !photo) { tx.focus(); return; }
          busy(b, true);
          api('deskWaSend', { phone: c.phone, text: t, photo: photo ? photo.data : '' }).then(function () {
            busy(b, false); tx.value = ''; tx.style.height = ''; photo = null; var box = $('#wa-ph', body); box.hidden = true; box.innerHTML = ''; vibrate(); load(); waLoad();
          }, function (e) { busy(b, false); toast(errText(e)); if ((e && e.message) === 'wa_window_closed') { $('#wa-closed', body).hidden = false; $('#wa-comp', body).hidden = true; } });
        }
        refresh();
      }, function (e) { if (first) body.innerHTML = '<div class="note"><b>Could not load</b>' + esc(errText(e)) + '</div>'; });
    }
    load();
    var poll = setInterval(function () { if (!body.isConnected) { clearInterval(poll); return; } if (!document.hidden) load(); }, 12000);
  }
  function waBig(src) {
    var ov = document.createElement('div'); ov.className = 'idc-view';
    ov.innerHTML = '<div class="idc-view-top"><b>Photo from WhatsApp</b><span class="idc-view-st"></span><button type="button" class="idc-x" aria-label="Close">✕</button></div><div class="idc-view-pic"><img alt="Photo" src="' + src + '"></div>';
    document.body.appendChild(ov);
    var pic = ov.querySelector('.idc-view-pic');
    ov.querySelector('img').onclick = function () { pic.classList.toggle('zoom'); };
    ov.querySelector('.idc-x').onclick = function () { ov.remove(); };
  }

  /* ---------- Expenses (front desk) ---------- */
  function monthShift(m, n) { var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + n; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + String(mo + 1).padStart(2, '0'); }
  function monthName(m) { return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
  function monthBar(m, idp) {
    var cur = (S.st ? S.st.today : '').slice(0, 7);
    return '<div class="mbar"><button class="btn btn-quiet sm" type="button" id="' + idp + 'prev">‹</button><b>' + esc(monthName(m)) + '</b><button class="btn btn-quiet sm" type="button" id="' + idp + 'next"' + (m >= cur ? ' disabled' : '') + '>›</button></div>';
  }
  /* photos: shrink on the phone before upload (max 1600 px, JPEG) */
  function shrinkPhoto(file) {
    return new Promise(function (ok, bad) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          var url = c.toDataURL('image/jpeg', 0.72); ok({ url: url, data: url.split(',')[1] });
        };
        im.onerror = function () { bad(new Error('bad_photo')); };
        im.src = fr.result;
      };
      fr.onerror = function () { bad(new Error('bad_photo')); };
      fr.readAsDataURL(file);
    });
  }
  /* ---------- Cash: Reception and Office ---------- */
  var POTS = ['Reception cash', 'Office cash'], CSH = { data: null, month: null, pot: 'All' };
  function potBox(mseg, val) { return '<div class="field" data-potfor="' + mseg + '"><span>Cash taken from <i>*</i></span>' + seg('pot', POTS, val) + '</div>'; }
  function shopBox() { return '<div class="field"><span>We pay the shop from <i>*</i></span>' + seg('shopPot', POTS.concat('UPI / bank', 'Not paid yet'), '') + '</div>'; }
  function wirePot(body) { // only asked when it is paid in cash
    $$('[data-potfor]', body).forEach(function (f) { var m = $('[data-seg="' + f.dataset.potfor + '"]', body), show = function () { f.hidden = segVal(body, f.dataset.potfor) !== 'Cash'; }; m.addEventListener('click', show); show(); });
  }
  function cashAmt(n) { return n === null ? '—' : (n < 0 ? '−' : '') + inr(Math.abs(n)); }
  function cashStrip() { // Today page
    var c = S.st.summary && S.st.summary.cash || S.st.cash; if (!c) return '';
    return '<button type="button" class="cashrow" data-go="cash"><span><small>Cash in Reception</small><b' + (c.rec < 0 ? ' class="warn-t"' : '') + '>' + (c.rec === null ? 'Write it' : cashAmt(c.rec)) + '</b></span>' + (c.off !== undefined ? '<span><small>Cash in Office</small><b' + (c.off < 0 ? ' class="warn-t"' : '') + '>' + (c.off === null ? 'Write it' : cashAmt(c.off)) + '</b></span>' : '') + '<i aria-hidden="true">›</i></button>';
  }
  /* ---------- Today: what was collected, and who still has to pay (owner, 2 Jan 2027) ---------- */
  function payTime(at) { return dShort(String(at).slice(0, 10)) + tShort(at).replace(/^[^,]*/, ''); } // always with the date: 2 Jan, 10:32 AM
  function roomsText(R) { return !R.length ? '' : (R.length > 1 ? 'Rooms ' : 'Room ') + R.join(', ').replace(/, (\d+)$/, ' and $1'); }
  function openPast(id) { var b = openSheet('Room and bill'); b.innerHTML = '<div class="loading">Loading…</div>'; loadStay(b, id); }
  function openCollected() {
    var body = openSheet('Collected'), how = 'All';
    function load(d) { body.innerHTML = '<div class="loading">Loading…</div>'; api('deskCollected', { date: d || '' }).then(draw, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; }); }
    function draw(r) {
      var ms = Object.keys(r.byMethod); if (how !== 'All' && ms.indexOf(how) < 0) how = 'All';
      var L = r.list.map(function (x, i) { return Object.assign({ no: i + 1 }, x); }).filter(function (x) { return how === 'All' || x.method === how; });
      body.innerHTML = '<div class="mbar"><button class="btn btn-quiet sm" type="button" id="cd-p" aria-label="The day before">‹</button><b>' + (r.date === r.today ? 'Today, ' : '') + esc(dShort(r.date)) + '</b><button class="btn btn-quiet sm" type="button" id="cd-n" aria-label="The next day"' + (r.date >= r.today ? ' disabled' : '') + '>›</button></div>' +
        '<div class="calc">' + (how === 'All' ? 'Collected' : esc(how)) + ': <b>' + inr(how === 'All' ? r.total : r.byMethod[how]) + '</b>' + (how === 'All' && ms.length > 1 ? '<br><small>' + ms.map(function (m) { return esc(m) + ' ' + inr(r.byMethod[m]); }).join(' · ') + '</small>' : '') + '</div>' + (ms.length > 1 ? seg('cd-m', ['All'].concat(ms), how) : '') +
        (L.length ? '<div class="list">' + L.map(function (x) {
          var back = x.amount < 0, many = x.parts.length > 1;
          return '<div class="bl' + (x.stay || x.booking ? ' tap' : '') + '" data-i="' + (x.no - 1) + '"><span class="t">' + x.no + '. ' + esc(x.guest || 'Guest') + (x.rooms.length ? ' · ' + roomsText(x.rooms) : '') + '</span><span class="d"><b>' + esc(payTime(x.at)) + ' · ' + (back ? 'Given back · ' : '') + esc(x.method) + '</b>' + (x.ref ? ' · Ref ' + esc(x.ref) : '') + '<br>Taken by ' + esc(x.by) +
            x.parts.map(function (p) { var w = p.what.replace(/^(Purchased for the guest): (.*)$/, function (a, b, c) { var n = NikadiBill.buyName(c); return n.t + (n.d ? ': ' + n.d + ' (' + n.day + ')' : ', purchased for the guest'); }); return many || w ? '<br>' + (many && p.room ? 'Room ' + esc(p.room) + ': ' : '') + (many ? inr(Math.abs(p.amount)) + (w ? ' · ' : '') : '') + esc(w) : ''; }).join('') + '</span><span class="a ' + (back ? 'c-minus' : 'c-plus') + '">' + (back ? '−' : '') + inr(Math.abs(x.amount)) + '</span></div>';
        }).join('') + '</div>' : '<p class="small">Nothing was collected on this day.</p>');
      $('#cd-p', body).onclick = function () { load(addDays(r.date, -1)); }; $('#cd-n', body).onclick = function () { load(addDays(r.date, 1)); };
      wireSegs(body, function () { how = segVal(body, 'cd-m'); draw(r); });
      $$('[data-i].tap', body).forEach(function (b) { b.onclick = function () { var x = r.list[+b.dataset.i]; if (x.stay) openPast(x.stay); else openBooking(x.booking); }; });
    }
    load('');
  }
  function openDues() {
    var body = openSheet('Who still has to pay'); body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskDues', {}).then(function (r) {
      var A = r.list.filter(function (x) { return x.here && x.due > 0; }), B = r.list.filter(function (x) { return !x.here && x.due > 0; }), C = r.list.filter(function (x) { return x.due < 0; });
      function sum(L) { return L.reduce(function (a, x) { return a + Math.abs(x.due); }, 0); }
      function card(x) {
        var many = x.rooms.length > 1, paid = []; // one payment for several rooms is one line
        x.rooms.forEach(function (z) { z.pays.forEach(function (p) { var h = paid.filter(function (y) { return y.at === p.at && y.method === p.method && (y.amount < 0) === (p.amount < 0); })[0]; if (!h) paid.push(h = { at: p.at, method: p.method, amount: 0, rooms: [] }); h.amount += p.amount; if (h.rooms.indexOf(z.room) < 0) h.rooms.push(z.room); }); });
        paid.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
        return '<div class="cpk owek"><h3>' + esc(x.guest) + '</h3><p class="owe-a"><b>' + inr(Math.abs(x.due)) + '</b> ' + (x.due > 0 ? 'to pay' : 'paid too much') + ' · ' + roomsText(x.rooms.map(function (z) { return z.room; })) + '</p>' + x.rooms.map(function (z) {
          function l(t, d, a) { return '<div class="owe-l"><span>' + t + (d ? '<small>' + d + '</small>' : '') + '</span><b>' + a + '</b></div>'; }
          return l('Room ' + z.room + ' · ' + nn(z.nights), esc(dShort(z.checkin)) + ' to ' + esc(dShort(z.checkout)) + (z.discount ? ' · after discount ' + inr(z.discount) : '') + (z.comp ? ' · free stay' : ''), inr(z.total)) +
            z.extras.map(function (e) { return l(esc(e.what), many ? 'Room ' + z.room : 'Extra', inr(e.amount)); }).join('') +
            z.bought.map(function (e) { var n = NikadiBill.buyName(e.what); return l(esc(n.t), (n.d ? esc(n.d) + ' · ' + esc(n.day) : 'Purchased for the guest') + (many ? ' · Room ' + z.room : ''), inr(e.amount)); }).join('');
        }).join('') + paid.map(function (p) { return '<div class="owe-l"><span>' + (p.amount < 0 ? 'Given back · ' : 'Paid · ') + esc(p.method) + '<small>' + esc(payTime(p.at)) + (many ? ' · ' + roomsText(p.rooms) : '') + '</small></span><b><span class="' + (p.amount < 0 ? 'c-minus' : 'c-plus') + '">' + (p.amount < 0 ? '+ ' : '− ') + inr(Math.abs(p.amount)) + '</span></b></div>'; }).join('') + '<div class="owe-l owe-t"><span>' + (x.due > 0 ? 'Still to pay' : 'To give back') + '</span><b>' + inr(Math.abs(x.due)) + '</b></div><div class="btns">' + x.rooms.map(function (z) { return '<button class="btn btn-line" type="button" data-st="' + esc(z.stay) + '">Open room ' + z.room + '</button>'; }).join('') + '</div></div>';
      }
      body.innerHTML = '<div class="calc">Guests in house have to pay: <b>' + inr(sum(A)) + '</b></div>' + (A.length ? A.map(card).join('') : '<p class="small">Everyone staying now has paid.</p>') +
        (B.length ? '<h3 class="idc-h">Checked out, not fully paid · ' + inr(sum(B)) + '</h3>' + B.map(card).join('') : '') + (C.length ? '<h3 class="idc-h">Paid too much · ' + inr(sum(C)) + '</h3>' + C.map(card).join('') : '');
      $$('[data-st]', body).forEach(function (b) { b.onclick = function () { openPast(b.dataset.st); }; });
    }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  /* ---------- Shops we owe: bought for guests, not paid to the shop yet ---------- */
  function oweStrip() {
    var L = (S.st.owes || []).filter(function (x) { return x.owed > 0; }), t = L.reduce(function (a, x) { return a + x.owed; }, 0); if (!t) return '';
    return '<button type="button" class="cashrow owe" data-owe="1"><span><small>We owe the shops</small><b>' + inr(t) + '</b><small>' + L.map(function (x) { return esc(x.shop) + ' ' + inr(x.owed); }).join(' · ') + '</small></span><i aria-hidden="true">›</i></button>';
  }
  function openOwes() {
    var body = openSheet('Shops we owe'); body.innerHTML = '<div class="loading">Loading…</div>';
    function draw(L) {
      var open = L.filter(function (x) { return x.owed; }), t = open.reduce(function (a, x) { return a + Math.max(0, x.owed); }, 0), pays = [];
      L.forEach(function (x) { x.pays.forEach(function (p) { pays.push(Object.assign({ shop: x.shop }, p)); }); }); pays.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      body.innerHTML = '<div class="calc">Nikadi needs to pay: <b>' + inr(t) + '</b></div>' + (open.length ? open.map(function (x) {
        return '<div class="cpk owek"><h3>' + esc(x.shop) + '</h3><p class="owe-a">' + (x.owed > 0 ? '<b>' + inr(x.owed) + '</b> to pay' : '<b>' + inr(-x.owed) + '</b> paid too much') + '</p>' + (x.owed > 0 ? '<p class="small">' + (x.got ? inr(x.got) + ' already collected from guests' : 'Nothing collected from guests yet') + (x.got && x.got < x.owed ? ' · ' + inr(x.owed - x.got) + ' not collected yet' : '') + '</p>' : '') +
          x.list.map(function (l) { return '<div class="owe-l"><span>' + esc(l.what) + '<small>' + esc(dShort(l.date)) + ' · Room ' + esc(l.room) + ' · ' + esc(l.guest) + ' · ' + (l.got ? 'guest paid' : '<b class="warn-t">guest has not paid</b>') + '</small></span><b>' + inr(l.left) + (l.left < l.amount ? '<small>of ' + inr(l.amount) + '</small>' : '') + '</b></div>'; }).join('') +
          (x.owed > 0 ? '<button class="btn btn-gold" type="button" data-pay="' + esc(x.shop) + '">Pay now</button>' : '') + '</div>'; }).join('') : '<p class="small">Nothing to pay. When something is bought for a guest and “Not paid yet” is chosen, it shows here.</p>') +
        (pays.length ? '<h3 class="idc-h">Paid</h3><div class="list">' + pays.slice(0, 20).map(function (p) { return '<div class="bl"><span class="t"><b>' + esc(p.shop) + '</b><small>' + esc(tShort(p.at)) + ' · ' + esc(p.pot) + (p.ref ? ' ' + esc(p.ref) : '') + ' · ' + esc(p.by) + (p.note ? ' · ' + esc(p.note) : '') + (p.fix ? ' · <button class="linkbtn" type="button" data-orm="' + esc(p.id) + '">Remove</button>' : '') + '</small></span><span class="a">' + inr(p.amount) + '</span></div>'; }).join('') + '</div>' : '');
      $$('[data-pay]', body).forEach(function (b) { b.onclick = function () { openOwePay(open.filter(function (x) { return x.shop === b.dataset.pay; })[0], draw); }; });
      $$('[data-orm]', body).forEach(function (b) { b.onclick = function () { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Tap again'; return; } b.disabled = true; api('deskOwePayRemove', { id: b.dataset.orm }).then(function (r) { toast('Removed'); CSH.data = null; draw(r.list); refresh(); }, function (e) { b.disabled = false; toast(errText(e)); }); }; });
    }
    api('deskOwes', {}).then(function (r) { draw(r.list); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  function openOwePay(x, done) {
    var body = openSheet('Pay ' + x.shop);
    body.innerHTML = '<div class="calc">We owe: <b>' + inr(x.owed) + '</b></div><div class="field"><span>How much</span>' + seg('ow-h', ['Full', 'Half', 'Other amount'], 'Full') + '</div>' + field('Amount (₹)', '<input class="input" id="ow-a" inputmode="numeric" value="' + x.owed + '">', true) +
      '<div class="field"><span>Paid from <i>*</i></span>' + seg('ow-p', POTS.concat('UPI', 'Bank transfer'), '') + '</div>' + field('Transaction no. or note', '<input class="input" id="ow-r" maxlength="40" placeholder="optional">') + '<p class="small" id="ow-l"></p><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go"></button>';
    var A = $('#ow-a', body); function amt() { return Number(A.value.replace(/\D/g, '')) || 0; }
    function lab() { var a = amt(); $('#go', body).textContent = 'Paid ' + inr(a); $('#ow-l', body).textContent = a > x.owed ? 'That is more than we owe.' : a === x.owed ? 'This clears the bill.' : 'Still to pay after this: ' + inr(x.owed - a); }
    var was = 'Full'; wireSegs(body, function () { var h = segVal(body, 'ow-h'); if (h !== was) { was = h; A.value = h === 'Full' ? x.owed : h === 'Half' ? Math.round(x.owed / 2) : ''; if (h === 'Other amount') A.focus(); } lab(); });
    A.oninput = lab; lab();
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskOwePay', { shop: x.shop, amount: amt(), pot: segVal(body, 'ow-p'), ref: $('#ow-r', body).value }, function (r) { vibrate(); toast('Written: ' + x.shop + ' paid'); CSH.data = null; closeSheet(); done(r.list); refresh(); }); };
  }
  function cashDone(msg) { return function () { vibrate(); toast(msg); CSH.data = null; closeSheet(); render(); refresh(); }; }
  function viewCash(v) {
    if (!CSH.month) CSH.month = S.st.today.slice(0, 7);
    if (!CSH.data) {
      v.innerHTML = '<div><p class="kicker">Front desk</p><h1>Cash</h1></div><div class="loading">Loading…</div>';
      api('deskCash', { month: CSH.month }).then(function (r) { CSH.data = r; if (S.tab === 'cash') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = CSH.data, s = d.sums, ready = s.rec !== null && s.off !== null, list = d.list.filter(function (x) { return CSH.pot === 'All' || x.pot === CSH.pot; });
    function box(pot, n, sub) {
      return '<div class="kpi cash"><span>' + pot.replace(' cash', '') + '</span><b' + (n < 0 ? ' class="warn-t"' : '') + '>' + cashAmt(n) + '</b><small>' + (n === null ? 'not written yet' : n < 0 ? 'below zero: something is not written' : sub) + '</small>' +
        (n === null ? d.can ? '<button class="btn btn-line sm" type="button" data-cnt="' + pot + '">Write the cash now</button>' : '' : d.owner ? '<button class="linkbtn" type="button" data-cnt="' + pot + '">Correct after counting</button>' : '') + '</div>';
    }
    v.innerHTML = '<div><p class="kicker">Front desk · cash only</p><h1>Cash</h1></div>' +
      '<div class="kpis two-k">' + box(POTS[0], s.rec, 'at the reception now') + (d.office ? box(POTS[1], s.off, 'at the Nikadi Office now') : '') + '</div>' +
      (d.can ? ready ? '<button class="btn btn-gold big-cta" type="button" id="c-col">Collect cash for the office</button><div class="btns"><button class="btn btn-line" type="button" id="c-exp">+ Cash expense</button><button class="btn btn-line" type="button" id="c-oth">Other: change, bank</button></div>'
        : '<div class="note gold"><b>To start</b>Count the cash in Reception and in the Office, and write both amounts once. After that the app keeps count by itself.</div>' : '<p class="small">Only managers collect the cash for the office.</p>') +
      (oweStrip() || '') + monthBar(d.month, 'c') + (d.office ? seg('c-pot', ['All'].concat(POTS), CSH.pot) : '') +
      (list.length ? '<div class="list">' + list.map(function (x) {
        var amt = x.count !== undefined ? '<span class="a">' + inr(x.count) + '</span>' : '<span class="a ' + (x.amount < 0 ? 'c-minus' : 'c-plus') + '">' + (x.amount < 0 ? '−' : '+') + inr(Math.abs(x.amount)) + '</span>';
        return '<div class="bl"><span class="t"><b>' + esc(x.what) + '</b><small>' + (x.sub ? esc(x.sub) + '<br>' : '') + esc(tShort(x.at)) + (d.office ? ' · ' + esc(x.pot) : '') + ' · ' + esc(x.by) + (x.diff ? ' · <b class="warn-t">' + inr(Math.abs(x.diff)) + (x.diff < 0 ? ' less' : ' more') + ' than written</b>' : '') + (x.fix && x.amount < 0 ? ' · <button class="linkbtn" type="button" data-crm="' + esc(x.move) + '">Remove</button>' : '') + '</small></span>' + amt + '</div>';
      }).join('') + '</div>' : '<p class="small">Nothing written in ' + esc(monthName(d.month)) + ' yet.</p>');
    $$('[data-owe]', v).forEach(function (b) { b.onclick = openOwes; });
    $('#cprev', v).onclick = function () { CSH.month = monthShift(CSH.month, -1); CSH.data = null; render(); };
    $('#cnext', v).onclick = function () { CSH.month = monthShift(CSH.month, 1); CSH.data = null; render(); };
    if (d.office) wireSegs(v, function () { CSH.pot = segVal(v, 'c-pot'); render(); });
    $$('[data-cnt]', v).forEach(function (b) { b.onclick = function () { openCashCount(b.dataset.cnt, b.dataset.cnt === POTS[0] ? s.rec : s.off); }; });
    if ($('#c-col', v)) { $('#c-col', v).onclick = openCollect; $('#c-oth', v).onclick = openCashOther; $('#c-exp', v).onclick = function () { go('expenses'); api('deskExpenses', { month: EXP.month || S.st.today.slice(0, 7) }).then(function (r) { EXP.data = r; if (S.tab === 'expenses') { render(); openExpense(null); } }, function (e) { toast(errText(e)); }); }; }
    $$('[data-crm]', v).forEach(function (b) { b.onclick = function () {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sure? Tap again'; return; }
      api('deskCashRemove', { id: b.dataset.crm }).then(function () { toast('Removed'); CSH.data = null; render(); refresh(); }, function (e) { toast(errText(e)); });
    }; });
  }
  function openCashCount(pot, was) {
    var body = openSheet(was === null ? pot + ' now' : 'Correct: ' + pot);
    body.innerHTML = (was === null ? '<p class="small">Count the cash that is there now and write it. This is the start.</p>' : '<div class="calc">Written in the app: <b>' + cashAmt(was) + '</b></div><p class="small">Write what was really counted. The difference stays in the list.</p>') +
      field('Cash counted (₹)', '<input class="input" id="cc-a" inputmode="numeric" placeholder="0 if there is none">', true) + (was === null ? '' : field('Reason', '<input class="input" id="cc-n" maxlength="160" placeholder="optional">')) +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button>';
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskCashCount', { pot: pot, amount: $('#cc-a', body).value.replace(/\D/g, ''), note: $('#cc-n', body) ? $('#cc-n', body).value : '' }, cashDone('Saved')); };
  }
  function openCollect() {
    var d = CSH.data, body = openSheet('Collect cash for the office'), own = d.owner, M = d.managers, others = own ? M : M.filter(function (n) { return n !== d.me; });
    body.innerHTML = '<div class="calc">In Reception now: <b>' + cashAmt(d.sums.rec) + '</b></div>' +
      '<div class="field"><span>Which manager gives it <i>*</i></span>' + seg('gave', others, '') + '</div>' +
      '<div class="field"><span>Which manager collects it' + (own ? ' <i>*</i>' : '') + '</span>' + (own ? seg('took', M, '') : '<b>' + esc(d.me) + '</b>') + '</div>' +
      field('Amount (₹)', '<input class="input" id="co-a" inputmode="numeric">', true) + '<button class="linkbtn" type="button" id="co-all">All of it: ' + cashAmt(d.sums.rec) + '</button>' +
      field('Note', '<input class="input" id="co-n" maxlength="160" placeholder="optional">') +
      '<p class="small" id="co-h"></p><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Collected</button>';
    wireSegs(body);
    function lab() { var a = Number($('#co-a', body).value.replace(/\D/g, '')) || 0; $('#co-h', body).textContent = a ? 'After this: Reception ' + cashAmt(d.sums.rec - a) + ' · Office ' + cashAmt(d.sums.off + a) : ''; }
    $('#co-a', body).oninput = lab; $('#co-all', body).onclick = function () { $('#co-a', body).value = Math.max(0, d.sums.rec); lab(); };
    $('#go', body).onclick = function () {
      if (!segVal(body, 'gave') || (own && !segVal(body, 'took'))) { $('#err', body).textContent = 'Choose the manager who gives it' + (own ? ' and the one who collects it.' : '.'); return; }
      submit(this, $('#err', body), 'deskCashMove', { kind: 'collect', gave: segVal(body, 'gave'), took: segVal(body, 'took'), amount: $('#co-a', body).value.replace(/\D/g, ''), note: $('#co-n', body).value }, cashDone('Now in the office'));
    };
  }
  function openCashOther() {
    var d = CSH.data, W = ['Change for reception', 'Bank deposit', 'Given to the owner'], body = openSheet('Take cash out of the office');
    body.innerHTML = '<div class="calc">In the Office now: <b>' + cashAmt(d.sums.off) + '</b></div><div class="field"><span>What for <i>*</i></span>' + seg('why', W, '') + '</div>' + field('Amount (₹)', '<input class="input" id="cx-a" inputmode="numeric">', true) + field('Note', '<input class="input" id="cx-n" maxlength="120" placeholder="optional">') +
      '<p class="small">For something bought or paid, use “Cash expense” instead.</p><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button>';
    wireSegs(body);
    $('#go', body).onclick = function () {
      var w = segVal(body, 'why'), n = $('#cx-n', body).value.trim(); if (!w) { $('#err', body).textContent = 'Choose what it is for.'; return; }
      submit(this, $('#err', body), 'deskCashMove', { kind: w === W[0] ? 'back' : 'out', amount: $('#cx-a', body).value.replace(/\D/g, ''), note: w === W[0] ? n : w + (n ? ' · ' + n : '') }, cashDone('Saved'));
    };
  }
  var EXP = { data: null, month: null, cat: '' };
  function viewExpenses(v) {
    if (!EXP.month) EXP.month = S.st.today.slice(0, 7);
    if (!EXP.data) {
      v.innerHTML = '<div><p class="kicker">Front desk</p><h1>Expenses</h1></div><div class="loading">Loading…</div>';
      api('deskExpenses', { month: EXP.month }).then(function (r) { EXP.data = r; if (S.tab === 'expenses') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = EXP.data, list = d.list.filter(function (e) { return !EXP.cat || e.group === EXP.cat; });
    var total = d.list.reduce(function (a, e) { return a + e.amount; }, 0), byG = {};
    d.list.forEach(function (e) { byG[e.group] = (byG[e.group] || 0) + e.amount; });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Front desk · money spent for the guest house</p><h1>Expenses</h1></div><button class="btn btn-gold" type="button" id="xadd">+ Add expense</button></div>' +
      monthBar(d.month, 'x') +
      '<div class="kpis"><div class="kpi"><span>Total this month</span><b>' + inr(total) + '</b><small>' + d.list.length + ' entr' + (d.list.length === 1 ? 'y' : 'ies') + '</small></div>' +
      Object.keys(byG).sort(function (a, b) { return byG[b] - byG[a]; }).map(function (g) { return '<button type="button" class="kpi kpi-btn' + (EXP.cat === g ? ' on' : '') + '" data-g="' + esc(g) + '"><span>' + esc(g) + '</span><b>' + inr(byG[g]) + '</b><small>' + (EXP.cat === g ? 'tap to show all' : 'tap to filter') + '</small></button>'; }).join('') + '</div>' +
      (list.length ? '<div class="list">' + list.map(function (e, i) {
        return '<button type="button" class="bl bl-btn" data-x="' + i + '"><span class="t"><b>' + esc(e.category) + (e.item && e.item !== e.category ? ' · ' + esc(e.item) : '') + '</b><small>' + esc(dShort(e.date)) + (e.shop ? ' · ' + esc(e.shop) : '') + ' · ' + esc(e.pot || e.method) + (e.photos ? ' · 📎 ' + e.photos : ' · no bill photo') + (e.stockQty ? ' · +' + e.stockQty + ' to stock' : '') + (owner() && e.by === S.me.name ? (e.shared ? ' · shown to staff' : ' · only you') : '') + '</small></span><span class="a">' + inr(e.amount) + '</span></button>';
      }).join('') + '</div>' : '<p class="small">No expenses ' + (EXP.cat ? 'in ' + esc(EXP.cat) + ' ' : '') + 'for ' + esc(monthName(d.month)) + ' yet.</p>');
    v.insertAdjacentHTML('beforeend', listLink('cats', 'Edit the expense types')); wireLists(v);
    $('#xadd', v).onclick = function () { openExpense(null); };
    $('#xprev', v).onclick = function () { EXP.month = monthShift(EXP.month, -1); EXP.data = null; render(); };
    $('#xnext', v).onclick = function () { EXP.month = monthShift(EXP.month, 1); EXP.data = null; render(); };
    $$('[data-g]', v).forEach(function (b) { b.onclick = function () { EXP.cat = EXP.cat === b.dataset.g ? '' : b.dataset.g; render(); }; });
    $$('[data-x]', v).forEach(function (b) { b.onclick = function () { openExpense(list[+b.dataset.x]); }; });
  }
  function openExpense(e) {
    var d = EXP.data, body = openSheet(e ? 'Expense' : 'Add expense'), photos = [], keep = [];
    var fixable = !e || d.canApprove || (e.by === d.me && String(e.at).slice(0, 10) === S.st.today);
    var opts = d.cats.map(function (g) { return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (c) { return '<option' + (e && e.category === c[0] ? ' selected' : '') + ' data-shop="' + esc((c[1] && c[1].shop) || '') + '" data-stock="' + esc((c[1] && c[1].stock) || '') + '">' + esc(c[0]) + '</option>'; }).join('') + '</optgroup>'; }).join('');
    body.innerHTML = (e && !fixable ? '<div class="note"><b>Read only</b>Only a manager or the owner can change this entry (or the person who entered it, the same day).</div>' : '') +
      field('Date', '<input class="input" id="x-date" type="date" max="' + esc(S.st.today) + '" value="' + esc(e ? e.date : S.st.today) + '">', true) +
      field('What kind of expense', '<select class="input" id="x-cat">' + (e ? opts.indexOf(' selected') < 0 ? '<option selected>' + esc(e.category) + '</option>' : '' : '<option value="" disabled selected>Choose…</option>') + opts + '</select>', true) +
      field('Details (what exactly)', '<input class="input" id="x-item" maxlength="120" placeholder="e.g. 2 bottles Lizol 1 L, November electricity" value="' + esc(e && e.item !== e.category ? e.item : '') + '">') +
      '<div class="two">' + field('Quantity', '<input class="input" id="x-qty" inputmode="numeric" value="' + esc(e && e.qty ? e.qty : '') + '" placeholder="optional">') +
      field('Amount paid (₹)', '<input class="input" id="x-amt" inputmode="numeric" value="' + esc(e ? e.amount : '') + '">', true) + '</div>' +
      field('Shop / paid to', '<input class="input" id="x-shop" list="x-shops" maxlength="120" value="' + esc(e ? e.shop : '') + '" placeholder="Shop name and place"><datalist id="x-shops">' + d.shops.map(function (s1) { return '<option value="' + esc(s1) + '">'; }).join('') + '</datalist>') +
      '<div class="field"><span>Paid by <i>*</i></span>' + seg('x-m', d.methods, e ? e.method : 'Cash') + '</div>' + potBox('x-m', e ? e.pot : '') +
      field('Bill / transaction no.', '<input class="input" id="x-ref" maxlength="40" value="' + esc(e ? e.ref : '') + '" placeholder="optional">') +
      (e ? '' : '<div class="field" id="x-stockf" hidden><span>Add to stock?</span><div class="two"><select class="input" id="x-sitem"><option value="">No</option>' + d.stockItems.map(function (i) { return '<option>' + esc(i) + '</option>'; }).join('') + '</select><input class="input" id="x-sqty" inputmode="numeric" placeholder="How many"></div><small class="small">The stock count goes up by this many.</small></div>') +
      (e && e.stockQty ? '<p class="small">Added ' + e.stockQty + ' × ' + esc(e.stockItem) + ' to stock when this was saved.</p>' : '') +
      '<div class="field"><span>Bill photos</span><div class="ph-grid" id="x-ph"></div>' + (fixable ? '<label class="btn btn-line ph-add">📷 Add bill photo<input type="file" accept="image/*" multiple id="x-file" hidden></label><small class="small">Take a photo of the bill or choose from the gallery (up to 4).</small>' : '') + '</div>' +
      field('Note', '<input class="input" id="x-note" maxlength="300" value="' + esc(e ? e.note : '') + '">') +
      (owner() ? '<label class="toggle"><span>Show this expense to staff<br><span class="small">Off: only you see it. It is always in the CA files.</span></span><input type="checkbox" id="x-share"' + (e && e.shared ? ' checked' : '') + '></label>' : '') +
      (e ? '<p class="small">Entered by ' + esc(e.by) + ' · ' + esc(tShort(e.at)) + (e.edited ? ' · changed ' + esc(e.edited) : '') + '</p>' : '') +
      '<p class="err" id="x-err" role="alert"></p>' +
      (fixable ? '<button class="btn btn-gold big-cta" type="button" id="x-save">' + (e ? 'Save changes' : 'Save expense') + '</button>' + (e ? '<button class="btn btn-quiet sm danger" type="button" id="x-del">Remove this expense</button>' : '') : '');
    if (!fixable) $$('input,select', body).forEach(function (x) { x.disabled = true; });
    wireSegs(body); wirePot(body);
    var cat = $('#x-cat', body);
    function catChanged() {
      var o = cat.selectedOptions[0]; if (!o) return;
      if (o.dataset.shop && !$('#x-shop', body).value) $('#x-shop', body).value = o.dataset.shop;
      var sf = $('#x-stockf', body); if (!sf) return;
      if (o.dataset.stock && d.stockItems.indexOf(o.dataset.stock) >= 0) { sf.hidden = false; $('#x-sitem', body).value = o.dataset.stock; }
      else { sf.hidden = !d.stockItems.length; }
    }
    cat.onchange = catChanged;
    function drawPhotos() {
      var g = $('#x-ph', body);
      g.innerHTML = keep.map(function (k, i) { return '<div class="ph"><img src="' + k.url + '" alt="Bill photo"><button type="button" data-rk="' + i + '" aria-label="Remove photo"' + (fixable ? '' : ' hidden') + '>✕</button></div>'; }).join('') +
        photos.map(function (p1, i) { return '<div class="ph"><img src="' + p1.url + '" alt="New bill photo"><button type="button" data-rp="' + i + '" aria-label="Remove photo">✕</button></div>'; }).join('');
      $$('[data-rk]', g).forEach(function (b) { b.onclick = function () { keep.splice(+b.dataset.rk, 1); drawPhotos(); }; });
      $$('[data-rp]', g).forEach(function (b) { b.onclick = function () { photos.splice(+b.dataset.rp, 1); drawPhotos(); }; });
      $$('img', g).forEach(function (im) { im.onclick = function () { var w = window.open('', '_blank'); if (w) { w.document.write('<title>Bill photo</title><body style="margin:0;background:#111"><img src="' + im.src + '" style="max-width:100%;display:block;margin:auto">'); w.document.close(); } }; });
    }
    var fi = $('#x-file', body);
    if (fi) fi.onchange = function () {
      var files = Array.prototype.slice.call(fi.files || []).slice(0, Math.max(0, 4 - photos.length - keep.length));
      Promise.all(files.map(shrinkPhoto)).then(function (arr) { photos = photos.concat(arr); drawPhotos(); body.closest('.sheet').dataset.dirty = '1'; }, function () { toast('That photo could not be read'); });
      fi.value = '';
    };
    if (e && e.photos) {
      $('#x-ph', body).innerHTML = '<span class="small">Loading photos…</span>';
      api('deskExpensePhoto', { id: e.id }).then(function (r) { keep = r.photos.map(function (p1) { return { id: p1.id, url: p1.data }; }); drawPhotos(); }, function () { $('#x-ph', body).innerHTML = '<span class="small">Could not load the photos.</span>'; });
    }
    var sv = $('#x-save', body);
    if (sv) sv.onclick = function () {
      var x = this, err = $('#x-err', body); err.textContent = '';
      if (!cat.value) { err.textContent = 'Choose what kind of expense it is.'; return; }
      var data = { id: e ? e.id : '', date: $('#x-date', body).value, category: cat.value, item: $('#x-item', body).value.trim(), qty: $('#x-qty', body).value.replace(/\D/g, ''),
        amount: $('#x-amt', body).value.replace(/\D/g, ''), shop: $('#x-shop', body).value.trim(), method: segVal(body, 'x-m'), pot: segVal(body, 'pot'), ref: $('#x-ref', body).value.trim(), note: $('#x-note', body).value.trim(), shared: !!($('#x-share', body) && $('#x-share', body).checked),
        photos: photos.map(function (p1) { return { data: p1.data }; }), keepPhotos: keep.map(function (k) { return k.id; }) };
      if (!e && $('#x-sitem', body) && $('#x-sitem', body).value) { data.stockItem = $('#x-sitem', body).value; data.stockQty = $('#x-sqty', body).value.replace(/\D/g, ''); }
      if (photos.length) x.textContent = 'Uploading photos…';
      submit(x, err, 'deskExpenseSave', data, function () { toast(e ? 'Expense updated' : 'Expense saved'); EXP.data = null; closeSheet(); render(); if (data.stockItem) refresh(); });
    };
    var del = $('#x-del', body);
    if (del) del.onclick = function () {
      var x = this; if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'Sure? Tap again to remove'; return; }
      submit(x, $('#x-err', body), 'deskExpenseRemove', { id: e.id }, function () { toast('Expense removed'); EXP.data = null; closeSheet(); render(); });
    };
    if (!e) catChanged();
  }

  /* ---------- Commission (front desk) ---------- */
  var COM = { data: null, month: null };
  function viewCommission(v) {
    if (!COM.month) COM.month = S.st.today.slice(0, 7);
    if (!COM.data) {
      v.innerHTML = '<div><p class="kicker">Front desk</p><h1>Commission</h1></div><div class="loading">Loading…</div>';
      api('deskCommissions', { month: COM.month }).then(function (r) { COM.data = r; if (S.tab === 'commission') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = COM.data, total = d.list.reduce(function (a, c) { return a + c.amount; }, 0), byP = {};
    d.list.forEach(function (c) { var k = c.name + ' · ' + c.type; byP[k] = (byP[k] || 0) + c.amount; });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Front desk · drivers, brokers and agents</p><h1>Commission</h1></div><button class="btn btn-gold" type="button" id="kadd">+ Add commission</button></div>' +
      monthBar(d.month, 'k') +
      '<div class="kpis"><div class="kpi"><span>Paid this month</span><b>' + inr(total) + '</b><small>' + d.list.length + ' payment' + (d.list.length === 1 ? '' : 's') + '</small></div>' +
      Object.keys(byP).sort(function (a, b) { return byP[b] - byP[a]; }).slice(0, 5).map(function (k) { return '<div class="kpi"><span>' + esc(k) + '</span><b>' + inr(byP[k]) + '</b></div>'; }).join('') + '</div>' +
      (d.list.length ? '<div class="list">' + d.list.map(function (c, i) {
        return '<button type="button" class="bl bl-btn" data-k="' + i + '"><span class="t"><b>' + esc(c.name) + ' · ' + esc(c.type) + '</b><small>' + esc(dShort(c.date)) + ' · ' + esc(nkPhoneShow(c.phone)) + (c.vehicle ? ' · ' + esc(c.vehicle) : '') + (c.guest || c.room ? ' · for ' + esc([c.guest, c.room].filter(Boolean).join(', ')) : '') + ' · ' + esc(c.pot || c.method) + '</small></span><span class="a">' + inr(c.amount) + '</span></button>';
      }).join('') + '</div>' : '<p class="small">No commission paid in ' + esc(monthName(d.month)) + ' yet.</p>') +
      (d.people.length ? '<div class="panel"><div class="sec-h"><h2>Drivers and brokers</h2><span class="small">all time</span></div><div class="list">' + d.people.map(function (p1) {
        return '<div class="bl"><span class="t"><b>' + esc(p1.name) + ' · ' + esc(p1.type) + '</b><small><a href="tel:' + esc(nkPhoneTel(p1.phone)) + '">' + esc(nkPhoneShow(p1.phone)) + '</a>' + (p1.vehicle ? ' · ' + esc(p1.vehicle) : '') + ' · ' + p1.times + ' time' + (p1.times > 1 ? 's' : '') + ' · last ' + esc(dShort(p1.last)) + '</small></span><span class="a">' + inr(p1.total) + '</span></div>';
      }).join('') + '</div></div>' : '');
    v.insertAdjacentHTML('beforeend', listLink('types', 'Edit the types (driver, broker…)')); wireLists(v);
    $('#kadd', v).onclick = function () { openCommission(null); };
    $('#kprev', v).onclick = function () { COM.month = monthShift(COM.month, -1); COM.data = null; render(); };
    $('#knext', v).onclick = function () { COM.month = monthShift(COM.month, 1); COM.data = null; render(); };
    $$('[data-k]', v).forEach(function (b) { b.onclick = function () { openCommission(d.list[+b.dataset.k]); }; });
  }
  function openCommission(c) {
    var d = COM.data, body = openSheet(c ? 'Commission' : 'Add commission');
    var fixable = !c || d.canApprove || (c.by === d.me && String(c.at).slice(0, 10) === S.st.today);
    body.innerHTML = (c && !fixable ? '<div class="note"><b>Read only</b>Only a manager or the owner can change this entry (or the person who entered it, the same day).</div>' : '') +
      field('Name', '<input class="input" id="k-name" maxlength="80" list="k-people" value="' + esc(c ? c.name : '') + '" placeholder="Driver / broker name"><datalist id="k-people">' + d.people.map(function (p1) { return '<option value="' + esc(p1.name) + '">' + esc(p1.type + ' · ' + p1.phone) + '</option>'; }).join('') + '</datalist>', true) +
      '<div class="field"><span>Who is it?</span>' + seg('k-t', d.types, c ? c.type : 'Driver') + '</div>' +
      '<div class="two">' + field('Phone', nkPhoneHtml('k-phone', c ? c.phone : ''), true) + field('Vehicle no. (drivers)', '<input class="input" id="k-veh" maxlength="20" style="text-transform:uppercase" value="' + esc(c ? c.vehicle : '') + '" placeholder="optional">') + '</div>' +
      '<div class="two">' + field('For which guest', '<input class="input" id="k-guest" maxlength="80" value="' + esc(c ? c.guest : '') + '" placeholder="optional">') + field('Room / booking', '<input class="input" id="k-room" maxlength="40" value="' + esc(c ? c.room : '') + '" placeholder="optional">') + '</div>' +
      '<div class="two">' + field('Date', '<input class="input" id="k-date" type="date" max="' + esc(S.st.today) + '" value="' + esc(c ? c.date : S.st.today) + '">') + field('Amount (₹)', '<input class="input" id="k-amt" inputmode="numeric" value="' + esc(c ? c.amount : '') + '">', true) + '</div>' +
      '<div class="field"><span>Paid by <i>*</i></span>' + seg('k-m', d.methods, c ? c.method : 'Cash') + '</div>' + potBox('k-m', c ? c.pot : '') +
      field('Transaction no.', '<input class="input" id="k-ref" maxlength="40" value="' + esc(c ? c.ref : '') + '" placeholder="for UPI / bank">') +
      field('Note', '<input class="input" id="k-note" maxlength="300" value="' + esc(c ? c.note : '') + '">') +
      (c ? '<p class="small">Entered by ' + esc(c.by) + ' · ' + esc(tShort(c.at)) + (c.edited ? ' · changed ' + esc(c.edited) : '') + '</p>' : '') +
      '<p class="err" id="k-err" role="alert"></p>' +
      (fixable ? '<button class="btn btn-gold big-cta" type="button" id="k-save">' + (c ? 'Save changes' : 'Save commission') + '</button>' + (c ? '<button class="btn btn-quiet sm danger" type="button" id="k-del">Remove this entry</button>' : '') : '');
    if (!fixable) $$('input,select', body).forEach(function (x) { x.disabled = true; });
    wireSegs(body); wirePot(body);
    $('#k-name', body).onchange = function () { // known person: fill phone, type, vehicle
      var p1 = d.people.filter(function (x) { return x.name.toLowerCase() === this.value.trim().toLowerCase(); }, this)[0];
      if (p1) { if (!$('#k-phone', body).value) { var sp = nkPhoneSplit(p1.phone); $('#k-phone-cc', body).value = sp[0]; $('#k-phone', body).value = sp[1]; } if (!$('#k-veh', body).value) $('#k-veh', body).value = p1.vehicle || ''; $$('[data-seg="k-t"] button', body).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === p1.type)); }); }
    };
    var sv = $('#k-save', body);
    if (sv) sv.onclick = function () {
      submit(this, $('#k-err', body), 'deskCommissionSave', { id: c ? c.id : '', name: $('#k-name', body).value.trim(), type: segVal(body, 'k-t'), phone: nkPhoneVal('k-phone', body),
        vehicle: $('#k-veh', body).value.trim(), guest: $('#k-guest', body).value.trim(), room: $('#k-room', body).value.trim(), date: $('#k-date', body).value,
        amount: $('#k-amt', body).value.replace(/\D/g, ''), method: segVal(body, 'k-m'), pot: segVal(body, 'pot'), ref: $('#k-ref', body).value.trim(), note: $('#k-note', body).value.trim() },
        function () { toast(c ? 'Updated' : 'Commission saved'); COM.data = null; closeSheet(); render(); });
    };
    var del = $('#k-del', body);
    if (del) del.onclick = function () {
      var x = this; if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'Sure? Tap again to remove'; return; }
      submit(x, $('#k-err', body), 'deskCommissionRemove', { id: c.id }, function () { toast('Removed'); COM.data = null; closeSheet(); render(); });
    };
  }

  /* ---------- Nikadi members ---------- */
  function memberBox(mem, withRates) {
    if (!mem) return '';
    return '<div class="mem-box tier-' + esc(mem.tierKey) + '"><div class="mem-h"><span class="mem-dot"></span><b>' + esc(mem.tier) + ' member</b><span>' + esc(mem.name) + (mem.points != null ? ' · ' + mem.points + ' pts' : '') + '</span></div>' +
      (mem.onsite && mem.onsite.length ? '<p class="mem-l">Please give this guest:</p><ul>' + mem.onsite.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="mem-l">Member rate ' + mem.discount + '% off. No extra in-stay perks at this level.</p>') +
      (withRates ? '<div id="mem-rate"></div>' : '') + '</div>';
  }
  var RATE_KEY = { 'Deluxe Double': 'Deluxe Double (King)', 'Deluxe Twin': 'Deluxe Twin', 'Large Twin': 'Large Twin' };
  /* room types we really have (counted from the Rooms list): 7 Deluxe Double, 2 Deluxe Twin, 2 Large Twin */
  var ROOM_TYPES = ['Deluxe Double', 'Deluxe Twin', 'Large Twin'];
  /* festival months, 24 December to 31 March: non-refundable advance */
  function festStay(cin, cout) {
    function one(d) { var md = String(d || '').slice(5, 10); return md.length === 5 && (md >= '12-24' || md <= '03-31'); }
    if (one(cin)) return true; if (!cout || !(nights(cin, cout) > 0)) return false;
    for (var t = Date.parse(cin + 'T00:00:00Z') + 864e5, e = Date.parse(cout + 'T00:00:00Z'), i = 0; t < e && i < 400; t += 864e5, i++) if (one(new Date(t).toISOString().slice(0, 10))) return true;
    return false;
  }
  var FEST_TELL = '<div class="note bad fest-note"><b>NON-REFUNDABLE ADVANCE · festival months</b>These dates are in our festival months (24 December to 31 March). Tell the guest clearly before taking the advance: once paid, it is not refunded if they cancel, and it cannot be moved to another date.</div>';
  function typeKey(v) { v = String(v || ''); return /large/i.test(v) ? 'Large Twin' : /twin/i.test(v) ? 'Deluxe Twin' : /double|king/i.test(v) ? 'Deluxe Double' : ''; }
  function typeCaps() { var c = { 'Deluxe Double': 0, 'Deluxe Twin': 0, 'Large Twin': 0 }; (S.st.rooms || []).forEach(function (r) { var k = typeKey(r.type) || 'Deluxe Double'; c[k]++; }); return c; }
  function mixParse(v) { var out = [], m, re = /(\d+)\s*(?:x|×)?\s*(Deluxe Double|Deluxe Twin|Large Twin)/gi; while ((m = re.exec(String(v || '')))) out.push([Number(m[1]), typeKey(m[2])]); return out; }
  function memLine(q, applied) { return q && q.member ? '<p class="mem-l mem-auto">' + esc(q.member.tier) + ' member price ' + (applied ? 'applied' : 'would be') + ': <b>' + inr(q.rate) + '</b> a night (' + q.member.discount + '% off ' + inr(q.std) + ')</p>' : ''; }

  /* ---------- forms ---------- */
  function field(label, html, req) { return '<label class="field"><span>' + esc(label) + (req ? ' <i>*</i>' : '') + '</span>' + html + '</label>'; }
  function seg(name, opts, val) { return '<div class="seg" data-seg="' + name + '">' + opts.map(function (o) { return '<button type="button" data-v="' + esc(o) + '" aria-pressed="' + (o === val) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; }
  function segVal(root, name) { var b = $('[data-seg="' + name + '"] [aria-pressed="true"]', root); return b ? b.dataset.v : ''; }
  function wireSegs(root, onchange) {
    $$('[data-seg]', root).forEach(function (sg) {
      sg.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', sg).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); onchange && onchange(); };
    });
  }
  function stepper(id, val, min, max) { return '<div class="stepper" data-min="' + min + '" data-max="' + max + '"><button type="button" data-d="-1" aria-label="Less">−</button><output id="' + id + '">' + val + '</output><button type="button" data-d="1" aria-label="More">+</button></div>'; }
  /* names of the other guests in the room: one box per extra person (up to 9) */
  function compBox() { return '<div class="field comp" id="f-compw"><span>Other guests in the room <small>(names, optional)</small></span><div class="comp-list" id="f-comp"></div></div>'; }
  function compDraw(body, guests, keep) {
    var box = $('#f-comp', body); if (!box) return;
    var have = $$('input', box).map(function (x) { return x.value; }), vals = keep || have, n = Math.min(9, Math.max(0, guests - 1));
    $('#f-compw', body).hidden = n === 0;
    box.innerHTML = Array.apply(null, Array(n)).map(function (_, i) {
      return '<div class="comp-row"><b>' + (i + 2) + '</b><input class="input" maxlength="80" autocomplete="off" placeholder="Guest ' + (i + 2) + ' name" value="' + esc(vals[i] || '') + '"></div>';
    }).join('') + (guests > 10 ? '<p class="small">Names for up to 10 people. Write the others in Notes.</p>' : '');
  }
  function compVal(body) { return $$('#f-comp input', body).map(function (x) { return x.value.trim(); }).filter(Boolean); }
  function wireSteppers(root, onchange) {
    $$('.stepper', root).forEach(function (st) {
      st.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var o = $('output', st), v = Number(o.textContent) + Number(b.dataset.d);
        if (v < Number(st.dataset.min) || v > Number(st.dataset.max)) { vibrate(); return; }
        o.textContent = v; onchange && onchange();
      };
    });
  }
  /* Company bill: GST number first; the name and address come by themselves */
  function gstBox(p, v) {
    return field('GST number', '<input class="input gst-in" id="' + p + '-gst" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(v.gstin || '') + '" placeholder="Type or paste the 15 characters">') +
      '<div class="gst-info small" id="' + p + '-gi" role="status">Only for a company bill. The company name and address come by themselves.</div>' +
      field('Company / billing name', '<input class="input" id="' + p + '-co" maxlength="120" value="' + esc(v.company || '') + '">') +
      field('Company address', '<textarea class="input" id="' + p + '-ad" rows="2" maxlength="240">' + esc(v.address || '') + '</textarea>');
  }
  function gstVals(p, body) { return { gstin: $('#' + p + '-gst', body).value.trim().toUpperCase(), company: $('#' + p + '-co', body).value.trim(), address: $('#' + p + '-ad', body).value.trim() }; }
  function gstMiss(v) { return !v.gstin ? '' : v.gstin.length !== 15 ? 'The GST number needs 15 characters.' : !v.company ? 'Write the company name for the GST bill.' : !v.address ? 'Write the company address for the GST bill.' : ''; } // a GST invoice needs all three
  var GST_WHY = { gst_not_found: 'This number is not registered. Check it with the guest.', gst_no_credit: 'The GST lookups are used up. Write the name and address by hand, and tell the owner.', gst_bad_key: 'The GST lookup key is not working. Write the name and address by hand, and tell the owner.', gst_down: 'The GST service is not answering just now. Write the name and address by hand, or try again in a minute.' };
  function wireGst(p, body) {
    var g = $('#' + p + '-gst', body), box = $('#' + p + '-gi', body), co = $('#' + p + '-co', body), ad = $('#' + p + '-ad', body), last = g.value.trim().toUpperCase(), run = 0;
    function say(html, cls) { box.className = 'gst-info small' + (cls ? ' ' + cls : ''); box.innerHTML = html; }
    function look(v) {
      var n = ++run; say('Searching the GST records…', 'wait');
      api('deskGstLookup', { gstin: v }).then(function (r) {
        if (n !== run || !box.isConnected) return; var f = r.found;
        if (!f) { say((r.state ? '<b>Valid GST number · ' + esc(r.state) + '.</b> ' : '') + (r.why === 'gst_no_key' ? 'Write the company name and address below. ' + (r.owner ? 'To fill them by themselves, turn on “GST lookup” in Settings.' : '') : esc(GST_WHY[r.why] || GST_WHY.gst_down) + ' <button class="linkbtn" type="button" data-again>Try again</button>'), 'warn'); var ag = $('[data-again]', box); if (ag) ag.onclick = function () { look(v); }; return; }
        co.value = f.name; if (f.address) ad.value = f.address; $$('.err', body).forEach(function (x) { x.textContent = ''; });
        var off = f.status && !/^active$/i.test(f.status);
        say('<b>' + (off ? '⚠ GST registration: ' + esc(f.status) : '✓ Found' + (f.status ? ' · Active' : '')) + (f.state ? ' · ' + esc(f.state) : '') + '</b>' + (f.from === 'before' ? ' From an earlier bill here.' : '') + (off ? ' Ask the guest: the company may not be able to use this bill for GST.' : '') + (f.other ? '<br>Also registered as: <button class="linkbtn" type="button" data-other>' + esc(f.other) + '</button> (tap to use this name)' : ''), off ? 'warn' : 'ok');
        var o = $('[data-other]', box); if (o) o.onclick = function () { var was = co.value; co.value = o.textContent; o.textContent = was; };
      }, function (e) { if (n === run && box.isConnected) say(esc(errText(e)), 'warn'); });
    }
    g.addEventListener('input', function () {
      var v = g.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 15); if (g.value !== v) g.value = v;
      if (v === last) return; last = v; run++;
      if (!v) return say('Only for a company bill. The company name and address come by themselves.');
      if (v.length < 15) return say(v.length + ' of 15 characters');
      look(v);
    });
  }
  function submit(btn, errEl, action, data, done) {
    errEl.textContent = ''; busy(btn, true);
    api(action, data).then(function (r) {
      busy(btn, false);
      if (r && r.requested) { vibrate(); toast('Sent to the manager for approval'); closeSheet(); refresh(); return; }
      done(r);
    }, function (e) { busy(btn, false); errEl.textContent = errText(e); if ((e && e.message || e) === 'ref_used') btn.dataset.refsure = data.ref || (data.paidIn ? 'paidIn' : ''); vibrate(); });
  }
  function refSure(btn, ref) { return !!ref && (btn.dataset.refsure === ref || btn.dataset.refsure === 'paidIn'); } // the desk was warned that this payment number is used twice, and tapped again

  /* ---------- Discount: % or ₹ off the room price (new / edit booking, check-in, edit stay, bill, and its own button) ---------- */
  function discBox(o) {
    o = o || {}; var k = o.discKind || '';
    return '<div class="field disc"><span>Discount</span>' + seg('disc', ['No discount', '% off', '₹ off'], k === 'pct' ? '% off' : k === 'amt' ? '₹ off' : 'No discount') +
      '<div class="disc-in"' + (k ? '' : ' hidden') + '><input class="input" id="x-disc" inputmode="decimal" maxlength="7" value="' + esc(k ? o.discVal : '') + '" aria-label="Discount"><small class="small" id="x-disc-h"></small></div></div>';
  }
  function discRead(root) {
    var s = segVal(root, 'disc'), v = Number(String($('#x-disc', root).value).replace(/[^\d.]/g, '')) || 0;
    return s === '% off' && v > 0 ? { discKind: 'pct', discVal: v } : s === '₹ off' && v > 0 ? { discKind: 'amt', discVal: Math.round(v) } : { discKind: '', discVal: 0 };
  }
  function discCut(d, gross) { return d.discKind === 'pct' ? Math.round(gross * Math.min(100, d.discVal) / 100) : d.discKind === 'amt' ? Math.min(d.discVal, gross) : 0; }
  function discLine(d, gross) { var c = discCut(d, gross); return c ? '<br>' + (d.discKind === 'pct' ? 'Discount ' + d.discVal + '%' : 'Discount') + ': − ' + inr(c) + '<br>After discount: <b>' + inr(gross - c) + '</b>' : ''; }
  function discWire(root, fn) {
    var sg = $('[data-seg="disc"]', root), inp = $('#x-disc', root); if (!sg) return;
    function show() { var s = segVal(root, 'disc'); $('.disc-in', root).hidden = s === 'No discount'; $('#x-disc-h', root).textContent = s === '% off' ? 'Percent off the room price of the whole stay' : 'Rupees off the total room price of the whole stay (all nights and rooms)'; fn && fn(); }
    sg.addEventListener('click', function (e) { if (!e.target.closest('button')) return; setTimeout(function () { show(); if (segVal(root, 'disc') !== 'No discount') inp.focus(); }, 0); });
    inp.addEventListener('input', function () { fn && fn(); }); show();
  }
  /* the button beside the price: only the discount, nothing else changes. t = 'booking' or 'stay' */
  function openDiscount(t, o, parentBody) {
    var body = openSheet('Discount · ' + (t === 'stay' ? 'Room ' + o.room : o.guest)), gross = (t === 'stay' ? Number(o.roomTotal) : Number(o.total)) + (o.discount || 0), ask = rcp() && (t === 'stay' || o.status === 'Confirmed');
    body.innerHTML = '<div class="note"><b>' + esc(o.guest) + '</b>Room price ' + inr(gross) + ' for ' + o.nights + (o.nights > 1 ? ' nights' : ' night') + '</div>' + discBox(o.discKind ? o : { discKind: 'pct', discVal: '' }) + '<div class="calc" id="d-calc"></div>' +
      (ask ? field('Reason (goes to the manager for approval)', '<input class="input" id="d-why" maxlength="200">') : '') + '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save discount</button>';
    wireSegs(body);
    discWire(body, function () { var d = discRead(body), c = discCut(d, gross); $('#d-calc', body).innerHTML = c ? inr(gross) + ' − ' + inr(c) + ' = <b>' + inr(gross - c) + '</b>' : 'Room price: <b>' + inr(gross) + '</b>'; });
    $('#go', body).onclick = function () {
      var d = discRead(body); if (t === 'stay') d.stay = o.id; else d.id = o.id; if (ask) d.reason = $('#d-why', body).value;
      submit(this, $('#err', body), 'deskDiscount', d, function (r) { vibrate(); toast(d.discKind ? 'Discount saved' : 'Discount removed'); X.cal = null; X.bookings = null; closeSheet(); if (t === 'stay') drawStay(parentBody, r.stay); else drawBooking(parentBody, r.booking); refresh(); });
    };
  }
  /* ---------- "Is this the same booking?" The server found the same guest and dates; nothing has been saved yet ---------- */
  function sameCard(x) {
    return '<div class="same-c"><b>' + esc(x.guest) + '</b> <span class="st-pill s-' + BSTAT[x.status] + '">' + esc(x.status) + '</span><span>' + esc(x.id) + ' · ' + esc(dShort(x.checkin)) + ' to ' + esc(dShort(x.checkout)) + ' · ' + (x.rooms.length ? 'Room ' + x.rooms.join(', ') : x.roomsNeeded + (x.roomsNeeded > 1 ? ' rooms' : ' room') + (x.roomType && x.roomType !== 'Any' ? ' · ' + esc(x.roomType) : '')) + '</span>' +
      '<span>' + (x.phone ? esc(nkPhoneShow(x.phone)) + ' · ' : '') + inr(x.total) + (x.paid ? ' · paid ' + inr(x.paid) : ' · nothing paid') + '</span><span>Made ' + esc(tShort(x.created)) + ' by ' + esc(x.createdBy || x.source) + '</span></div>';
  }
  function sameAsk(body, list, o) { // o: {again: fn, dates: selector, what: text}
    var box = $('#same', body); if (!box) { box = document.createElement('div'); box.id = 'same'; var g = $('#go', body); g.parentNode.insertBefore(box, g); }
    var go = $('#go', body); go.hidden = true;
    box.innerHTML = '<div class="note gold same"><b>' + (list[0].dates ? 'This booking already exists' : 'This guest already has a booking for some of these nights') + '</b>Nothing is saved yet. Is it the same booking?' + list.slice(0, 4).map(function (x) {
        return sameCard(x) + '<button class="btn btn-gold" type="button" data-same="' + esc(x.id) + '">Yes, same booking: open ' + esc(x.id) + '</button>'; }).join('') +
      '<button class="btn btn-line" type="button" data-new>' + (o.what || 'No, it is a new booking (another room)') + '</button><button class="btn btn-quiet" type="button" data-dates>Change the dates or details</button></div>';
    box.onclick = function (e) {
      var x = e.target.closest('button'); if (!x) return;
      if (x.dataset.same) { var sid = x.dataset.same; toast('No new booking made'); closeSheet(); setTimeout(function () { openBooking(sid); }, 80); return; }
      box.innerHTML = ''; go.hidden = false;
      if ('new' in x.dataset) { o.again(go); return; }
      var d = $(o.dates, body); if (d) { d.scrollIntoView({ block: 'center' }); d.focus(); }
    };
    vibrate(); box.scrollIntoView({ block: 'center' });
  }

  /* free welcome kit: Morning kit (full kit) or Dental kit (for guests on a lower rate) */
  var KIT_OPTS = ['Morning kit', 'Dental kit', 'Choose later'];
  function kitField(cur) {
    return '<div class="field"><span>Free kit for this room</span>' + seg('kit', cur ? ['Morning kit', 'Dental kit', 'No kit'] : KIT_OPTS, cur || 'Choose later') +
      '<small class="small">Morning kit for regular guests: 1 per room. Dental kit only for guests paying a lower rate: one per guest. Taken from stock.</small></div>';
  }
  function kitVal(root) { var v = segVal(root, 'kit'); return v === 'Morning kit' || v === 'Dental kit' ? v : ''; }
  function kitBox(s) {
    return '<button class="kit-room ' + (s.kit ? 'has' : 'none') + '" type="button" id="b-kit"><span><b>' + (s.kit ? esc(s.kit.kind) + ' × ' + s.kit.qty + ' given' : 'Free kit not chosen yet') + '</b><small>' +
      (s.kit ? 'By ' + esc(s.kit.by) + ' · tap to change' : 'Tap to choose Morning kit or Dental kit') + '</small></span><i aria-hidden="true">›</i></button>';
  }
  function openKit(s, parentBody) {
    var body = openSheet('Free kit · Room ' + s.room);
    body.innerHTML = kitField(s.kit ? s.kit.kind : 'Morning kit') +
      '<div class="field"><span>How many</span>' + stepper('k-qty', s.kit ? s.kit.qty : 1, 1, 20) + '</div>' +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save</button>';
    wireSegs(body); wireSteppers(body);
    /* Morning kit: 1 per room; Dental kit: one per guest */
    body.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-seg="kit"] button, .seg button'); if (!b) return; setTimeout(function () { var k = kitVal(body); if (k) $('#k-qty', body).textContent = k === 'Morning kit' ? 1 : (s.guests || 1); }, 0); });
    $('#go', body).onclick = function () {
      var k = kitVal(body);
      submit(this, $('#err', body), 'deskKit', { id: s.id, kit: k, qty: Number($('#k-qty', body).textContent) }, function (res) {
        vibrate(); toast(k ? k + ' saved · Room ' + s.room : 'Kit removed'); closeSheet(); drawStay(parentBody, res.stay);
      });
    };
  }

  function openCheckIn(r) {
    if (!can('checkin')) { toast('Your role cannot check guests in. Ask the owner.'); return; }
    var t = S.st.today, body = openSheet('Check in · Room ' + r.room, 'ready');
    body.innerHTML = '<p class="small">' + esc(r.type + ' · ' + r.beds) + '</p>' +
      field('Guest name', '<input class="input" id="f-guest" autocomplete="off" maxlength="80">', true) +
      field('Phone (optional)', nkPhoneHtml('f-phone', '', ' autocomplete="off"')) + waConsentHtml(undefined, false, true) +
      '<div id="f-mem"></div>' +
      '<div class="field"><span>Guests in this room <i>*</i></span>' + stepper('f-guests', 2, 1, 20) + '</div>' + compBox() +
      '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="f-in" value="' + t + '">', true) +
      field('Check-out', '<input class="input" type="date" id="f-out" value="' + addDays(t, 1) + '">', true) + '</div>' +
      '<div class="field"><span>Stay</span>' + seg('stype', ['Paying guest', 'Free stay'], 'Paying guest') + '</div>' +
      '<div id="f-freew" hidden><div class="field"><span>Whose guest <i>*</i></span>' + seg('comp', S.st.compHosts || [], '') + '</div>' +
      field('Reference', '<input class="input" id="f-cref" maxlength="120" placeholder="e.g. Sent by Prahlad for the festival, temple guest…">') +
      '<p class="small">No charge: no money is shown or collected, and no bill is made. Water, kits and other items are still written on the room and taken from stock.</p></div>' +
      '<div id="f-paid">' +
      field('Agreed rate per night (₹)', '<input class="input" id="f-rate" inputmode="numeric" value="' + r.rate + '">', true) +
      field('Rate note (negotiation)', '<input class="input" id="f-rnote" maxlength="160" placeholder="e.g. Agreed ₹4,000 instead of ₹5,000">') +
      discBox() + '<div class="calc" id="calc"></div>' +
      field('Paid now (₹)', '<input class="input" id="f-adv" inputmode="numeric" placeholder="0">') +
      '<div class="field"><span>Paid by</span>' + paySeg('Cash') + '</div>' + refField('f-ref') + '</div>' +
      kitField() +
      field('Notes', '<textarea class="input" id="f-notes" rows="2" maxlength="300" placeholder="Special requests…"></textarea>') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Check in</button>';
    function calc() {
      var n = nights($('#f-in', body).value, $('#f-out', body).value), rate = Number($('#f-rate', body).value.replace(/\D/g, '')) || 0;
      $('#calc', body).innerHTML = n > 0 ? n + (n > 1 ? ' nights' : ' night') + ' × ' + inr(rate) + ' = <b>' + inr(n * rate) + '</b>' + discLine(discRead(body), n * rate) : 'Check-out must be after check-in';
    }
    discWire(body, calc);
    ['#f-in', '#f-out', '#f-rate'].forEach(function (s) { $(s, body).addEventListener('input', calc); });
    wireSegs(body, function () { var fr = segVal(body, 'stype') === 'Free stay'; $('#f-freew', body).hidden = !fr; $('#f-paid', body).hidden = fr; }); wirePay(body, '#f-adv'); wireSteppers(body, function () { compDraw(body, Number($('#f-guests', body).textContent)); }); calc(); compDraw(body, 2);
    var lastPh = '';
    /* the rate fills itself: the usual price for these dates, or the member price when the phone number is a member's.
       Once someone types a rate by hand it is left alone. */
    var autoRate = true, autoNote = '', lastQ = null;
    $('#f-rate', body).addEventListener('input', function () { autoRate = false; var mr0 = $('#mem-rate', body); if (mr0) mr0.innerHTML = memLine(lastQ, false); });
    var requote = function () {
      var cin = $('#f-in', body).value, cout = $('#f-out', body).value; if (!(nights(cin, cout) > 0)) return;
      api('deskQuote', { rooms: [r.room], checkin: cin, checkout: cout, phone: nkPhoneOk(nkPhoneVal('f-phone', body)) || '' }).then(function (q) {
        if (!$('#f-rate', body)) return; lastQ = q;
        var note = $('#f-rnote', body), was = Number($('#f-rate', body).value.replace(/\D/g, '')) || 0;
        if (autoRate) {
          $('#f-rate', body).value = q.rate; if (!note.value || note.value === autoNote) note.value = q.note; autoNote = q.note; calc();
          if (q.member && was !== q.rate) toast(q.member.tier + ' member price applied: ' + inr(q.rate) + ' a night');
        }
        var mr = $('#mem-rate', body); if (mr) mr.innerHTML = memLine(q, autoRate);
      }, function () {});
    };
    var memLook = function () {
      var ph = nkPhoneOk(nkPhoneVal('f-phone', body));
      if (!ph || ph === lastPh) { if (!ph) { $('#f-mem', body).innerHTML = ''; if (lastPh) requote(); lastPh = ''; } return; }
      lastPh = ph;
      api('deskMember', { phone: ph }).then(function (res) {
        var mem = res.member, box = $('#f-mem', body); if (!box) return;
        if (!mem) { box.innerHTML = '<p class="small">Not a Nikadi member. You can invite them to join for 100 free points.</p>'; requote(); return; }
        box.innerHTML = memberBox(mem, true);
        if (!$('#f-guest', body).value) $('#f-guest', body).value = mem.name;
        requote();
      }, function () {});
    }, memT = 0;
    ['#f-phone', '#f-phone-cc'].forEach(function (q) { $(q, body).addEventListener('input', function () { clearTimeout(memT); memT = setTimeout(memLook, 350); }); });
    ['#f-in', '#f-out'].forEach(function (q) { $(q, body).addEventListener('change', requote); });
    $('#go', body).onclick = function () {
      var free = segVal(body, 'stype') === 'Free stay';
      if (free && !segVal(body, 'comp')) { $('#err', body).textContent = 'Pick whose guest this is.'; vibrate(); return; }
      var wok = waConsentVal(body, nkPhoneVal('f-phone', body));
      if (wok === undefined) { $('#err', body).textContent = 'Ask the guest: may we send WhatsApp messages (welcome, bill)? Tap Guest agreed or No.'; vibrate(); return; }
      var dsc = discRead(body), btn = this, send = function (newOk) { submit(btn, $('#err', body), 'deskCheckIn', { newOk: newOk, discKind: free ? '' : dsc.discKind, discVal: free ? 0 : dsc.discVal, waOk: !!wok, waOffers: !!wok && segVal(body, 'waoff') === 'Yes',
        comp: free ? segVal(body, 'comp') : '', compRef: free ? $('#f-cref', body).value : '',
        room: r.room, guest: $('#f-guest', body).value, phone: nkPhoneVal('f-phone', body), guests: Number($('#f-guests', body).textContent), companions: compVal(body),
        checkin: $('#f-in', body).value, checkout: $('#f-out', body).value, rate: $('#f-rate', body).value.replace(/[^\d]/g, ''),
        rateNote: $('#f-rnote', body).value, advance: $('#f-adv', body).value.replace(/[^\d]/g, ''), method: payArgs(body, '#f-ref').method, split: free ? null : payArgs(body, '#f-ref').split, ref: $('#f-ref', body).value, notes: $('#f-notes', body).value,
        kit: kitVal(body), kitQty: kitVal(body) === 'Morning kit' ? 1 : Number($('#f-guests', body).textContent)
      }, function (res) {
        if (res.same) return sameAsk(body, res.same, { again: function () { send(true); }, dates: '#f-in', what: 'No, check in as a separate guest' });
        vibrate(); toast(res.stay.guest + ' checked in to room ' + r.room); after(2); }); };
      send(false);
    };
    setTimeout(function () { $('#f-guest', body).focus(); }, 50);
  }

  function openPay(s, parentBody) {
    var body = openSheet('Take payment · Room ' + s.room);
    body.innerHTML = '<div class="calc">Balance due: <b>' + inr(Math.max(0, dueOf(s))) + '</b>' + (s.buyDue > 0 ? '<br><small>Room ' + inr(Math.max(0, s.balance)) + ' + purchases ' + inr(s.buyDue) + '</small>' : '') + '</div>' +
      field('Amount (₹)', '<input class="input" id="f-amt" inputmode="numeric" value="' + (dueOf(s) > 0 ? dueOf(s) : '') + '">', true) +
      '<div class="field"><span>Paid by</span>' + paySeg('Cash') + '</div>' + refField('f-ref') +
      field('Note', '<input class="input" id="f-note" maxlength="120" placeholder="Optional">') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save payment</button>';
    wireSegs(body); wirePay(body, '#f-amt');
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskPay', Object.assign({ id: s.id, amount: $('#f-amt', body).value.replace(/[^\d]/g, ''), note: $('#f-note', body).value }, payArgs(body, '#f-ref')),
        function (res) { vibrate(); toast(res.shared ? 'Saved: ' + res.shared.map(function (x) { return inr(x.amount) + ' to room ' + x.room; }).join(', ') : res.buy > 0 ? 'Saved, with ' + inr(res.buy) + ' for the purchases' : 'Payment saved'); closeSheet(); drawStay(parentBody, res.stay); });
    };
  }

  /* ---------- Extend a stay / shift the guest to another room (owner, 30 Dec 2026) ---------- */
  /* the rooms of a stay with their nights and rate, for any dates: [{room, from, to, nights, rate}] */
  function legRows(s, cin, cout, rates) {
    var L = s.legs && s.legs.length ? s.legs : [{ room: s.room, from: cin, rate: s.rate }];
    function cl(d) { return d < cin ? cin : d > cout ? cout : d; }
    return L.map(function (g, i) { var a = i ? cl(g.from) : cin, b = i < L.length - 1 ? cl(L[i + 1].from) : cout; return { room: g.room, from: a, to: b, nights: Math.max(0, nights(a, b)), rate: Number(rates ? rates[i] : g.rate) || 0 }; }).filter(function (g) { return g.nights > 0; });
  }
  function legTotal(rows) { return rows.reduce(function (a, g) { return a + g.nights * g.rate; }, 0); }
  function rateFields(s, id, label) { // one rate, or one for each room of the stay
    if (!s.legs) return field(label, '<input class="input" id="' + id + '" inputmode="numeric" value="' + esc(s.rate) + '">');
    return '<input type="hidden" id="' + id + '" value="' + esc(s.rate) + '">' + s.legs.map(function (g, i) {
      return g.nights > 0 ? field(label.replace('per night', 'per night · Room ' + g.room + ' (' + dShort(g.from) + ' to ' + dShort(g.to) + ')'), '<input class="input" data-legr="' + i + '" inputmode="numeric" value="' + esc(g.rate) + '">') : ''; }).join('');
  }
  function rateRead(s, id, root) { return s.legs.map(function (g, i) { var x = $('[data-legr="' + i + '"]', root); return x ? Number(x.value.replace(/\D/g, '')) || 0 : g.rate; }); }
  function legBox(s) {
    if (!s.legs) return '';
    var rows = s.legs.filter(function (g) { return g.nights > 0; }), x = s.shift, h = '';
    if (rows.length > 1) h += '<div class="note"><b>Rooms during this stay</b>' + rows.map(function (g) { return 'Room ' + g.room + ' · ' + esc(dShort(g.from)) + ' to ' + esc(dShort(g.to)) + ' · ' + nn(g.nights) + (g.done ? '' : ' (planned)'); }).join('<br>') + '</div>';
    if (x) h += '<div class="note gold" id="legbox"><b>' + (x.due ? 'Shifts to room ' + x.room + (x.on < S.st.today ? ' (was due ' + esc(dShort(x.on)) + ')' : ' today') : 'Shifts to room ' + x.room + ' on ' + esc(dShort(x.on))) + '</b>' +
      (x.due ? (x.status === 'Ready' ? 'Room ' + x.room + ' is ready. Tap when the guest has moved.' : x.status === 'Occupied' ? 'Room ' + x.room + ' still has a guest. Check them out and clean it first.' : 'Room ' + x.room + ' must be cleaned first.') : 'Room ' + x.room + ' is kept for this guest on the calendar.') +
      (mgr() ? (x.due && x.status === 'Ready' ? '<div class="field"><span>Room ' + s.room + ' after the shift</span>' + seg('sh-from', ['Needs cleaning', 'Back to ready'], 'Needs cleaning') + '</div><button class="btn btn-gold big-cta" type="button" id="sh-now">Shift now to room ' + x.room + '</button>' : '') + '<button class="btn btn-quiet" type="button" id="sh-no">' + (x.ext ? 'Cancel these extra nights' : 'Cancel the shift') + '</button><p class="err" id="sh-err" role="alert"></p>' : '') + '</div>';
    return h;
  }
  function wireLegBox(s, body) {
    var x = $('#legbox', body), b; if (!x) return; wireSegs(x);
    if ((b = $('#sh-now', x))) b.onclick = function () { var ready = segVal(x, 'sh-from') === 'Back to ready'; submit(b, $('#sh-err', x), 'deskShiftNow', { id: s.id, fromReady: ready }, function (r) { shifted(s, r, ready, body); }); };
    var c = $('#sh-no', x); if (c) c.onclick = function () { if (!c.dataset.sure) { c.dataset.sure = 1; c.textContent = 'Tap again: ' + (s.shift.ext ? 'guest leaves on ' + dShort(s.shift.on) : 'guest stays in room ' + s.room); return; } submit(c, $('#sh-err', x), 'deskShiftCancel', { id: s.id }, function (r) { toast('Shift cancelled'); X.cal = null; drawStay(body, r.stay); refresh(); }); };
  }
  function shifted(s, r, ready, body) { vibrate(); toast('Shifted to room ' + r.stay.room + '. Room ' + s.room + (ready ? ' is ready again.' : ' needs cleaning.')); X.cal = null; drawStay(body, r.stay); var t = body.parentNode && $('h2,.sh-t', body.parentNode); if (t && !body.contains(t)) t.textContent = 'Room ' + r.stay.room; refresh(); }
  function openShift(s, parentBody) {
    var t = S.st.today, body = openSheet('Extend / shift · Room ' + s.room), M = ['Extend, same room', 'Extend, other room'], D = null, pick = 0, seq = 0, typed = false;
    var minD = s.checkin; (s.legs || []).forEach(function (g, i) { if (i && g.done) minD = g.from; });
    var canShift = s.checkout > t || s.checkout > addDays(minD, 1); if (canShift) M.push('Shift room');
    var maxD = addDays(s.checkout, -1), defD = t < minD ? minD : t > maxD ? maxD : t;
    body.innerHTML = '<div class="note"><b>' + esc(s.guest) + '</b>Room ' + s.room + ' · ' + esc(dShort(s.checkin)) + ' to ' + esc(dShort(s.checkout)) + (s.comp ? ' · free stay' : ' · ' + inr(s.rate) + ' per night') + '</div>' +
      '<div class="field"><span>What do you want to do?</span>' + seg('sx-m', M, M[0]) + '</div>' +
      '<div class="field" id="sx-nw"><span>Extra nights</span>' + stepper('sx-n', 1, 1, 60) + '</div>' +
      '<div id="sx-dw" hidden>' + field('In the new room from the night of', '<input class="input" type="date" id="sx-d" min="' + esc(minD) + '" max="' + esc(maxD) + '" value="' + esc(defD) + '">') + '</div>' +
      '<div class="field" id="sx-rw" hidden><span id="sx-rl">New room</span><div class="pick" id="sx-r"></div></div>' +
      (s.comp ? '' : '<div class="field" id="sx-pw" hidden><span>Price in the new room</span>' + seg('sx-p', ['Same price', 'Different price'], 'Same price') + '<div id="sx-ow" hidden><input class="input" id="sx-o" inputmode="numeric" aria-label="Price per night in the new room"><small class="small" id="sx-oh"></small></div></div>') +
      '<div class="field" id="sx-tw" hidden><span>When does the guest move?</span>' + seg('sx-t', ['Now', 'Later'], 'Later') + '<small class="small" id="sx-th"></small></div>' +
      '<div class="field" id="sx-fw" hidden><span>Room ' + s.room + ' after the shift</span>' + seg('sx-f', ['Needs cleaning', 'Back to ready'], 'Needs cleaning') + '</div>' +
      '<div class="calc" id="sx-c"></div>' + (rcp() ? '<div id="sx-ww" hidden>' + field('Reason for this price (goes to the manager)', '<input class="input" id="sx-w" maxlength="200">', true) + '</div>' : '') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save</button>';
    function mode() { return M.indexOf(segVal(body, 'sx-m')); }
    function ask() { return { id: s.id, mode: mode() === 2 ? 'shift' : 'extend', nights: Number($('#sx-n', body).textContent), from: $('#sx-d', body).value }; }
    function load() {
      var me = ++seq; D = null; draw();
      api('deskShiftRooms', ask()).then(function (r) { if (me !== seq) return; D = r; $('#err', body).textContent = ''; var x = room(); if (!x || !x.free) pick = 0; draw(); }, function (e) { if (me === seq) $('#err', body).textContent = errText(e); });
    }
    function room() { return D && D.rooms.filter(function (r) { return r.room === pick; })[0]; }
    function same() { return !s.comp && segVal(body, 'sx-p') !== 'Different price'; }
    function price() { return s.comp ? 0 : same() ? D.rate : Number($('#sx-o', body).value.replace(/\D/g, '')) || 0; }
    function draw() {
      var m = mode(), other = m > 0, x = room(), can0 = !!D, now = false;
      $('#sx-nw', body).hidden = m === 2; $('#sx-dw', body).hidden = m !== 2; $('#sx-rw', body).hidden = !other;
      if ($('#sx-pw', body)) $('#sx-pw', body).hidden = !(other && x);
      if (D && other) {
        $('#sx-rl', body).textContent = 'New room · ' + dShort(D.from) + ' to ' + dShort(D.to);
        $('#sx-r', body).innerHTML = D.rooms.map(function (r) { var ok = r.free && r.room !== D.room; return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (r.room === pick) + '"' + (ok ? '' : ' disabled') + (r.why ? ' title="' + esc(r.why) + '"' : '') + '><b>' + r.room + '</b><small>' + esc(r.room === D.room ? 'Now' : ok ? r.type.replace('Deluxe ', '') : 'Taken') + '</small></button>'; }).join('');
      }
      if (x && !s.comp) {
        var o = $('#sx-o', body); $('#sx-ow', body).hidden = same(); if (!typed) o.value = x.usual;
        $('#sx-oh', body).textContent = 'Usual price of room ' + x.room + ': ' + inr(x.usual) + ' per night';
      }
      var today0 = other && x && D && D.from <= t; $('#sx-tw', body).hidden = !today0;
      if (today0) {
        var rd = x.status === 'Ready'; $$('[data-seg="sx-t"] button', body)[0].disabled = !rd;
        if (!rd) $$('[data-seg="sx-t"] button', body).forEach(function (b, i) { b.setAttribute('aria-pressed', i === 1); });
        $('#sx-th', body).textContent = rd ? 'Later: tap “Shift now” in the room when the guest moves.' : x.status === 'Occupied' ? 'Room ' + x.room + ' still has a guest. Tap “Shift now” after it is free and cleaned.' : 'Room ' + x.room + ' must be cleaned first, then tap “Shift now”.';
        now = segVal(body, 'sx-t') === 'Now';
      }
      $('#sx-fw', body).hidden = !now;
      var c = $('#sx-c', body), go = $('#go', body); go.disabled = true; c.innerHTML = '';
      if (!D) { c.textContent = 'Checking the rooms…'; return; }
      if (!other) {
        var r0 = D.rooms.filter(function (r) { return r.room === D.room; })[0];
        if (!r0.free) { c.innerHTML = 'Room ' + r0.room + ' is taken from ' + esc(dShort(D.from)) + ' (' + esc(r0.why) + '). Choose <b>Extend, other room</b>.'; return; }
      } else if (!x) { c.textContent = 'Pick the new room.'; return; }
      var rows = (s.legs && s.legs.length ? s.legs : [{ room: s.room, from: s.checkin, rate: s.rate, done: true }]).filter(function (g) { return m !== 2 || g.done || g.from < D.from; }).map(function (g) { return { room: g.room, from: g.from, rate: g.rate }; });
      if (other) rows.push({ room: x.room, from: D.from, rate: price() });
      rows = legRows({ legs: rows }, s.checkin, D.to); var tot = legTotal(rows);
      c.innerHTML = rows.map(function (g) { return 'Room ' + g.room + ' · ' + esc(dShort(g.from)) + ' to ' + esc(dShort(g.to)) + ' · ' + nn(g.nights) + (s.comp ? '' : ' × ' + inr(g.rate)); }).join('<br>') + (s.comp ? '' : '<br>Room total <b>' + inr(tot) + '</b>' + discLine(s, tot));
      var special = other && !s.comp && price() !== D.rate && price() !== x.usual; if ($('#sx-ww', body)) $('#sx-ww', body).hidden = !special;
      go.disabled = other && !s.comp && !(price() > 0);
      go.textContent = rcp() && special ? 'Send for approval' : m === 0 ? 'Extend to ' + dShort(D.to) : now ? 'Shift now to room ' + x.room : m === 1 ? 'Extend in room ' + x.room : 'Plan the shift to room ' + x.room;
    }
    wireSegs(body, draw);
    $('[data-seg="sx-m"]', body).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', this).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); pick = 0; load(); };
    wireSteppers(body, load); $('#sx-d', body).onchange = load;
    $('#sx-r', body).onclick = function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; pick = Number(b.dataset.room); typed = false; draw(); };
    if ($('#sx-o', body)) $('#sx-o', body).oninput = function () { typed = true; draw(); };
    load();
    $('#go', body).onclick = function () {
      var d = ask(), other = mode() > 0, ready = segVal(body, 'sx-f') === 'Back to ready';
      if (other) { d.room = pick; d.same = !s.comp && same(); if (!d.same && !s.comp) d.rate = price(); d.now = !$('#sx-tw', body).hidden && segVal(body, 'sx-t') === 'Now'; d.fromReady = d.now && ready; }
      if ($('#sx-w', body)) d.reason = $('#sx-w', body).value;
      submit(this, $('#err', body), 'deskShift', d, function (r) {
        closeSheet(); if (r.moved) return shifted(s, r, ready, parentBody);
        vibrate(); toast(!other ? 'Extended to ' + dShort(r.stay.checkout) : 'Saved: room ' + d.room + ' from ' + dShort(D.from)); X.cal = null; drawStay(parentBody, r.stay); refresh();
      });
    };
  }

  function openEdit(s, parentBody) {
    var body = openSheet('Edit stay · Room ' + s.room);
    body.innerHTML = field('Guest name', '<input class="input" id="f-guest" maxlength="80" value="' + esc(s.guest) + '">', true) +
      field('Phone', nkPhoneHtml('f-phone', s.phone || '')) + waConsentHtml(s.waOk ? true : s.phone ? false : undefined, s.waOffers, true) +
      '<div class="field"><span>Guests</span>' + stepper('f-guests', s.guests, 1, 20) + '</div>' + compBox() +
      '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="f-in" value="' + esc(s.checkin) + '">') +
      field('Check-out', '<input class="input" type="date" id="f-out" value="' + esc(s.checkout) + '">') + '</div>' +
      '<div class="btns"><button class="btn btn-quiet" type="button" id="x1">+1 night</button><button class="btn btn-quiet" type="button" id="x2">+2 nights</button></div>' +
      (s.comp ? field('Free stay reference', '<input class="input" id="f-cref" maxlength="120" value="' + esc(s.compRef || '') + '">') + '<input type="hidden" id="f-rate" value=""><input type="hidden" id="f-rnote" value="">' :
      rateFields(s, 'f-rate', 'Agreed rate per night (₹)') +
      field('Rate note', '<input class="input" id="f-rnote" maxlength="160" value="' + esc(s.rateNote || '') + '">') + discBox(s)) +
      (!s.comp && rcp() ? '<p class="small">Changing the rate or the discount needs a manager\'s approval. Write why below.</p>' + field('Reason for the change', '<input class="input" id="f-why" maxlength="200">') : '') +
      '<div class="calc" id="calc"></div>' +
      '<p class="small">To give the guest another room, close this and tap “Extend / shift room”.</p>' +
      field('Notes', '<textarea class="input" id="f-notes" rows="2" maxlength="300">' + esc(s.notes || '') + '</textarea>') +
      (s.comp ? '' : '<details class="billx" open><summary>Company bill (GST)</summary>' + gstBox('f', s) + field('Email for the bill', '<input class="input" id="f-mail" type="email" inputmode="email" autocomplete="off" maxlength="80" value="' + esc(s.email || '') + '" placeholder="Optional">') + '</details>') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save changes</button>';
    if (!s.comp) wireGst('f', body);
    function calc() {
      var n = nights($('#f-in', body).value, $('#f-out', body).value), rate = Number($('#f-rate', body).value.replace(/\D/g, '')) || 0;
      if (n > 0 && s.legs && !s.comp) { var rows = legRows(s, $('#f-in', body).value, $('#f-out', body).value, rateRead(s, 'f-rate', body)), sum = legTotal(rows); $('#calc', body).innerHTML = rows.map(function (g) { return 'Room ' + g.room + ': ' + nn(g.nights) + ' × ' + inr(g.rate); }).join('<br>') + ' = <b>' + inr(sum) + '</b>' + discLine(discRead(body), sum); return; }
      $('#calc', body).innerHTML = n > 0 ? (s.comp ? n + (n > 1 ? ' nights' : ' night') + ' · free stay' : n + (n > 1 ? ' nights' : ' night') + ' × ' + inr(rate) + ' = <b>' + inr(n * rate) + '</b>' + discLine(discRead(body), n * rate)) : 'Check-out must be after check-in';
    }
    if (!s.comp) discWire(body, function () { calc(); });
    ['#f-in', '#f-out', '#f-rate'].forEach(function (x) { $(x, body).addEventListener('input', calc); });
    $$('[data-legr]', body).forEach(function (x) { x.addEventListener('input', calc); });
    $('#x1', body).onclick = function () { $('#f-out', body).value = addDays($('#f-out', body).value, 1); calc(); };
    $('#x2', body).onclick = function () { $('#f-out', body).value = addDays($('#f-out', body).value, 2); calc(); };
    wireSteppers(body, function () { compDraw(body, Number($('#f-guests', body).textContent)); }); calc(); compDraw(body, s.guests, s.companions || []);
    wireSegs(body);
    $('#go', body).onclick = function () {
      var d = { id: s.id, companions: compVal(body), guest: $('#f-guest', body).value, phone: nkPhoneVal('f-phone', body), guests: Number($('#f-guests', body).textContent),
        checkin: $('#f-in', body).value, checkout: $('#f-out', body).value, rate: $('#f-rate', body).value.replace(/[^\d]/g, ''), rateNote: $('#f-rnote', body).value, notes: $('#f-notes', body).value };
      if (!s.comp && gstMiss(gstVals('f', body))) { $('#err', body).textContent = gstMiss(gstVals('f', body)); vibrate(); return; }
      if (s.comp) { delete d.rate; delete d.rateNote; d.compRef = $('#f-cref', body).value; } else Object.assign(d, discRead(body), gstVals('f', body), { email: $('#f-mail', body).value.trim() });
      var wok2 = waConsentVal(body, d.phone); if (wok2 != null) { d.waOk = wok2; d.waOffers = wok2 && segVal(body, 'waoff') === 'Yes'; }
      if ($('#f-why', body)) d.reason = $('#f-why', body).value;
      if (s.legs && !s.comp) { d.legRates = rateRead(s, 'f-rate', body); delete d.rate; }
      submit(this, $('#err', body), 'deskUpdateStay', d, function (res) {
        toast('Stay updated');
        closeSheet(); drawStay(parentBody, res.stay);
      });
    };
  }

  function wireOutBought(s, body, redo) { var b = $('#bgt-pay', body); if (b) b.onclick = function () { openBoughtPay(s, Number(b.dataset.due), function (st) { s.bought = st.bought; s.buyDue = st.buyDue; $('#o-bgt', body).innerHTML = '<div class="note ok"><b>Paid</b>The guest paid for the purchases.</div>'; if (redo) redo(); }); }; }
  function openCheckOutFree(s) {
    if (!can('checkin')) { toast('Your role cannot check guests out. Ask the owner.'); return; }
    var body = openSheet('Check out · Room ' + s.room, 'out'), n = Math.max(1, nights(s.checkin, S.st.today));
    body.innerHTML = '<div class="note comp-note"><b>' + esc(s.guest) + ' · free stay</b>' + esc(s.comp) + (s.compRef ? ' · ' + esc(s.compRef) : '') + '</div>' +
      clStay(s, true) + '<div id="o-bgt">' + boughtBox(s, true) + '</div><div class="field"><span>Nights stayed</span>' + stepper('f-n', n, 1, 365) + '</div>' +
      '<p class="small">No bill is made and nothing is sent to the guest. The items given stay on the record.</p>' +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Check out</button>';
    wireSteppers(body); wireOutBought(s, body);
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskCheckOut', { id: s.id, nights: Number($('#f-n', body).textContent) }, function () { vibrate(); toast('Checked out. Room ' + s.room + ' needs cleaning.'); after(2); });
    };
  }

  function openCheckOut(s, parentBody) {
    if (!can('checkin')) { toast('Your role cannot check guests out. Ask the owner.'); return; }
    if (s.comp) return openCheckOutFree(s);
    var body = openSheet('Check out · Room ' + s.room, 'out');
    var n = Math.max(1, nights(s.checkin, S.st.today));
    body.innerHTML = '<div class="note"><b>' + esc(s.guest) + '</b>In since ' + esc(dShort(s.checkin)) + ' · planned check-out ' + esc(dShort(s.checkout)) + '</div>' +
      (!s.billSolo && s.billWith && s.billWith.length ? '<div class="note gold"><b>One bill for rooms ' + s.billWith.concat([Number(s.room)]).sort(function (a, c) { return a - c; }).join(', ') + '</b>The same guest is paying. Check out each room; they all go on one bill with one invoice number, each room and its extras shown separately.</div>' : '') +
      clStay(s, true) + '<div id="o-bgt">' + boughtBox(s, true) + '</div><div class="field"><span>Nights to charge</span>' + stepper('f-n', n, 1, 365) + '</div>' +
      '<div class="bill" id="sum"></div>' +
      '<div class="field"><span>Greet the guest as</span>' + titleSeg('b-title', s.title || '') + '</div>' +
      '<details class="billx"' + (s.gstin || s.company ? ' open' : '') + '><summary>Bill details · email, company, GSTIN</summary>' +
      field('Guest email (the PDF bill is emailed 12 hours after check-out)', '<input class="input" id="b-mail" type="email" inputmode="email" autocomplete="off" maxlength="80" value="' + esc(s.email || (s.member && s.member.email) || '') + '" placeholder="Optional">') +
      gstBox('b', s) + '</details>' +
      '<p class="err" id="err" role="alert"></p><div id="conf"></div>' +
      '<button class="btn btn-gold big-cta" id="go" type="button">Check out and make bill</button>' +
      '<p class="small">After check-out the room turns red until someone marks it as cleaned.</p>';
    function bal() { var nn = Number($('#f-n', body).textContent); var g = legTotal(outRows(nn)); return g - discCut(s, g) + extrasFor(s, nn) - s.paid + (s.buyDue || 0); } // with what was purchased for the guest
    function outRows(n) { return legRows(Object.assign({}, s, { legs: s.legs && s.legs.filter(function (g) { return g.done; }) }), s.checkin, addDays(s.checkin, n)); } // a shift that is still planned does not count: the guest is leaving
    function sum() {
      var nn = Number($('#f-n', body).textContent), b = bal();
      var rows = outRows(nn), g = legTotal(rows);
      $('#sum', body).innerHTML = rows.map(function (x) { return '<div class="bl"><span class="t">Room ' + (rows.length > 1 ? x.room + ' ' : '') + '· ' + x.nights + ' × ' + inr(x.rate) + '</span><span class="a">' + inr(x.nights * x.rate) + '</span></div>'; }).join('') + (discCut(s, g) ? '<div class="bl paid"><span class="t">' + esc(s.discText) + '</span><span class="a">− ' + inr(discCut(s, g)) + '</span></div>' : '') +
        '<div class="bl"><span class="t">Extras</span><span class="a">' + inr(extrasFor(s, nn)) + '</span></div>' + (s.buyDue > 0 ? '<div class="bl"><span class="t">Purchased for the guest</span><span class="d">' + esc((s.bought || []).filter(function (p) { return p.left > 0; }).map(function (p) { var n = NikadiBill.buyName(p.what); return n.t + (n.d ? ' ' + n.day : ''); }).join(', ')) + ' · no GST</span><span class="a">' + inr(s.buyDue) + '</span></div>' : '') + '<div class="bl paid"><span class="t">Paid</span><span class="a">− ' + inr(s.paid) + '</span></div>' +
        '<div class="bl due"><span class="t">' + (b > 0 ? 'Collect now' : b < 0 ? 'Refund to guest' : 'Fully paid') + '</span><span class="a">' + inr(Math.abs(b)) + '</span></div>';
      $('#conf', body).innerHTML = ''; var g = $('#go', body); if (g) g.hidden = false;
    }
    wireSteppers(body, sum); sum(); wireOutBought(s, body, sum); wireGst('b', body);
    wireTitleSeg(body);
    function billArgs() { return { sendEmail: false, title: titleVal(body, 'b-title'), email: $('#b-mail', body).value.trim(), company: gstVals('b', body).company, gstin: gstVals('b', body).gstin, address: gstVals('b', body).address }; }
    function outDone(res) { vibrate(); toast('Checked out. Room ' + s.room + ' needs cleaning.'); after(2); if (res && res.bill) setTimeout(function () { openBill(res.bill, { emailed: res.emailed, auto: true }); }, 350); }
    function doOut(btn) {
      submit(btn, $('#err', body), 'deskCheckOut', Object.assign({ id: s.id, nights: Number($('#f-n', body).textContent) }, billArgs()), outDone);
    }
    $('#go', body).onclick = function () {
      var ms = gstMiss(gstVals('b', body)); $('#err', body).textContent = ms; if (ms) { vibrate(); return; }
      var b = bal(), btn = this;
      if (b === 0) return doOut(btn);
      $('#conf', body).innerHTML = '<div class="conf">' + (b > 0 ? inr(b) + ' is still due. Take the payment first, or check out anyway?' : 'The guest has paid ' + inr(-b) + ' more than the bill. Refund it first, or check out and refund later?') +
        '<div class="btns">' + (b > 0 ? '<button class="btn btn-line" type="button" id="cpay">Take ' + inr(b) + '</button>' : '<button class="btn btn-line" type="button" id="cref">Refund ' + inr(-b) + '</button>') + '<button class="btn btn-quiet" type="button" id="cgo">Check out anyway</button></div></div>';
      var cr = $('#cref', body);
      if (cr) cr.onclick = function () { openRefund('stay', Object.assign({}, s, { balance: b }), null, -b); };
      btn.hidden = true;
      var cp = $('#cpay', body);
      if (cp) cp.onclick = function () {
        var nn = Number($('#f-n', body).textContent);
        var pb = openSheet('Payment before check-out');
        pb.innerHTML = field('Amount (₹)', '<input class="input" id="p-amt" inputmode="numeric" value="' + b + '">') + '<div class="field"><span>Paid by</span>' + paySeg('Cash') + '</div>' + refField('p-ref') +
          '<p class="err" id="perr" role="alert"></p><button class="btn btn-gold big-cta" id="pgo" type="button">Save payment and check out</button>';
        wireSegs(pb); wirePay(pb, '#p-amt');
        $('#pgo', pb).onclick = function () {
          var x = this, amt = Number($('#p-amt', pb).value.replace(/\D/g, '')) || 0; busy(x, true);
          api('deskPay', { id: s.id, amount: amt, buy: Math.min(s.buyDue || 0, Math.max(0, amt - Math.max(0, b - (s.buyDue || 0)))), method: payArgs(pb, '#p-ref').method, split: payArgs(pb, '#p-ref').split, ref: $('#p-ref', pb).value, note: 'At check-out' })
            .then(function () { return api('deskCheckOut', Object.assign({ id: s.id, nights: nn }, billArgs())); })
            .then(function (res) { vibrate(); toast('Paid and checked out. Room ' + s.room + ' needs cleaning.'); after(3); if (res && res.bill) setTimeout(function () { openBill(res.bill, { emailed: res.emailed, auto: true }); }, 350); }, function (e) { busy(x, false); $('#perr', pb).textContent = errText(e); });
        };
      };
      $('#cgo', body).onclick = function () { doOut(this); };
    };
    void parentBody;
  }

  /* Fine for breaking the house rules (default ₹2,000): goes on the bill in red with the reason. */
  function openFine(s, parentBody) {
    var f = S.st.fine, body = openSheet('Fine · Room ' + s.room);
    body.innerHTML = '<div class="note bad"><b>' + esc(s.guest) + '</b>' + esc(f.text) + '. It shows in red on the bill and can be changed or removed later.</div>' +
      field('Amount (₹)', '<input class="input" id="f-amt" inputmode="numeric" value="' + f.amount + '">') +
      field('What happened', '<input class="input" id="f-why" maxlength="160" placeholder="e.g. Smoking in the room">', true) +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-danger big-cta" id="go" type="button">Add fine to the bill</button>';
    $('#go', body).onclick = function () {
      var amt = $('#f-amt', body).value.replace(/\D/g, ''), why = $('#f-why', body).value.trim();
      if (!why) { $('#err', body).textContent = 'Write what happened (it is printed on the bill).'; return; }
      submit(this, $('#err', body), 'deskFine', { id: s.id, amount: amt, reason: why }, function (r) { vibrate(); toast('Fine of ' + inr(amt) + ' added · Room ' + s.room); closeSheet(); drawStay(parentBody, r.stay); refresh(); });
    };
  }

  /* late check-out steps: 10 AM ₹500 · 11 AM ₹1,000 · 12 noon ₹1,500 · after 12 noon the full room price */
  /* owner, 8 Dec 2026: ₹500 till 10 AM · ₹1,000 till 11 AM · ₹1,500 till 12 noon · full day (room price) till 9 AM next day; the amount can always be typed in */
  function lateTiers(rate) { return (S.st.lateOut || []).map(function (x) { return { label: 'Till ' + x.label, note: 'Till ' + x.label, price: x.price }; }).concat(Number(rate) > 0 ? [{ label: 'Full day', note: 'Full day · till 9 AM next day · full room price', price: Number(rate), full: true }] : []); }
  function openEditCharge(c, s, parentBody) {
    var body = openSheet(c.item + ' · Room ' + s.room);
    var mat = c.item === 'Extra mattress' && (c.mats || s.status === 'In house');
    var tiers = c.item === 'Late checkout' && S.st.lateOut ? lateTiers(s.rate) : null;
    var ask = rcp() && !(c.deskEdit && s.status === 'In house'); // late check-out and fines: reception sets what was actually paid // the automatic late check-out line can be changed without approval
    body.innerHTML = '<p class="small">Added ' + esc(tShort(c.at)) + ' by ' + esc(c.by) + (c.note ? ' · ' + esc(c.note) : '') + '</p>' +
      (tiers ? '<div class="field"><span>Late check-out till</span><div class="seg" id="f-tier">' + tiers.map(function (x) {
        return '<button type="button" data-p="' + x.price + '" data-n="' + esc(x.note) + '" aria-pressed="' + (!c.free && Number(c.price) === x.price) + '">' + esc(x.label) + '<br>' + inr(x.price) + (x.full ? '<br><small>till 9 AM next day</small>' : '') + '</button>';
      }).join('') + '</div><span class="small">Or type any amount below. Use “Remove from bill” if the guest left on time.</span></div>' : '') +
      (mat ? '<div id="mat">' + matBox(s, c.mats ? c : { mats: c.qty, nights: 1, till: false }) + '</div>' : '<div class="field"><span>Quantity</span>' + stepper('f-q', c.qty, 1, 50) + '</div>') +
      field(mat ? 'Price for one mattress, one night (₹)' : 'Price each (₹)', '<input class="input" id="f-p" inputmode="numeric" value="' + (c.free ? 0 : c.price) + '">') +
      '<label class="toggle"><span>Free (no charge)</span><input type="checkbox" id="f-free"' + (c.free ? ' checked' : '') + '></label>' +
      (!c.free && s.paid > 0 ? '<div class="refund-box"><label class="toggle"><span>When removing, also give the guest money back</span><input type="checkbox" id="f-back"></label>' +
        '<div id="f-backf" hidden>' + field('Amount to give back (₹)', '<input class="input" id="f-bamt" inputmode="numeric" value="' + Math.min(c.total, s.paid) + '">') +
        '<div class="field"><span>Paid back by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + refField('f-bref') + '</div></div>' : '') +
      (ask ? approvalNote() + reasonField('f-why', 'e.g. Guest returned the mattress') : field('Reason (optional)', '<input class="input" id="f-why" maxlength="200">')) +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + (ask ? goLabel('Save') : 'Save') + '</button><button class="btn btn-danger" id="rm" type="button">' + (ask ? 'Request removal' : 'Remove from bill') + '</button>' +
      '';
    wireSteppers(body); wireSegs(body); if (mat) wireMat($('#mat', body), $('#f-p', body), $('#f-free', body));
    var tg = $('#f-tier', body);
    if (tg) tg.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', tg).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $('#f-p', body).value = b.dataset.p; $('#f-free', body).checked = false; $('#f-q', body).textContent = '1'; };
    var bk = $('#f-back', body); if (bk) bk.onchange = function () { $('#f-backf', body).hidden = !bk.checked; $('#rm', body).textContent = rcp() && (ask || bk.checked) ? 'Request removal' + (bk.checked ? ' + refund' : '') : 'Remove' + (bk.checked ? ' and refund' : ' from bill'); };
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskEditCharge', Object.assign({ id: c.id, price: $('#f-p', body).value.replace(/\D/g, '') || '0', free: $('#f-free', body).checked, reason: $('#f-why', body).value }, mat ? matVals($('#mat', body)) : { qty: Number($('#f-q', body).textContent) }),
        function (r) { toast('Saved'); closeSheet(); drawStay(parentBody, r.stay); });
    };
    $('#rm', body).onclick = function () {
      var b = this;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = ask || (rcp() && bk && bk.checked) ? 'Tap again to send' : 'Tap again to remove'; return; }
      var d = { id: c.id, remove: true, reason: $('#f-why', body).value };
      if (bk && bk.checked) { d.refundAmount = $('#f-bamt', body).value.replace(/\D/g, ''); d.method = segVal(body, 'method'); d.ref = $('#f-bref', body).value; }
      submit(b, $('#err', body), 'deskEditCharge', d, function (r) { toast('Removed'); closeSheet(); drawStay(parentBody, r.stay); });
    };
  }

  /* ---------- Add item ---------- */
  function openAdd(roomNo) { if (roomNo) S.addRoom = roomNo; go('add'); }
  function closeAllSheetsQuiet() { var n = sheets.length; if (n) { try { history.go(-n); } catch (e) {} } while (sheets.length) popSheet(); }

  function viewAdd(v) {
    var occ = S.st.rooms.filter(function (r) { return r.status === 'Occupied' && r.stay; });
    if (!occ.some(function (r) { return r.room === S.addRoom; })) S.addRoom = occ.length === 1 ? occ[0].room : null;
    var items = S.st.items.filter(function (i) { return i.sell; });
    var OTH = '@others', oth = items.filter(function (i) { return i.group === 'Others'; }); items = items.filter(function (i) { return i.group !== 'Others'; });
    if (!(S.addItem === OTH && oth.length) && !items.some(function (i) { return i.item === S.addItem; })) S.addItem = items.length ? items[0].item : null;
    v.innerHTML = '<div><p class="kicker">Goes on the room bill</p><h1 style="font-size:2rem">Add item</h1></div>' +
      (occ.length ? '<div class="field"><span class="label">1 · Room</span><div class="pick" id="rooms">' + occ.map(function (r) {
        return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (r.room === S.addRoom) + '">' + r.room + '<small>' + esc(r.stay.guest.split(' ')[0]) + '</small></button>';
      }).join('') + '</div></div>' : '<div class="empty">No guests are staying right now.</div>') +
      '<div class="field"><span class="label">2 · Item</span><div class="items" id="items">' + items.map(function (i) {
        var zero = i.charged != null ? !i.charged : !Number(i.price), sub = zero ? 'Not on the bill' : mgr() ? inr(i.price) : '';
        if (i.track) sub += (sub ? ' · ' : '') + i.stock + ' in stock';
        return '<button type="button" data-item="' + esc(i.item) + '" aria-pressed="' + (i.item === S.addItem) + '"><b>' + esc(i.item) + (zero ? freeTag() : '') + '</b><span>' + esc(sub || 'Tap to choose') + '</span></button>';
      }).join('') + (oth.length ? '<button type="button" data-item="' + OTH + '" aria-pressed="' + (S.addItem === OTH) + '"><b>Plates, glasses, spoons, forks' + freeTag() + '</b><span>Use and throw · choose several together</span></button>' : '') + '</div></div>' +
      '<p class="small add-lin">Pillows, bed cover, bed runner, towels, extra mattress set and other bedding are free and kept in stock: <button class="linkbtn" type="button" id="addLin">Bedding &amp; towels →</button></p>' +
      (owner() ? '<p class="small">Something missing? <button class="linkbtn" type="button" id="addNew">+ New item</button> · <button class="linkbtn" type="button" id="addEdit">Edit items and prices</button></p>' : '') +
      '<div class="field" id="many" hidden><span class="label">3 · How many of each</span><div class="oth-pick">' + oth.map(function (i, k) {
        return '<div><span><b>' + esc(i.item) + '</b><small class="small">' + i.stock + ' left</small></span>' + stepper('oq' + k, 0, 0, 50) + '</div>'; }).join('') + '</div></div>' +
      '<div class="field" id="one"><span class="label">3 · How many</span>' + stepper('q', 1, 1, 50) + '</div>' +
      '<div id="late"></div><div id="mat"></div>' +
      field('Price each (₹)', '<input class="input" id="price" inputmode="numeric">') +
      '<label class="toggle"><span>Free (no charge to guest)</span><input type="checkbox" id="free"></label>' +
      field('Note (optional)', '<input class="input" id="note" maxlength="120">') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button"' + (occ.length ? '' : ' disabled') + '>Add to room</button>';
    var OPEN = ['Extra mattress', 'Late checkout'];
    function canPrice() { return mgr() || OPEN.indexOf(S.addItem) >= 0; }
    function setPrice() {
      var p = $('#price', v), it = items.filter(function (i) { return i.item === S.addItem; })[0], lb = $('#late', v);
      var isO = S.addItem === OTH; $('#many', v).hidden = !isO; $('#one', v).hidden = isO; $('#free', v).closest('.toggle').hidden = isO;
      p.closest('.field').hidden = isO || !canPrice(); p.value = it ? it.price : '';
      var rm = occ.filter(function (r) { return r.room === S.addRoom; })[0], rate = rm && rm.stay ? rm.stay.rate : 0;
      var isM = S.addItem === 'Extra mattress' && !!(rm && rm.stay), mb = $('#mat', v); mb.innerHTML = '';
      p.closest('.field').firstElementChild.textContent = S.addItem === 'Extra mattress' ? 'Price for one mattress, one night (₹)' : 'Price each (₹)';
      if (S.addItem === 'Extra mattress') { $('#one', v).hidden = true; mb.innerHTML = isM ? matBox(rm.stay) : '<p class="small">Choose the room to set the nights.</p>'; if (isM) wireMat(mb, p, $('#free', v)); }
      if (S.addItem !== 'Late checkout') { lb.innerHTML = ''; return; }
      var t = lateTiers(rate);
      lb.innerHTML = '<div class="field"><span class="label">Late check-out till</span><div class="seg" id="tier">' + t.map(function (x, i) {
        return '<button type="button" data-p="' + x.price + '" data-n="' + esc(x.note) + '" aria-pressed="' + (i === 0) + '">' + esc(x.label) + '<br>' + inr(x.price) + (x.full ? '<br><small>till 9 AM next day</small>' : '') + '</button>';
      }).join('') + '</div><span class="small">' + (rate ? '' : 'Choose the room to see its full-day price. ') + 'You can change the amount below before adding.</span></div>';
      p.value = t[0].price;
      $('#tier', v).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('#tier button', v).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); p.value = b.dataset.p; };
    }
    wireSteppers(v); setPrice();
    var rr = $('#rooms', v);
    if (rr) rr.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; S.addRoom = Number(b.dataset.room); $$('button', rr).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); if (S.addItem === 'Late checkout' || S.addItem === 'Extra mattress') setPrice(); };
    $('#items', v).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; S.addItem = b.dataset.item; $$('#items button', v).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); setPrice(); };
    if ($('#addNew', v)) { $('#addNew', v).onclick = function () { editItem(null, ''); }; $('#addEdit', v).onclick = openPrices; }
    $('#addLin', v).onclick = function () { openExtra(S.addRoom || 0, function () { refresh(); }); };
    $('#go', v).onclick = function () {
      var err = $('#err', v);
      if (!S.addRoom) { err.textContent = 'Choose the room first.'; return; }
      if (S.addItem === OTH) {
        var many = {}; oth.forEach(function (i, k) { var n = Number($('#oq' + k, v).textContent); if (n > 0) many[i.item] = n; });
        if (!Object.keys(many).length) { err.textContent = 'Choose how many plates, glasses, spoons or forks.'; return; }
        submit(this, err, 'deskCharge', { room: S.addRoom, items: many, note: $('#note', v).value.trim() }, function (r) {
          vibrate(); toast(r.given.map(function (g) { return g.qty + ' × ' + g.item; }).join(', ') + ' → Room ' + r.room);
          oth.forEach(function (i, k) { $('#oq' + k, v).textContent = '0'; }); $('#note', v).value = ''; refresh();
        });
        return;
      }
      var it0 = items.filter(function (i) { return i.item === S.addItem; })[0];
      var tb = $('#tier button[aria-pressed="true"]', v), nt = $('#note', v).value.trim();
      var d = { room: S.addRoom, item: S.addItem, qty: Number($('#q', v).textContent), free: $('#free', v).checked || !!(it0 && (it0.charged != null ? !it0.charged : !Number(it0.price))), note: tb ? tb.dataset.n + (nt ? ' · ' + nt : '') : nt };
      if (canPrice()) d.price = $('#price', v).value.replace(/\D/g, '');
      if ($('#m-how', v)) Object.assign(d, matVals($('#mat', v)));
      submit(this, err, 'deskCharge', d, function (r) {
        vibrate();
        toast(itemQty(r.added) + ' → Room ' + r.added.room + (r.added.free ? ' (on the room, not on the bill)' : ''));
        $('#q', v).textContent = '1'; $('#free', v).checked = false; $('#note', v).value = '';
        refresh();
      });
    };
  }

  /* ---------- Stock ---------- */
  /* ---------- Linen & laundry ---------- */
  var LAU = { data: null, month: null, tab: '', cl: null, open: null };
  /* green only when every count is right, or a manager explained the difference (owner, 27 Dec 2026).
     amber = less, pink = extra received, red = extra given */
  var LSTAT = { 'Waiting for approval': 'lwait', 'At laundry': 'lout', 'Return to check': 'lwait', 'Part returned': 'lpart', 'Cancelled': 'canc' };
  function lLeft(x) { var d = x.diff || {}; return { less: lSum(d.less) + lSum(d.gless), more: lSum(d.more) + lSum(d.gmore) }; }
  function lCls(x) { var d = x.diff || {}; return x.status !== 'Returned' ? LSTAT[x.status] || 'lwait' : x.clear !== false ? 'lok' : lSum(d.gmore) ? 'lgave' : lSum(d.more) ? 'lover' : 'lwait'; }
  function lStat(x) { var n = x.cleared && x.cleared.log.length; return x.status !== 'Returned' ? x.status : x.clear === false ? 'Check the difference' : n ? 'All clear, explained' : 'All received'; }
  function lChip(cls, label, o) { return lSum(o) ? '<span class="lx ' + cls + '">' + label + ': ' + esc(lText(o)) + '</span>' : ''; }
  function lGap(a, b) { var o = {}; Object.keys(a || {}).forEach(function (k) { var d = Number(a[k] || 0) - Number((b || {})[k] || 0); if (d > 0) o[k] = d; }); return o; } // what a has more than b
  function lMarks(x) { // every count that does not match, on one list
    var open = x.returns.filter(function (r) { return !r.okAt; })[0], d = x.diff || {};
    var h = lChip('less', 'Not received yet', d.less) + lChip('more', 'Extra received', d.more) + lChip('less', 'Given less than listed', d.gless) + lChip('gave', 'Given extra', d.gmore) +
      (open ? lChip('less', 'Laundry did not bring', lGap(x.short, open.items)) + lChip('more', 'Laundry brought extra', lGap(open.items, x.short)) : '');
    return h ? '<span class="lxs">' + h + '</span>' : '';
  }
  function lText(n) { return Object.keys(n || {}).filter(function (k) { return n[k]; }).map(function (k) { return n[k] + ' × ' + k; }).join(', ') || 'nothing'; }
  function lSum(n) { return Object.keys(n || {}).reduce(function (a, k) { return a + Number(n[k] || 0); }, 0); }
  function lLaundryRole() { return S.me && S.me.role === 'Laundry'; }
  function loadLaundry() {
    return api('deskLaundry', { month: LAU.month || '' }).then(function (r) { LAU.data = r; LAU.month = r.month; if (S.tab === 'laundry') render(); }, function (e) { var v = $('#view'); if (v) v.innerHTML = '<div class="note"><b>Could not load</b>' + esc(errText(e)) + '</div>'; });
  }
  /* three folders: the house's own linen, guests' clothes, personal clothes (owner and managers only; the laundry sees them to do the work) */
  function lFolders() {
    var f = LAU.cl && LAU.cl.folders, n = function (k) { return f && f[k] ? f[k].list.filter(function (x) { return clothNeed(x) ; }).length : 0; };
    var L = [['linen', 'House linen', 'Bedding and towels'], ['guest', 'Guest laundry', 'Clothes of the guests']]; if (approver() || lLaundryRole()) L.push(['personal', 'Personal laundry', 'Owner and managers']);
    return '<div class="lfold" role="tablist">' + L.map(function (t) { return '<button type="button" role="tab" data-lf="' + t[0] + '" aria-selected="' + (LAU.tab === t[0]) + '">' + CLOTH_IC[t[0]] + '<span><b>' + t[1] + (n(t[0]) ? ' <em class="badge">' + n(t[0]) + '</em>' : '') + '</b><small>' + t[2] + '</small></span></button>'; }).join('') + '</div>';
  }
  function wireFolders(v) { $$('[data-lf]', v).forEach(function (b) { b.onclick = function () { LAU.tab = b.dataset.lf; render(); }; }); }
  var CLOTH_IC = { linen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.8"/></svg>',
    guest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8 3.5 3 6.5l1.8 4L7 9.6V20h10V9.6l2.2.9 1.8-4-5-3a4 4 0 0 1-8 0z"/></svg>',
    personal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7.5a2 2 0 1 1 1.8-2.9M12 7.5v1.6M12 9.1 3.5 15.5c-1 .8-.5 2.5.8 2.5h15.4c1.3 0 1.8-1.7.8-2.5z"/></svg>' };
  function loadClothes() { return api('deskClothes', { month: LAU.month || '' }).then(function (r) { LAU.cl = r; LAU.month = r.month; if (S.tab === 'laundry') render(); }, function (e) { toast(errText(e)); }); }
  /* what happens next with a list, and who does it */
  function clothAct(x) {
    var c = LAU.cl, f = c.folders[x.kind] || {}, lr = c.can.laundry;
    if (x.status === 'Waiting for approval') return ['take', lr ? 'I am taking these' : 'Laundry takes these'];
    if (x.status === 'Return to check') return f.check ? ['check', 'Count what came back'] : null;
    if (x.status === 'At laundry' || x.status === 'Part returned') return lr || f.check ? ['back', lr ? 'I brought these back' : 'They came back'] : null;
    if (x.clear === false) return c.can.explain ? ['explain', 'Explain'] : null;
    if (x.kind === 'guest' && c.can.bill && x.stay && !x.billed && !x.free) return ['bill', 'Add to the bill'];
    if (x.kind === 'guest' && !x.gotAt && !lr) return ['given', 'Given to the guest'];
    return null;
  }
  function clothNeed(x) { var a = clothAct(x), lr = LAU.cl.can.laundry; return !!a && (lr ? a[0] === 'take' || a[0] === 'back' : a[0] === 'check' || a[0] === 'explain' || (a[0] === 'given' && Date.now() - new Date(String(x.returns[x.returns.length - 1].at).replace(' ', 'T') + ':00+05:30') < 2592e5)); }
  function clothStat(x) { return { 'Waiting for approval': 'Ready to take', 'Return to check': 'Back, to count', 'Part returned': 'Some not back yet' }[x.status] || (x.status === 'Returned' ? (x.clear === false ? 'Check the difference' : x.gotAt ? 'Given to the guest' : x.kind === 'guest' ? 'Back, give to the guest' : 'All received') : x.status); }
  function clothWho(x) { return (x.room ? 'Room ' + x.room + (x.whose ? ' · ' : '') : '') + (x.whose || ''); }
  function clothDone(msg) { toast(msg); LAU.cl = null; LAU.data = null; closeAllSheetsQuiet(); if (S.tab === 'laundry') render(); refresh(); }
  function clothRun(x, a) { if (a === 'explain') openClothes(x); else if (a === 'bill') openClothBill(x); else if (a === 'given') api('deskClothGiven', { id: x.id }).then(function () { vibrate(); clothDone(x.tag + ': given to the guest'); }, function (e) { toast(errText(e)); }); else openClothCount(x, a); }
  function viewClothes(v) {
    var c = LAU.cl, k = LAU.tab, title = k === 'guest' ? 'Guest laundry' : 'Personal laundry';
    if (!c) { v.innerHTML = '<div class="hrow"><div><h1>Laundry</h1></div></div>' + lFolders() + '<div class="loading">Loading…</div>'; wireFolders(v); loadClothes(); return; }
    if (!c.folders[k]) { LAU.tab = 'linen'; return render(); }
    var f = c.folders[k], lr = c.can.laundry, todo = f.list.filter(clothNeed), rest = f.list.filter(function (x) { return todo.indexOf(x) < 0; }), out = rest.filter(function (x) { return x.clear === false; }), done = rest.filter(function (x) { return x.clear !== false; });
    function card(x) {
      var a = clothAct(x), n = lSum(x.items);
      return '<div class="clc c-' + lCls(x) + '"><button type="button" class="clc-m" data-cl="' + esc(x.id) + '"><span class="clc-t">' + esc(x.tag) + '</span><span class="t"><b>' + esc(clothWho(x) || title) + '</b><span class="st-pill s-' + lCls(x) + '">' + esc(clothStat(x)) + '</span>' +
        '<small>' + n + (n === 1 ? ' piece' : ' pieces') + (x.total ? ' · ' + (x.guest ? 'we pay ' : '') + inr(x.total) : '') + ' · ' + esc(tShort(x.outAt || x.at)) + (x.billed ? ' · guest pays ' + inr(x.billed.amount) : '') + (x.paid ? ' · paid' : '') + '</small><small class="clc-i">' + esc(lText(x.items)) + '</small>' + lMarks(x) + '</span></button>' +
        (a ? '<button type="button" class="btn ' + (clothNeed(x) ? 'btn-gold' : 'btn-line') + '" data-act="' + a[0] + '" data-id="' + esc(x.id) + '">' + a[1] + '</button>' : '') + '</div>';
    }
    function sec(t, L) { return L.length ? '<div class="sec-h"><h2>' + t + '</h2></div><div class="clcs">' + L.map(card).join('') + '</div>' : ''; }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">' + (k === 'guest' ? 'Clothes of the guests' : 'Owner and managers') + '</p><h1>Laundry</h1></div><div class="upd"><button class="refresh" type="button" id="rf">Refresh</button></div></div>' + lFolders() +
      (f['new'] ? '<button class="btn btn-gold big-cta" type="button" id="cl-new">+ New ' + title.toLowerCase() + '</button>' : '') +
      sec(lr ? 'To do now' : 'Needs you', todo) + sec(lr ? 'Waiting to be counted' : 'With the laundry', out) +
      '<div class="sec-h"><h2>Finished</h2><input class="input sm" type="month" id="lm" value="' + esc(c.month) + '" style="max-width:11rem"></div>' + (done.length ? '<div class="clcs">' + done.map(card).join('') + '</div>' : '<p class="small">Nothing finished this month yet.</p>') +
      (f.bill ? '<div class="kpis"><div class="kpi"><span>' + title + ' · ' + esc(monthName(c.month)) + '</span><b>' + inr(f.bill.total) + '</b><small>' + f.bill.lists + (f.bill.lists === 1 ? ' list' : ' lists') + '</small></div><div class="kpi cash"><span>Not paid to the laundry yet</span><b>' + inr(f.bill.unpaid) + '</b><small>' + (c.can.pay && f.bill.unpaid ? '<button class="linkbtn" type="button" id="cl-pay">Mark paid →</button>' : 'all lists so far') + '</small></div></div>' : '') +
      (c.can.rates || lr ? '<button class="btn btn-quiet" type="button" id="cl-rates">' + (c.can.rates ? 'Clothes and prices' : 'See the prices') + '</button>' : '');
    wireFolders(v);
    var by = function (i) { return f.list.filter(function (x) { return x.id === i; })[0]; };
    $('#rf', v).onclick = function () { var b = this; busy(b, true); loadClothes().then(function () { busy(b, false); }); };
    if ($('#cl-new', v)) $('#cl-new', v).onclick = function () { openClothNew(k); };
    if ($('#cl-pay', v)) $('#cl-pay', v).onclick = function () { openClothPay(k, f); };
    if ($('#cl-rates', v)) $('#cl-rates', v).onclick = openClothRates;
    $('#lm', v).onchange = function () { LAU.month = this.value; LAU.cl = null; LAU.data = null; render(); };
    $$('[data-cl]', v).forEach(function (b) { b.onclick = function () { openClothes(by(b.dataset.cl)); }; });
    $$('[data-act]', v).forEach(function (b) { b.onclick = function () { clothRun(by(b.dataset.id), b.dataset.act); }; });
    if (LAU.open) { var o = by(LAU.open); LAU.open = null; if (o) openClothes(o); }
  }
  /* one step counter */
  function clothQ(k, n) { return '<span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" type="number" inputmode="numeric" min="0" max="200" data-k="' + esc(k) + '" value="' + (n || '') + '" placeholder="0" aria-label="' + esc(k) + '"><button type="button" data-d="1" aria-label="More">+</button></span>'; }
  function clothWire(body, fn) {
    $$('.lc-q', body).forEach(function (w) { w.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var i = $('input', w); i.value = Math.max(0, Math.min(200, (Number(i.value) || 0) + Number(b.dataset.d))) || ''; fn(); }; });
    $$('input[data-k]', body).forEach(function (i) { i.addEventListener('input', fn); });
  }
  function clothVals(body) { var o = {}; $$('input[data-k]', body).forEach(function (i) { var n = Math.max(0, Math.round(Number(i.value) || 0)); if (n) o[i.dataset.k] = n; }); return o; }
  function clothCost(o, g) { var t = 0; (LAU.cl.rates || []).forEach(function (r) { t += (o[r.item] || 0) * ((g ? r.gwash : r.wash) || 0) + (o[r.item + LAU.cl.dry] || 0) * ((g ? r.gdry : r.dry) || 0); }); return t; }
  /* new list, or change one: whose clothes, then Wash and Dry wash side by side for every kind of clothing */
  function openClothNew(kind, x, room) {
    if (!LAU.cl) { api('deskClothes', { month: LAU.month || '' }).then(function (r) { LAU.cl = r; openClothNew(kind, x, room); }, function (e) { toast(errText(e)); }); return; }
    var c = LAU.cl, lr = c.can.laundry, f = c.folders[kind] || {}, body = openSheet(x ? 'Change ' + x.tag : kind === 'guest' ? 'Guest laundry' : 'Personal laundry'), pick = room || (x && x.room) || null, it = x ? x.items : {}, rates = c.rates.slice(), fixed = x && x.outAt;
    Object.keys(it).forEach(function (k) { var n = k.replace(c.dry, ''); if (!rates.some(function (r) { return r.item === n; })) rates.push({ item: n }); });
    var money = c.rates[0] && c.rates[0].wash != null;
    body.innerHTML = (fixed ? '<p class="small"><b>' + esc(clothWho(x)) + '</b></p>' : kind === 'guest' ?
        '<div class="field"><span>Which room <em>*</em></span><div class="pick" id="cl-room">' + c.rooms.map(function (r) { return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (Number(pick) === r.room) + '"><b>' + r.room + '</b><small>' + esc(String(r.guest || '').split(' ')[0]) + '</small></button>'; }).join('') + '<button type="button" data-room="" aria-pressed="' + !!(x && !x.room) + '"><b>?</b><small>Other</small></button></div></div><div id="cl-oth"' + (x && !x.room ? '' : ' hidden') + '>' + field('Guest name', '<input class="input" id="cl-who" maxlength="60" value="' + esc(x && !x.room ? x.whose : '') + '">', true) + '</div>' :
        field('Whose clothes', '<input class="input" id="cl-who" maxlength="60" autocomplete="off" value="' + esc(x ? x.whose : '') + '">', true) + (f.names && f.names.length ? '<div class="chips" id="cl-nm">' + f.names.map(function (n) { return '<button type="button" class="chip">' + esc(n) + '</button>'; }).join('') + '</div>' : '')) +
      '<div class="clg"><div class="clg-h"><span>Clothes</span><span>Wash</span><span>Dry wash</span></div>' + rates.map(function (r) {
        return '<div class="clg-r"><span class="clg-n">' + esc(r.item) + (money ? (function (w, d) { return w || d ? '<small>' + (w ? inr(w) : '–') + ' / dry ' + (d ? inr(d) : '–') + '</small>' : ''; })(kind === 'guest' && r.gwash != null ? r.gwash : r.wash, kind === 'guest' && r.gdry != null ? r.gdry : r.dry) : '') + '</span>' + clothQ(r.item, it[r.item]) + clothQ(r.item + c.dry, it[r.item + c.dry]) + '</div>'; }).join('') + '</div>' +
      (fixed ? '' : field('Note (optional)', '<input class="input" id="cl-note" maxlength="200" value="' + esc(x ? x.note : '') + '" placeholder="e.g. Stain on the collar, needed by tomorrow">')) +
      '<div class="clsum"><div class="calc" id="cl-sum"></div><p class="err" id="err" role="alert"></p>' + (x ? '<button class="btn btn-gold big-cta" type="button" id="go">Save the change</button>' : '<button class="btn btn-gold big-cta" type="button" id="go">' + (lr ? 'Save, I am taking them now' : 'Save: ready for the laundry') + '</button><button class="linkbtn" type="button" id="go2">' + (lr ? 'Save only, I take them later' : 'Laundry is here: taking them now') + '</button>') + '</div>';
    function sum() { var o = clothVals(body), n = lSum(o), gp = kind === 'guest' && c.gst != null, t = clothCost(o, gp); $('#cl-sum', body).innerHTML = '<b>' + n + (n === 1 ? ' piece' : ' pieces') + '</b>' + (money && t ? ' · ' + (gp ? 'guest pays ' + inr(t) + ' + GST ' + c.gst + '%' : inr(t)) : '') + (n ? '<br><small>' + esc(lText(o)) + '</small>' : ''); $$('.clg-r', body).forEach(function (r) { r.classList.toggle('on', $$('input', r).some(function (i) { return Number(i.value) > 0; })); }); }
    clothWire(body, sum); sum();
    if ($('#cl-room', body)) $('#cl-room', body).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', this).forEach(function (z) { z.setAttribute('aria-pressed', z === b); }); $('#cl-oth', body).hidden = !!b.dataset.room; };
    if ($('#cl-nm', body)) $('#cl-nm', body).onclick = function (e) { var b = e.target.closest('button'); if (b) $('#cl-who', body).value = b.textContent; };
    function send(btn, take) {
      var d = { id: x ? x.id : '', kind: kind, items: clothVals(body), take: take }, E = $('#err', body);
      if (!fixed) {
        d.note = $('#cl-note', body).value;
        if (kind === 'guest') { var b = $('#cl-room [aria-pressed="true"]', body); if (!b) { E.textContent = 'Tap the room.'; $('#cl-room', body).scrollIntoView({ block: 'center' }); return; } d.room = b.dataset.room; if (!d.room) d.whose = $('#cl-who', body).value; } else d.whose = $('#cl-who', body).value;
      }
      if (!lSum(d.items)) { E.textContent = 'Add at least one piece.'; return; }
      submit(btn, E, 'deskClothSave', d, function (r) { vibrate(); LAU.tab = S.tab === 'laundry' ? kind : LAU.tab; if (kind === 'guest' && !x && c.can.bill) { LAU.tab = 'guest'; LAU.open = r.item.id; if (S.tab !== 'laundry') { toast(r.item.tag + ' saved. Send the slip to the guest'); go('laundry'); refresh(); return; } } clothDone(x ? 'Changed' : r.item.tag + (take ? ' is with the laundry' : ' is ready for the laundry')); });
    }
    $('#go', body).onclick = function () { send(this, !x && lr); }; if ($('#go2', body)) $('#go2', body).onclick = function () { send(this, !lr); };
  }
  /* take · back · check: everything is filled in; if it is right, one tap */
  function openClothCount(x, mode) {
    var c = LAU.cl, lr = c.can.laundry, open = x.returns.filter(function (r) { return !r.okAt; })[0], ref = mode === 'take' ? x.items : mode === 'check' ? open.items : x.short, still = mode === 'take' ? x.items : x.short;
    var body = openSheet(x.tag + (clothWho(x) ? ' · ' + clothWho(x) : '')), n = lSum(ref), keys = Object.keys(x.items);
    Object.keys(ref).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); keys = keys.filter(function (k) { return ref[k] || still[k]; });
    body.innerHTML = '<p class="small">' + (mode === 'take' ? 'Count the clothes. If the numbers are right, tap the button.' : mode === 'back' ? 'What came back? Everything is filled in. Change a number only if something is missing or extra.' : 'Count what the laundry brought. If the numbers are right, tap the button.') + '</p>' +
      (x.note ? '<div class="note"><b>Note</b>' + esc(x.note) + '</div>' : '') +
      '<div class="lcount">' + keys.map(function (k) { return '<div class="lc-row" data-row="' + esc(k) + '"><span>' + esc(k) + '<em class="lx" hidden></em></span>' + clothQ(k, ref[k]) + '</div>'; }).join('') + '</div>' +
      '<div class="clsum"><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go"></button></div>';
    function sum() {
      var o = clothVals(body), t = lSum(o), off = false;
      $$('.lc-row', body).forEach(function (w) { var k = w.dataset.row, now = o[k] || 0, was = still[k] || 0, m = now - was, g = mode === 'take', em = $('em', w), mc = g ? 'gave' : 'more'; if (m) off = true;
        w.classList.toggle('lr-' + mc, m > 0); w.classList.toggle('lr-less', m < 0); em.hidden = !m; em.className = 'lx ' + (m > 0 ? mc : 'less'); em.textContent = m > 0 ? m + ' extra' : -m + (g ? ' less than listed' : ' not back'); });
      $('#go', body).textContent = off || !t ? (mode === 'take' ? 'Take ' : mode === 'back' && lr ? 'I brought back ' : 'Received ') + t + (t === 1 ? ' piece' : ' pieces') : 'All ' + t + ' correct';
    }
    clothWire(body, sum); sum();
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), { take: 'deskClothTake', back: 'deskClothBack', check: 'deskClothCheck' }[mode], { id: x.id, items: clothVals(body) }, function (r) { vibrate(); clothDone(mode === 'take' ? x.tag + ' is with the laundry' : r.item.status === 'Return to check' ? 'Sent to be counted' : r.item.clear ? x.tag + ': all received' : 'Saved. Something is different.'); });
    };
  }
  /* one list, with everything that can be done with it */
  function openClothes(x) {
    var c = LAU.cl, a = clothAct(x), boss = c.can.explain, left = lLeft(x), body = openSheet(x.tag + (clothWho(x) ? ' · ' + clothWho(x) : '')), D = x.diff || {}, C = x.cleared || {}, money = x.prices != null, G = x.guest || null, keys = {}, sent = x.sent || {};
    [x.items, x.back, D.gless].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { keys[k] = 1; }); });
    function t(o, cls, w) { return function (k) { var n = o && o[k]; return n ? '<span class="lx ' + cls + '">' + n + ' ' + w + '</span>' : ''; }; }
    var M = [t(D.less, 'less', 'not back yet'), t(D.more, 'more', 'extra received'), t(D.gless, 'less', 'less than listed'), t(D.gmore, 'gave', 'given extra')], last = x.returns[x.returns.length - 1], canChange = !x.paid && (boss || (!x.outAt && (x.by === S.me.name || c.can.bill)));
    var h = '<p class="kicker"><span class="st-pill s-' + lCls(x) + '">' + esc(clothStat(x)) + '</span></p>' +
      '<div class="tbl-wrap"><table class="tbl ltbl"><thead><tr><th>Clothes</th><th class="r">Given</th><th class="r">Back</th>' + (money ? '<th class="r">' + (G ? 'We pay' : '₹') + '</th>' : '') + (G ? '<th class="r">Guest</th>' : '') + '</tr></thead><tbody>' + Object.keys(keys).map(function (k) {
        var m = M.map(function (z) { return z(k); }).join(''), dn = ['less', 'more', 'gless', 'gmore'].reduce(function (s, z) { return s + Number((C[z] || {})[k] || 0); }, 0), pr = money ? Number(x.prices[k] || 0) : 0;
        return '<tr class="' + (D.gmore && D.gmore[k] ? 'lr-gave' : D.more && D.more[k] ? 'lr-more' : m ? 'lr-less' : '') + '"><td>' + esc(k) + (m || dn ? '<span class="lxs">' + m + (dn ? '<span class="lx ok">✓ ' + dn + ' explained</span>' : '') + '</span>' : '') + '</td><td class="r">' + (x.items[k] || 0) + '</td><td class="r">' + (x.back[k] || 0) + '</td>' + (money ? '<td class="r">' + (x.returns.length ? inr((x.back[k] || 0) * pr) : '–') + '</td>' : '') + (G ? '<td class="r">' + (G.prices[k] ? inr((x.clear ? Math.min(x.back[k] || 0, x.items[k] || 0) : x.items[k] || 0) * G.prices[k]) : '<span class="warn-t">no price</span>') + '</td>' : '') + '</tr>'; }).join('') +
        (money ? '<tr><td colspan="3"><b>' + (G ? 'Total' : 'Laundry charge') + '</b></td><td class="r"><b>' + (x.returns.length ? inr(x.total || 0) : '–') + '</b></td>' + (G ? '<td class="r"><b>' + inr(G.net) + '</b></td>' : '') + '</tr>' + (G && G.gst ? '<tr><td colspan="5" class="r small">Guest pays with GST ' + G.gst + '%: <b>' + inr(G.total) + '</b></td></tr>' : '') : '') + '</tbody></table></div>' +
      '<p class="small">Listed ' + esc(tShort(x.at)) + ' by ' + esc(x.by) + (x.outAt ? '<br>Taken ' + esc(tShort(x.outAt)) + ' · ' + esc(x.outBy) : '') + x.returns.map(function (r) { return '<br>Back ' + esc(tShort(r.at)) + ' · ' + esc(r.by) + ': ' + esc(lText(r.items)) + (r.okAt ? (r.exact ? '' : '<br>Counted by ' + esc(r.okBy) + ': ' + esc(lText(r.got))) : ' · not counted yet'); }).join('') + (x.gotAt ? '<br>Given to the guest ' + esc(tShort(x.gotAt)) + ' · ' + esc(x.gotBy) + (c.can.laundry ? '' : ' <button class="linkbtn" type="button" id="cl-gu">Undo</button>') : '') + '</p>' +
      (C.log && C.log.length ? '<div class="note ok"><b>Explained</b>' + C.log.map(function (l) { return (l.kind === 'less' ? 'Less' : 'Extra') + ' · “' + esc(l.note) + '” · ' + esc(l.by) + ', ' + esc(tShort(l.at)); }).join('<br>') + (boss ? '<br><button class="linkbtn" type="button" id="cl-un">Take back the last one</button>' : '') + '</div>' : '') +
      (!boss && !c.can.laundry && x.status === 'Returned' && x.clear === false ? '<div class="note gold"><b>Waiting for a manager</b>The list turns green when a manager explains the difference.</div>' : '') +
      (x.note ? '<div class="note"><b>Note</b>' + esc(x.note) + '</div>' : '') + (x.billed ? '<div class="note ok"><b>On the room bill: “Laundry · code ' + esc(x.tag) + '”</b>' + inr(x.billed.amount) + ' with GST · added by ' + esc(x.billed.by) + '</div>' : G && x.stay && !x.free && !G.ok ? '<div class="note gold"><b>Guest price missing</b>Set it in Clothes and prices; it then goes on the room bill by itself.</div>' : '') + (G ? '<div class="cpap"><b>Laundry slip</b><small>What we collected, no prices' + (sent.slip ? ' · sent ' + esc(tShort(sent.slip)) : '') + '</small><div class="btns"><button class="btn ' + (sent.slip ? 'btn-line' : 'btn-gold') + '" type="button" data-pa="slip">Send on WhatsApp</button><button class="btn btn-line" type="button" data-pp="slip">Send PDF</button></div>' + (x.billed ? '<b>Laundry bill</b><small>Guest prices and GST. Its link also goes with the main bill' + (sent.bill ? ' · sent ' + esc(tShort(sent.bill)) : '') + '</small><div class="btns"><button class="btn btn-line" type="button" data-pa="bill">Send on WhatsApp</button><button class="btn btn-line" type="button" data-pp="bill">Send PDF</button></div>' : '') + '<p class="small" id="cp-n" hidden></p></div>' : '') + (x.paid ? '<div class="note ok"><b>Paid to the laundry</b>' + esc(x.paid) + '</div>' : '') + (x.edited ? '<div class="note"><b>Changes</b>' + x.edited.split(' | ').map(esc).join('<br>') + '</div>' : '');
    var B = (a && a[0] !== 'explain' ? '<button class="btn btn-gold big-cta wide" type="button" id="cl-a">' + a[1] + '</button>' : '') +
      (boss && left.more ? '<button class="btn btn-line b-more" type="button" data-ex="more">Extra laundry is explained</button>' : '') + (boss && left.less ? '<button class="btn btn-line b-less" type="button" data-ex="less">Less laundry is explained</button>' : '') +
      (x.kind === 'guest' && x.status === 'Returned' && !x.gotAt && !c.can.laundry && !(a && a[0] === 'given') ? '<button class="btn ' + (a ? 'btn-line' : 'btn-gold big-cta wide') + '" type="button" id="cl-g">Given to the guest</button>' : '') +
      (canChange ? '<button class="btn btn-quiet" type="button" id="cl-e">Change the list</button>' : '') + (last && !x.paid && (boss || (!last.okAt && last.by === S.me.name)) ? '<button class="btn btn-quiet" type="button" id="cl-r">Undo the last return</button>' : '') + (canChange ? '<button class="btn btn-danger" type="button" id="cl-d">Delete</button>' : '');
    body.innerHTML = h + (B ? '<div class="btns">' + B + '</div>' : '') + '<p class="err" id="err" role="alert"></p>';
    function q(z) { return $(z, body); }
    function sure(sel, label, act, data, msg) { var b = q(sel); if (b) b.onclick = function () { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = label; return; } busy(b, true); api(act, data).then(function () { clothDone(msg); }, function (e) { busy(b, false); q('#err').textContent = errText(e); }); }; }
    if (q('#cl-a')) q('#cl-a').onclick = function () { clothRun(x, a[0]); };
    if (q('#cl-g')) q('#cl-g').onclick = function () { submit(this, $('#err', body), 'deskClothGiven', { id: x.id }, function () { vibrate(); clothDone(x.tag + ': given to the guest'); }); };
    if (q('#cl-gu')) q('#cl-gu').onclick = function () { submit(this, $('#err', body), 'deskClothGiven', { id: x.id, undo: true }, function () { clothDone('Undone'); }); };
    if (q('#cl-e')) q('#cl-e').onclick = function () { openClothNew(x.kind, x); };
    if (G) {
      var note = function (z) { var n = q('#cp-n'); if (n) { n.textContent = z || ''; n.hidden = !z; } }, made = {};
      $$('[data-pa]', body).forEach(function (b) { b.onclick = function () { // the message with the link, in the guest's own chat
        var w = b.dataset.pa, bill = w === 'bill', win = waWin(); busy(b, true);
        api('deskClothSend', { id: x.id, what: w, mark: true }).then(function (r) {
          busy(b, false); var n = r.doc.lines.reduce(function (a, l) { return a + l.qty; }, 0), L = r.doc.lines.map(function (l) { return '• ' + l.qty + ' × ' + l.item + (l.dry ? ' (dry wash)' : ''); }).join('\n');
          waChat(win, r.phone, 'Hare Krishna ' + r.first + '! 🙏\n\n' + (bill ? 'Here is your *laundry bill ' + x.tag + '*: ' + n + (n === 1 ? ' piece' : ' pieces') + ', ' + inr(r.doc.bill.total) + ' with GST. It is already part of your room bill, so there is nothing extra to pay.' : 'We have collected your laundry. Your laundry code is *' + x.tag + '*.\n\n' + L + '\nTotal: ' + n + (n === 1 ? ' piece' : ' pieces') + '\n\nPlease check the count. If anything is different, tell us today.\n\nSee where your clothes are, any time:') + '\n' + (bill ? '\n' : '') + (bill ? r.url : r.track) + (!bill && r.pass ? '\n\nOr open nikadiguesthouse.com/services.html with your code *' + x.tag.split('-')[0] + '* and passcode: the last 4 digits of your phone number.' : '') + '\n\nNikadi Guest House');
          note(r.phone ? 'WhatsApp opens on the guest’s chat: tap send.' : 'No phone number on this list: choose the chat in WhatsApp.'); LAU.cl = null;
        }, function (e) { if (win) win.close(); busy(b, false); note(errText(e)); });
      }; });
      $$('[data-pp]', body).forEach(function (b) { b.onclick = function () {
        var w = b.dataset.pp;
        pdfStep(b, function () { return made[w]; }, function () {
          return api('deskClothSend', { id: x.id, what: w }).then(function (r) { var d = r.doc; d.url = r.url;
            return NikadiBillPdf.make(d, { base: '', title: w === 'bill' ? 'Laundry bill' : 'Laundry slip', name: 'Nikadi-Laundry-' + w + '-' + x.tag + '.pdf', html: function (o) { return NikadiBill.laundryHTML(d, o); } }); }).then(function (p) { made[w] = p; });
        }, note, x.whose || 'the guest');
      }; });
    }
    sure('#cl-r', 'Tap again to undo it', 'deskClothCancel', { id: x.id, what: 'return' }, 'Return undone'); sure('#cl-d', 'Tap again to delete', 'deskClothCancel', { id: x.id }, x.tag + ' deleted'); sure('#cl-un', 'Tap again to take it back', 'deskClothExplain', { id: x.id, undo: true }, 'Explanation taken back');
    $$('[data-ex]', body).forEach(function (b) { b.onclick = function () {
      var less = b.dataset.ex === 'less', b2 = openSheet(less ? 'Less laundry: explain' : 'Extra laundry: explain');
      b2.innerHTML = '<div class="lxs">' + (less ? lChip('less', 'Not back', D.less) + lChip('less', 'Given less than listed', D.gless) : lChip('more', 'Extra received', D.more) + lChip('gave', 'Given extra', D.gmore)) + '</div>' + (less && lSum(D.less) ? '<p class="small">They are no longer waited for. If the laundry will still bring them, close this and wait.</p>' : '') +
        field('Explanation', '<input class="input" id="lwhy" maxlength="200">', true) + '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">' + (less ? 'Less' : 'Extra') + ' laundry is explained</button>';
      $('#go', b2).onclick = function () { submit(this, $('#err', b2), 'deskClothExplain', { id: x.id, kind: b.dataset.ex, note: $('#lwhy', b2).value }, function (r) { clothDone(r.item.clear ? 'All clear' : 'Explained'); }); };
    }; });
  }
  function openClothBill(x) {
    var body = openSheet(x.tag + ': add to the bill');
    body.innerHTML = '<p class="small"><b>' + esc(clothWho(x)) + '</b><br>' + esc(lText(x.items)) + '</p>' + field('What the guest pays, before GST (₹)', '<input class="input" id="cb-a" inputmode="numeric" value="' + (x.guest && x.guest.net || '') + '">', true) + '<p class="small">GST ' + (x.guest ? x.guest.gst : '') + '% is added on top.' + (x.total ? ' The laundry charges us ' + inr(x.total) + '.' : '') + '</p>' +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Add to the bill</button>';
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskClothBill', { id: x.id, amount: $('#cb-a', body).value }, function (r) { clothDone('Added to the bill of room ' + x.room); }); };
  }
  function openClothPay(kind, f) {
    var body = openSheet('Pay the laundry: ' + (kind === 'guest' ? 'guest laundry' : 'personal laundry'));
    body.innerHTML = '<div class="calc">Not paid yet: <b>' + inr(f.bill.unpaid) + '</b></div><p class="small">Finished lists are marked paid. ' + (kind === 'guest' ? 'The payment goes into Expenses as “Laundry service”.' : 'Personal laundry does not go into the guest house Expenses.') + '</p><div class="field"><span>Paid by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + potBox('method', '') + refField('lp-ref') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Mark paid</button>';
    wireSegs(body); wirePot(body);
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskClothPaid', { kind: kind, pot: segVal(body, 'pot'), method: segVal(body, 'method'), ref: $('#lp-ref', body).value }, function (r) { clothDone(inr(r.paid) + ' marked paid'); }); };
  }
  /* one price list for guest and personal laundry */
  function openClothRates() {
    var c = LAU.cl, ed = c.can.rates, g = c.gst != null, body = openSheet('Clothes and prices');
    function inp(f, v) { return '<input class="input' + (f.charAt(0) === 'g' ? ' gp' : '') + '" data-f="' + f + '" inputmode="numeric" value="' + (v || '') + '" placeholder="₹" aria-label="' + ({ wash: 'Laundry rate, wash', dry: 'Laundry rate, dry wash', gwash: 'Guest price, wash', gdry: 'Guest price, dry wash' })[f] + '"' + (ed ? '' : ' disabled') + '>'; }
    function row(r) {
      return '<div class="clr" data-r><div class="clr-n"><input class="input" data-f="item" maxlength="40" value="' + esc(r.item || '') + '" placeholder="Name"' + (ed ? '' : ' disabled') + '>' + (ed ? '<button type="button" class="own-x" aria-label="Remove">✕</button>' : '') + '</div>' +
        '<div class="clr-p' + (g ? '' : ' one') + '"><i>Wash</i>' + inp('wash', r.wash) + (g ? inp('gwash', r.gwash) : '') + '<i>Dry wash</i>' + inp('dry', r.dry) + (g ? inp('gdry', r.gdry) : '') + '</div></div>'; }
    body.innerHTML = '<p class="small">' + (g ? '<b>Laundry rate</b> is what we pay the laundry. <b>Guest price</b> is what the guest pays, before GST. The laundry never sees the guest price. Personal laundry uses only the laundry rate.' : 'What the laundry charges for one piece.') + '</p>' +
      (g ? field('GST on guest laundry (%), added after the guest price', '<input class="input" id="cr-gst" inputmode="decimal" value="' + esc(c.gst) + '"' + (ed ? '' : ' disabled') + '>') + '<p class="small">Ask your CA for the right rate. It counts from the next list.</p>' : '') +
      '<div class="clr-h' + (g ? '' : ' one') + '"><span></span><span>Laundry rate</span>' + (g ? '<span>Guest price</span>' : '') + '</div><div id="cr">' + c.rates.map(row).join('') + '</div>' +
      (ed ? '<button class="btn btn-quiet" type="button" id="cr-add">+ Add clothes</button><div class="clsum"><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button></div>' : '');
    if (!ed) return;
    $('#cr', body).onclick = function (e) { var b = e.target.closest('.own-x'); if (b) b.closest('[data-r]').remove(); };
    $('#cr-add', body).onclick = function () { $('#cr', body).insertAdjacentHTML('beforeend', row({})); var L = $$('[data-f=item]', body); L[L.length - 1].focus(); };
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskClothRates', { gst: $('#cr-gst', body) ? $('#cr-gst', body).value.trim() : '', list: $$('[data-r]', body).map(function (r) { var o = {}; $$('[data-f]', r).forEach(function (z) { o[z.dataset.f] = z.dataset.f === 'item' ? z.value.trim() : z.value || 0; }); return o; }) }, function () { clothDone('Saved'); });
    };
  }
  /* Today page, managers: laundry that is not finished. It can be minimised for the day; the next day it is open again. */
  function lauPanel() {
    var L = S.st.laundryOpen || []; if (!L.length || !approver()) return '';
    var min = ''; try { min = localStorage.getItem('nk-lau-min') || ''; } catch (e) {}
    var shut = min === S.st.today, need = L.filter(function (x) { return x.need; }).length, F = { linen: 'House linen', guest: 'Guest', personal: 'Personal' };
    return '<div class="panel attn lau-p" id="lau-p"><div class="sec-h"><h2>Laundry needs attention <em class="badge">' + L.length + '</em></h2><button class="linkbtn" type="button" id="lau-min">' + (shut ? 'Show' : 'Minimise for today') + '</button></div>' + (shut ? '' : '<p class="small">' + (need ? need + ' to act on now. ' : '') + 'They stay here until everything is received and clear.</p><div class="list">' + L.map(function (x) {
      var st = x.status === 'Returned' ? 'Check the difference' : x.kind !== 'linen' && x.status === 'Waiting for approval' ? 'Ready to take' : x.status, cls = x.status === 'Returned' ? (lSum(x.more) ? 'lover' : 'lwait') : LSTAT[x.status] || 'lwait';
      return '<button type="button" class="bl bl-btn lcard c-' + cls + '" data-lo="' + esc(x.kind) + '|' + esc(x.id) + '"><span class="t"><b>' + F[x.kind] + ' · ' + esc(x.tag) + (x.who ? ' · ' + esc(x.who) : '') + '</b><small>' + esc(tShort(x.at)) + ' · ' + x.pieces + (x.pieces === 1 ? ' piece' : ' pieces') + '</small><span class="st-pill s-' + cls + '">' + esc(st) + '</span>' +
        (lSum(x.less) || lSum(x.more) ? '<span class="lxs">' + lChip('less', 'Less', x.less) + lChip('more', 'Extra', x.more) + '</span>' : '') + '</span><span class="a">›</span></button>'; }).join('') + '</div>') + '</div>';
  }
  function wireLauPanel(v) {
    if ($('#lau-min', v)) $('#lau-min', v).onclick = function () { try { if (localStorage.getItem('nk-lau-min') === S.st.today) localStorage.removeItem('nk-lau-min'); else localStorage.setItem('nk-lau-min', S.st.today); } catch (e) {} var p = $('#lau-p', v); p.outerHTML = lauPanel(); wireLauPanel(v); };
    $$('[data-lo]', v).forEach(function (b) { b.onclick = function () { var z = b.dataset.lo.split('|'); LAU.tab = z[0]; LAU.open = z[1]; go('laundry'); }; });
  }
  function viewLaundry(v) {
    if (!LAU.tab) LAU.tab = mgr() || lLaundryRole() ? 'linen' : 'guest';
    if (LAU.tab !== 'linen') return viewClothes(v);
    if (!LAU.cl) { LAU.cl = null; api('deskClothes', { month: LAU.month || '' }).then(function (r) { LAU.cl = r; var F = $('.lfold', v); if (F && S.tab === 'laundry' && LAU.tab === 'linen') { F.outerHTML = lFolders(); wireFolders(v); } }, function () {}); }
    var d = LAU.data;
    var head = '<div class="hrow"><div><p class="kicker">Bedding and towels</p><h1>Laundry</h1></div><div class="upd"><button class="refresh" type="button" id="rf">Refresh</button>' +
      (d && d.can.list ? '<button class="refresh gold" type="button" id="nl">+ Laundry list</button>' : '') + '</div></div>' + lFolders();
    if (!d) { v.innerHTML = head + '<div class="loading">Loading…</div>'; $('#rf', v).onclick = function () { loadLaundry(); }; wireFolders(v); loadLaundry(); return; }
    var me = S.me.name, fd = d.can.approve, lr = lLaundryRole();
    var todo = d.list.filter(function (x) {
      if (fd) return x.status === 'Waiting for approval' || x.status === 'Return to check' || (d.can.edit && x.status === 'Returned' && x.clear === false);
      if (lr) return x.status === 'At laundry' || x.status === 'Part returned' || (x.by === me && x.status === 'Waiting for approval') || x.status === 'Return to check';
      return false;
    });
    function card(x) {
      var act = fd && x.status === 'Waiting for approval' ? 'Count and give' : fd && x.status === 'Return to check' ? 'Count and receive' : d.can.edit && x.status === 'Returned' && x.clear === false ? 'Explain' : lr && (x.status === 'At laundry' || x.status === 'Part returned') ? 'Bring back' : '';
      return '<button type="button" class="bl bl-btn lcard c-' + lCls(x) + '" data-l="' + esc(x.id) + '"><span class="t"><b><span class="st-pill s-' + lCls(x) + '">' + esc(lStat(x)) + '</span> ' + esc(x.id) + '</b>' +
        '<small>' + esc(tShort(x.outAt || x.at)) + ' · ' + esc(x.outBy ? 'given by ' + x.outBy : 'listed by ' + x.by) + ' · ' + lSum(x.items) + ' pieces' + (lSum(x.back) ? ' · ' + lSum(x.back) + ' back' : '') + '' + '</small>' +
        '<small>' + esc(lText(x.items)) + '</small>' + lMarks(x) + '</span><span class="a">' + (act ? '<span class="pill gold">' + act + '</span>' : x.total != null && lSum(x.back) ? inr(x.total) + (x.paid ? '<small>paid</small>' : '') : '') + '</span></button>';
    }
    var cols = lr ? [['laundry', 'With you now']] : [['store', 'Clean in store'], ['reuse', 'Kept for reuse'], ['rooms', 'In rooms'], ['dirty', 'Used, to wash'], ['laundry', 'At laundry']];
    var table = '<div class="tbl-wrap"><table class="tbl lin stack"><thead><tr><th>Item</th>' + cols.map(function (c) { return '<th class="r">' + c[1] + '</th>'; }).join('') + (lr ? '' : '<th class="r">Total</th>') + (d.linen[0] && d.linen[0].price != null ? '<th class="r">Laundry ₹ / piece</th>' : '') + '</tr></thead><tbody>' +
      d.linen.map(function (i, n) {
        var low = i.low && i.store < i.low, gh = n === 0 || d.linen[n - 1].group !== i.group ? '<tr class="grp"><td colspan="' + (cols.length + 3) + '">' + esc(i.group || 'Other') + '</td></tr>' : '';
        return gh + '<tr' + (d.can.setup || fd ? ' class="tap" data-li="' + esc(i.item) + '"' : '') + '><td><b>' + esc(i.item) + '</b>' + (low ? '<small class="warn-t">clean ones running low</small>' : '') + '</td>' +
          cols.map(function (c) { return '<td class="r">' + (i[c[0]] || '<span class="muted">0</span>') + '</td>'; }).join('') + (lr ? '' : '<td class="r"><b>' + i.total + '</b></td>') + (i.price != null ? '<td class="r">' + (i.price ? inr(i.price) : '<span class="muted">' + (lr ? '—' : 'set') + '</span>') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      (d.removed && d.removed.length ? '<p class="small">Removed items: ' + d.removed.map(function (i) { return '<button class="linkbtn" type="button" data-lr="' + esc(i.item) + '">' + esc(i.item) + '</button>'; }).join(' · ') + '</p>' : '');
    var bill = d.bill ? '<div class="kpis"><div class="kpi"><span>Laundry bill · ' + esc(monthName(d.month)) + '</span><b>' + inr(d.bill.total) + '</b><small>' + d.bill.lists + ' lists · ' + d.bill.pieces + ' pieces given</small></div>' +
      '<div class="kpi cash"><span>Not paid yet</span><b>' + inr(d.bill.unpaid) + '</b><small>' + (d.can.pay && d.bill.unpaid ? '<button class="linkbtn" type="button" id="lpay">Mark the laundry bill paid →</button>' : 'all lists so far') + '</small></div></div>' : '';
    v.innerHTML = head +
      (todo.length ? '<div class="panel attn"><div class="sec-h"><h2>' + (fd ? 'To check' : 'Your lists') + '</h2></div><div class="list">' + todo.map(card).join('') + '</div></div>' : '') +
      (lr ? '<p class="small">Make a list of what you take. Reception counts it and approves before you take it. When you bring things back, open the list and tap <b>Bring back</b>: reception counts again and approves.</p>' : '') +
      bill +
      '<div class="sec-h"><h2>' + (lr ? 'Items and price per piece' : 'Linen count') + '</h2>' + (d.can.setup ? '<button class="linkbtn" type="button" id="lnew">Edit the item list</button>' : '') + '</div>' + table +
      (lr ? '' : '<p class="small">Fresh linen goes from the store into a room when housekeeping ticks <b>Put fresh</b>; the used ones go to “Used, to wash”. They go to the laundry when a list is approved, and back to the store when the return is checked.' + (d.can.setup ? ' Tap an item to set its laundry price, add new ones bought, remove torn / lost ones, or correct a count.' : '') + '</p>') +
      '<div class="sec-h"><h2>Laundry lists</h2><input class="input sm" type="month" id="lm" value="' + esc(d.month) + '" style="max-width:11rem"></div>' +
      '<div class="list">' + (d.list.length ? d.list.map(card).join('') : '<div class="bl"><span class="d">No laundry lists this month yet.</span></div>') + '</div>' +
      (d.log.length ? '<div class="sec-h"><h2>Recent linen movements</h2></div><div class="list">' + d.log.map(function (l) {
        return '<div class="bl"><span class="t">' + l.qty + ' × ' + esc(l.item) + '</span><span class="d">' + esc(l.from) + ' → ' + esc(l.to) + ' · ' + esc(l.reason) + (l.room ? ' · Room ' + esc(l.room) : '') + ' · ' + esc(l.by) + ' · ' + esc(tShort(l.at)) + '</span></div>'; }).join('') + '</div>' : '');
    $('#rf', v).onclick = function () { var b = this; busy(b, true); loadLaundry().then(function () { busy(b, false); }); };
    wireFolders(v);
    if (LAU.open) { var lo = d.list.filter(function (y) { return y.id === LAU.open; })[0]; LAU.open = null; if (lo) setTimeout(function () { openLaundry(lo); }, 0); }
    if ($('#nl', v)) $('#nl', v).onclick = function () { openLaundryCount(null, 'list'); };
    if ($('#lnew', v)) $('#lnew', v).onclick = function () { openLinenList(); };
    if ($('#lpay', v)) $('#lpay', v).onclick = function () { openLaundryPay(); };
    $('#lm', v).onchange = function () { LAU.month = this.value; LAU.data = null; LAU.cl = null; render(); };
    $$('[data-l]', v).forEach(function (b) { b.onclick = function () { var x = d.list.filter(function (y) { return y.id === b.dataset.l; })[0]; if (x) openLaundry(x); }; });
    $$('[data-li]', v).forEach(function (b) { b.onclick = function () { openLinenItem(d.linen.filter(function (i) { return i.item === b.dataset.li; })[0]); }; });
    $$('[data-lr]', v).forEach(function (b) { b.onclick = function () { openLinenItem(d.removed.filter(function (i) { return i.item === b.dataset.lr; })[0]); }; });
  }
  /* the whole room-item list on one screen (Owner / Manager): rename, folder, laundry, price, remove, delete, add */
  function openLinenList() {
    var body = openSheet('Room item list');
    body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskLinenEditList', {}).then(function (r) {
      var groups = r.groups, rows = r.items.map(function (i) { return { original: i.item, item: i.item, group: i.group, wash: i.wash !== false, price: i.price || 0, low: i.low || 0, active: i.active !== false, total: i.total || 0, del: false }; });
      function sel(v) { return '<select class="input sm" data-f="group">' + groups.map(function (g) { return '<option' + (g === v ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>'; }
      function draw() {
        var vis = rows.filter(function (x) { return !x.del; });
        body.innerHTML = '<p class="small">Change any name, folder, laundry price or warning level. <b>Laundry</b> ticked = it shows in laundry lists. Untick <b>In use</b> to hide an item but keep its history; <b>Delete</b> is only for items with none in stock.</p>' +
          '<div class="tbl-wrap"><table class="tbl ledit"><thead><tr><th>Item</th><th>Folder</th><th>Laundry</th><th>₹ / piece</th><th>Warn below</th><th>In use</th><th></th></tr></thead><tbody>' +
          vis.map(function (x) { var i = rows.indexOf(x);
            return '<tr data-i="' + i + '"' + (x.active ? '' : ' class="off"') + '><td><input class="input sm" data-f="item" maxlength="40" value="' + esc(x.item) + '" placeholder="Item name"></td><td>' + sel(x.group) + '</td>' +
              '<td class="c"><input type="checkbox" data-f="wash"' + (x.wash ? ' checked' : '') + '></td><td><input class="input sm num" data-f="price" inputmode="numeric" value="' + (x.price || '') + '" placeholder="0"></td>' +
              '<td><input class="input sm num" data-f="low" inputmode="numeric" value="' + (x.low || '') + '" placeholder="0"></td><td class="c"><input type="checkbox" data-f="active"' + (x.active ? ' checked' : '') + '></td>' +
              '<td>' + (!x.total ? '<button class="linkbtn danger" type="button" data-del="' + i + '">Delete</button>' : '<small class="muted">' + x.total + ' pcs</small>') + '</td></tr>'; }).join('') +
          '</tbody></table></div><button class="btn btn-line" type="button" id="ladd">+ Add an item</button>' +
          '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save the list</button>';
        $$('tr[data-i]', body).forEach(function (tr) {
          var x = rows[Number(tr.dataset.i)];
          $$('[data-f]', tr).forEach(function (el) { el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', function () {
            var f = el.dataset.f; x[f] = el.type === 'checkbox' ? el.checked : f === 'price' || f === 'low' ? el.value.replace(/\D/g, '') : el.value;
            if (f === 'active') tr.classList.toggle('off', !el.checked);
          }); });
        });
        $$('[data-del]', body).forEach(function (b) { b.onclick = function () { var x = rows[Number(b.dataset.del)]; if (!x.original) rows.splice(rows.indexOf(x), 1); else x.del = true; draw(); }; });
        $('#ladd', body).onclick = function () { rows.push({ original: '', item: '', group: groups[groups.length - 1], wash: true, price: 0, low: 0, active: true, total: 0, del: false }); draw(); var ins = $$('input[data-f="item"]', body); ins[ins.length - 1].focus(); };
        $('#go', body).onclick = function () {
          var items = rows.map(function (x) { return x.del ? { original: x.original, active: 'Deleted' } : { original: x.original, item: String(x.item).trim(), group: x.group, wash: x.wash, price: x.price || 0, low: x.low || 0, active: x.active }; })
            .filter(function (x) { return x.original || x.item; });
          submit(this, $('#err', body), 'deskLinenEditList', { items: items }, function () { linenDone('Item list saved'); });
        };
      }
      draw();
    }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  /* WhatsApp consent (Meta's rules: we only start chats with guests who agreed) */
  function waConsentHtml(waOk, offers, withOffers) {
    return '<div class="field wa-consent"><span>WhatsApp messages from us (booking, updates, bill, review): <b>ask the guest</b> · on WhatsApp they reply YES</span>' + seg('waok', ['Guest agreed', 'No'], waOk === true ? 'Guest agreed' : waOk === false ? 'No' : '') + '</div>' +
      (withOffers ? '<div class="field"><span>Membership offers on WhatsApp</span>' + seg('waoff', ['Yes', 'No'], offers ? 'Yes' : 'No') + '</div>' : '');
  }
  function waConsentVal(body, phone) { var v = segVal(body, 'waok'); return !String(phone || '').replace(/\D/g, '') ? null : v === 'Guest agreed' ? true : v === 'No' ? false : undefined; }
  function linenDone(msg) { toast(msg); LAU.data = null; closeAllSheetsQuiet(); refresh(); if (S.tab === 'laundry') render(); }
  function laundryDone(msg) { toast(msg); LAU.data = null; LAU.tab = 'linen'; closeAllSheetsQuiet(); go('laundry'); refresh(); }
  /* one laundry list */
  function openLaundry(x) {
    var d = LAU.data, fd = d.can.approve, lr = lLaundryRole(), me = S.me.name, body = openSheet('Laundry ' + x.id);
    var keys = {}; [x.items, x.back, (x.diff || {}).gless].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { keys[k] = 1; }); });
    var left = lLeft(x), money = x.prices != null, open = x.returns.filter(function (r) { return !r.okAt; })[0];
    var h = '<p class="kicker"><span class="st-pill s-' + lCls(x) + '">' + esc(lStat(x)) + '</span></p>' +
      '<dl class="facts"><div><dt>Listed</dt><dd>' + esc(tShort(x.at)) + '<small> · ' + esc(x.by) + '</small></dd></div><div><dt>Given out (approved)</dt><dd>' + (x.outAt ? esc(tShort(x.outAt)) + '<small> · ' + esc(x.outBy) + '</small>' : 'Not yet') + '</dd></div></dl>' +
      '<div class="tbl-wrap"><table class="tbl stack ltbl"><thead><tr><th>Item</th><th class="r">Given</th><th class="r">Back</th><th class="r">Still out</th>' + (money ? '<th class="r">₹ / piece</th><th class="r">Amount</th>' : '') + '</tr></thead><tbody>' +
      Object.keys(keys).map(function (k) { var b = Number(x.back[k] || 0), D = x.diff || {}, giv = Number(x.items[k] || 0), pr = money ? Number(x.prices[k] != null ? x.prices[k] : 0) : 0, C = x.cleared || {};
        function t(o, cls, w) { var n = o && o[k]; return n ? '<span class="lx ' + cls + '">' + n + ' ' + w + '</span>' : ''; }
        var m = t(D.less, 'less', 'not received yet') + t(D.more, 'more', 'extra received') + t(D.gless, 'less', 'less than listed') + t(D.gmore, 'gave', 'given extra'), done = ['less', 'more', 'gless', 'gmore'].reduce(function (a, z) { return a + Number((C[z] || {})[k] || 0); }, 0);
        var cls = D.gmore && D.gmore[k] ? 'lr-gave' : D.more && D.more[k] ? 'lr-more' : m ? 'lr-less' : '';
        return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(k) + (m || done ? '<span class="lxs">' + m + (done ? '<span class="lx ok">✓ ' + done + ' explained</span>' : '') + '</span>' : '') + '</td><td class="r">' + giv + '</td><td class="r">' + b + '</td><td class="r">' + (x.short[k] && x.outAt ? '<b>' + x.short[k] + '</b>' : '') + '</td>' + (money ? '<td class="r">' + inr(pr) + '</td><td class="r">' + inr(b * pr) + '</td>' : '') + '</tr>'; }).join('') +
      (money ? '<tr><td colspan="5"><b>Bill</b> <small class="muted">pieces received back × price</small></td><td class="r"><b>' + inr(x.total) + '</b></td></tr>' : '') + '</tbody></table></div>' +
      x.returns.map(function (r, i) {
        return '<div class="note' + (r.okAt ? (r.exact ? ' ok' : ' gold') : '') + '"><b>Return ' + (i + 1) + (r.okAt ? (r.exact ? ' · checked, exact' : ' · checked, different from their list') : ' · waiting to be checked') + '</b>' +
          'Listed ' + esc(tShort(r.at)) + ' by ' + esc(r.by) + ': ' + esc(lText(r.items)) + (r.okAt ? '<br>Counted ' + esc(tShort(r.okAt)) + ' by ' + esc(r.okBy) + ': ' + esc(lText(r.got)) + (r.exact ? '' : '<br>' + lChip('less', 'Counted less than they listed', lGap(r.items, r.got)) + lChip('more', 'Counted more than they listed', lGap(r.got, r.items))) : '') +
          (r.okAt && fd ? '<br><button class="linkbtn" type="button" data-er="' + i + '">' + (rcp() ? 'Ask to change this count' : 'Change this count') + '</button>' : '') + '</div>';
      }).join('') +
      (x.cleared && x.cleared.log.length ? '<div class="note ok"><b>Explained</b>' + x.cleared.log.map(function (l) {
        return (l.kind === 'less' ? 'Less: ' : 'Extra: ') + esc([lSum(l.back) ? lText(l.back) + (l.kind === 'less' ? ' not received' + ({ gone: ' (lost or damaged)', store: ' (found, clean)', dirty: ' (found, to wash)' }[l.where] || '') : ' received') : '', lSum(l.given) ? lText(l.given) + (l.kind === 'less' ? ' less than listed' : ' given') : ''].filter(Boolean).join(', ')) + ' · “' + esc(l.note) + '” · ' + esc(l.by) + ', ' + esc(tShort(l.at));
      }).join('<br>') + (d.can.edit ? '<br><button class="linkbtn" type="button" id="lun">Take back the last one</button>' : '') + '</div>' : '') +
      (!d.can.edit && !lr && (left.less || left.more) && x.status === 'Returned' ? '<div class="note gold"><b>Waiting for a manager</b>The list turns green when a manager explains the difference.</div>' : '') +
      (x.note ? '<div class="note"><b>Note</b>' + esc(x.note) + '</div>' : '') +
      (x.edited ? '<div class="note"><b>Changes after approval</b>' + x.edited.split(' | ').map(esc).join('<br>') + '</div>' : '') +
      (x.paid ? '<div class="note ok"><b>Paid</b>' + esc(x.paid) + '</div>' : '') +
      (x.drive ? '<p class="small"><a href="' + esc(x.drive) + '" target="_blank" rel="noopener">Open the record in Google Drive (Laundry folder) ↗</a></p>' : x.outAt ? '<p class="small">Saved in Google Drive → Laundry within about 10 minutes.</p>' : '');
    var btns = [];
    if (x.status === 'Waiting for approval') {
      if (fd) btns.push('<button class="btn btn-gold big-cta" type="button" id="lg">Count and give to laundry</button>');
      if (fd || x.by === me) btns.push('<button class="btn btn-quiet" type="button" id="le">Change the list</button><button class="btn btn-danger" type="button" id="lc">Cancel this list</button>');
    }
    if ((x.status === 'At laundry' || x.status === 'Part returned') && (lr || fd)) btns.push('<button class="btn ' + (lr ? 'btn-gold big-cta' : 'btn-line') + '" type="button" id="lb">' + (lr ? 'Bring back: list what you brought' : 'Laundry brought things back') + '</button>');
    if (open && fd) btns.push('<button class="btn btn-gold big-cta" type="button" id="lr">Count and receive</button>');
    if (open && (fd || open.by === me)) btns.push('<button class="btn btn-danger" type="button" id="lw">' + (fd ? 'Turn down this return' : 'Take back this return') + '</button>');
    if (d.can.edit && x.outAt) { if (left.more) btns.push('<button class="btn btn-line b-more" type="button" id="lem">Extra laundry is explained</button>'); if (left.less) btns.push('<button class="btn btn-line b-less" type="button" id="lel">Less laundry is explained</button>'); }
    if (x.outAt && fd) btns.push('<button class="btn btn-quiet" type="button" id="lx">' + (rcp() ? 'Ask to change what was given' : 'Change what was given') + '</button>');
    if (x.outAt && fd && !x.paid) btns.push('<button class="btn btn-danger" type="button" id="ld">' + (rcp() ? 'Ask to delete this list' : 'Delete this list') + '</button>');
    body.innerHTML = h + (btns.length ? '<div class="btns">' + btns.join('') + '</div>' : '') + (x.outAt && rcp() ? '<p class="small">After approval only a manager can change a laundry list. Your change goes to them for approval.</p>' : '') + '<p class="err" id="err" role="alert"></p>';
    var q = function (s) { return $(s, body); };
    if (q('#lem')) q('#lem').onclick = function () { openLaundryExplain(x, 'more'); };
    if (q('#lel')) q('#lel').onclick = function () { openLaundryExplain(x, 'less'); };
    if (q('#lun')) q('#lun').onclick = function () { var b = this; yesAgain(b, 'Tap again to take it back', function () { api('deskLaundryUnexplain', { id: x.id }).then(function () { laundryDone('Explanation taken back'); }, function (e) { busy(b, false); q('#err').textContent = errText(e); }); }); };
    if (q('#lg')) q('#lg').onclick = function () { openLaundryCount(x, 'give'); };
    if (q('#le')) q('#le').onclick = function () { openLaundryCount(x, 'list'); };
    if (q('#lb')) q('#lb').onclick = function () { openLaundryCount(x, 'return'); };
    if (q('#lr')) q('#lr').onclick = function () { openLaundryCount(x, 'receive'); };
    if (q('#lx')) q('#lx').onclick = function () { openLaundryCount(x, 'edit', 'out'); };
    $$('[data-er]', body).forEach(function (b) { b.onclick = function () { openLaundryCount(x, 'edit', Number(b.dataset.er)); }; });
    function yesAgain(btn, label, fn) { if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = label; return; } busy(btn, true); fn(); }
    if (q('#ld')) q('#ld').onclick = function () {
      var b2 = openSheet('Delete laundry ' + x.id);
      b2.innerHTML = '<p class="small">The whole list is removed and the linen counts go back to how they were before it.' + (rcp() ? ' A manager approves it.' : '') + '</p>' + field('Why', '<input class="input" id="dwhy" maxlength="200">', true) +
        '<p class="err" id="err" role="alert"></p><button class="btn btn-danger big-cta" type="button" id="go">' + (rcp() ? 'Send for approval' : 'Delete the list') + '</button>';
      $('#go', b2).onclick = function () { submit(this, $('#err', b2), 'deskLaundryDelete', { id: x.id, reason: $('#dwhy', b2).value }, function (r) { laundryDone(r && r.requested ? 'Sent to the manager for approval' : 'List deleted'); }); };
    };
    if (q('#lc')) q('#lc').onclick = function () { var b = this; yesAgain(b, 'Tap again to cancel the list', function () { api('deskLaundryCancel', { id: x.id }).then(function () { laundryDone('List cancelled'); }, function (e) { busy(b, false); q('#err').textContent = errText(e); }); }); };
    if (q('#lw')) q('#lw').onclick = function () { var b = this; yesAgain(b, 'Tap again to remove this return', function () { api('deskLaundryCancel', { id: x.id }).then(function () { laundryDone('Return removed'); }, function (e) { busy(b, false); q('#err').textContent = errText(e); }); }); };
  }
  /* Manager / Owner: say why there is less or extra; the list turns green once every difference is explained */
  function openLaundryExplain(x, kind) {
    var D = x.diff, less = kind === 'less', body = openSheet(less ? 'Less laundry: explain' : 'Extra laundry: explain'), gone = less && lSum(D.less);
    var W = { 'Lost or damaged': 'gone', 'Found here, clean': 'store', 'Found here, to wash': 'dirty' };
    body.innerHTML = '<div class="lxs">' + (less ? lChip('less', 'Not received', D.less) + lChip('less', 'Given less than listed', D.gless) : lChip('more', 'Extra received', D.more) + lChip('gave', 'Given extra', D.gmore)) + '</div>' +
      (gone ? '<div class="field"><span>What happened to the missing pieces <em>*</em></span>' + seg('lwhere', Object.keys(W), '') + '</div><p class="small">They are no longer waited for. If the laundry will still bring them, close this and wait.</p>' : '') +
      field('Explanation', '<input class="input" id="lwhy" maxlength="200" placeholder="' + (less ? 'e.g. Laundry lost it and will pay' : 'e.g. Left over from the last list') + '">', true) +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">' + (less ? 'Less laundry is explained' : 'Extra laundry is explained') + '</button>';
    wireSegs(body);
    $('#go', body).onclick = function () {
      var w = gone ? W[segVal(body, 'lwhere')] : '';
      if (gone && !w) { $('#err', body).textContent = 'Choose what happened to the missing pieces.'; return; }
      if (!$('#lwhy', body).value.trim()) { $('#err', body).textContent = 'Write a short explanation.'; return; }
      submit(this, $('#err', body), 'deskLaundryExplain', { id: x.id, kind: kind, where: w, note: $('#lwhy', body).value }, function (r) { laundryDone(r.item.clear ? 'All clear' : 'Explained'); });
    };
  }
  /* counting screen: list · give (count and approve) · return (laundry lists what came back) · receive (count and approve) · edit (after approval) */
  function openLaundryCount(x, mode, part) {
    var d = LAU.data, open = x && x.returns.filter(function (r) { return !r.okAt; })[0];
    var title = { list: x ? 'Change laundry list' : 'New laundry list', give: 'Count and give to laundry', 'return': 'What came back', receive: 'Count what came back', edit: 'Change ' + (part === 'out' ? 'what was given' : 'return ' + (part + 1)) }[mode];
    var body = openSheet(title);
    var start = mode === 'list' ? (x ? x.items : {}) : mode === 'give' ? x.items : mode === 'return' ? x.short : mode === 'receive' ? open.items : part === 'out' ? x.items : x.returns[part].got;
    var ref = mode === 'give' ? x.items : mode === 'receive' ? open.items : mode === 'return' ? x.short : null, refName = mode === 'return' ? 'still out' : mode === 'edit' ? 'now' : 'on their list';
    var items = d.linen.map(function (i) { return i.item; }), grpOf = {};
    d.linen.forEach(function (i) { grpOf[i.item] = i.group || 'Other'; });
    Object.keys(start || {}).forEach(function (k) { if (items.indexOf(k) < 0) { items.push(k); grpOf[k] = 'Other'; } });
    var intro = { list: d.can.approve ? 'Count the used bedding and towels going to the laundry.' : 'Write how many of each you are taking. Reception counts and approves before you take them.',
      give: 'Count the pile in front of you. Change a number if it is different from the list, then approve: the laundry can take it.',
      'return': 'Write how many of each you brought back clean. Reception counts and approves.',
      receive: 'Count what came back. Change a number if it is different, then approve: it goes back to the clean store.',
      edit: rcp() ? 'Write the right numbers and why. A manager approves the change.' : 'Write the right numbers. The linen count and the bill are corrected, and the change is noted.' }[mode];
    body.innerHTML = '<p class="small">' + intro + '</p><div class="lcount">' + items.map(function (k, n) {
        var v = start && start[k] ? start[k] : '', r = ref && ref[k] ? ref[k] : 0, gh = n === 0 || grpOf[items[n - 1]] !== grpOf[k] ? '<p class="lc-grp">' + esc(grpOf[k]) + '</p>' : '';
        return gh + '<label class="lc-row" data-row="' + esc(k) + '"><span>' + esc(k) + (r ? '<small>' + r + ' ' + refName + '</small>' : '') + '<em class="lx" hidden></em></span><span class="lc-q"><button type="button" data-d="-1" aria-label="Less">−</button><input class="input" type="number" inputmode="numeric" min="0" max="500" data-k="' + esc(k) + '" value="' + v + '" placeholder="0"><button type="button" data-d="1" aria-label="More">+</button></span></label>';
      }).join('') + '</div>' +
      '<div class="calc" id="lsum"></div>' +
      (mode === 'list' || mode === 'return' ? field('Note', '<input class="input" id="lnote" maxlength="200" placeholder="Optional">') : '') +
      (mode === 'edit' && rcp() ? field('Why the change', '<input class="input" id="lwhy" maxlength="200">', true) : mode === 'edit' ? field('Why the change', '<input class="input" id="lwhy" maxlength="200" placeholder="Optional">') : '') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' +
      ({ list: d.can.approve && !x ? 'Approve: give to laundry now' : x ? 'Save the list' : 'Send the list to reception', give: 'Approve: laundry can take it', 'return': d.can.approve ? 'Approve: received back' : 'Send to reception to check', receive: 'Approve: received back', edit: rcp() ? 'Send the change for approval' : 'Save the change' }[mode]) + '</button>' +
      (mode === 'list' && d.can.approve && !x ? '<button class="btn btn-quiet" id="go2" type="button">Save only (approve later)</button>' : '');
    function vals() { var o = {}; $$('input[data-k]', body).forEach(function (i) { var n = Math.max(0, Math.round(Number(i.value) || 0)); if (n) o[i.dataset.k] = n; }); return o; }
    function sum() {
      var o = vals(), diff = ref ? Object.keys(Object.assign({}, ref, o)).filter(function (k) { return Number(o[k] || 0) !== Number(ref[k] || 0); }) : [];
      if (ref && mode !== 'edit') $$('.lc-row', body).forEach(function (w) { // a count that does not match lights up while counting
        var k = w.dataset.row, now = Number(o[k] || 0), was = Number(ref[k] || 0), over = mode === 'receive' ? Math.max(0, now - Number(x.short[k] || 0)) : Math.max(0, now - was), less = Math.max(0, was - now), more = Math.max(over, now - was), em = $('em', w);
        var mc = mode === 'give' ? 'gave' : 'more'; w.classList.toggle('lr-' + mc, more > 0); w.classList.toggle('lr-less', !more && less > 0);
        em.hidden = !(more || less); em.className = 'lx ' + (more ? mc : 'less'); em.textContent = more ? more + (mode === 'give' ? ' extra given' : over ? ' extra' : ' more than listed') : less + (mode === 'return' ? ' not brought' : ' less than listed');
      });
      $('#lsum', body).innerHTML = '<b>' + lSum(o) + ' pieces</b>' + (ref && (mode === 'give' || mode === 'receive') ? (diff.length ? ' · <span class="warn-t">different from their list: ' + esc(diff.map(function (k) { return k + ' ' + (ref[k] || 0) + ' → ' + (o[k] || 0); }).join(', ')) + '</span>' : ' · same as their list') : '');
    }
    $$('.lc-q', body).forEach(function (w) { w.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var i = $('input', w); i.value = Math.max(0, Math.min(500, (Number(i.value) || 0) + Number(b.dataset.d))) || ''; sum(); }; });
    $$('input[data-k]', body).forEach(function (i) { i.addEventListener('input', sum); });
    sum();
    function send(btn, give) {
      var o = vals(), note = $('#lnote', body) ? $('#lnote', body).value : '';
      if (!lSum(o)) { $('#err', body).textContent = 'Write how many of at least one item.'; return; }
      var act, data;
      if (mode === 'list') { act = 'deskLaundryList'; data = { id: x ? x.id : '', items: o, note: note, give: give }; }
      else if (mode === 'give') { act = 'deskLaundryGive'; data = { id: x.id, items: o }; }
      else if (mode === 'return') { act = 'deskLaundryReturn'; data = { id: x.id, items: o, note: note, receive: d.can.approve }; }
      else if (mode === 'receive') { act = 'deskLaundryReceive'; data = { id: x.id, items: o }; }
      else { act = 'deskLaundryEdit'; data = { id: x.id, part: part, items: o, reason: $('#lwhy', body).value }; }
      submit(btn, $('#err', body), act, data, function (r) {
        laundryDone(r && r.requested ? 'Sent to the manager for approval' : { list: give ? 'Approved: laundry can take it' : 'List saved', give: 'Approved: laundry can take it', 'return': d.can.approve ? 'Received back' : 'Sent to reception to check', receive: 'Received back into the store', edit: 'Changed' }[mode]);
      });
    }
    $('#go', body).onclick = function () { send(this, mode === 'list' && d.can.approve && !x); };
    if ($('#go2', body)) $('#go2', body).onclick = function () { send(this, false); };
  }
  /* linen item: price, warning level, bought / thrown away / counted */
  function openLinenItem(it) {
    var setup = S.me.role === 'Owner' || S.me.role === 'Manager' || S.me.role === 'Director', body = openSheet(it ? it.item : 'New room item'), groups = (S.st && S.st.linenGroups) || (LAU.data && LAU.data.groups) || ['Other'];
    var places = [['store', 'Clean in store'], ['reuse', 'Kept for reuse'], ['rooms', 'In rooms'], ['dirty', 'Used, to wash'], ['laundry', 'At laundry']];
    body.innerHTML = (it ? '<div class="calc">' + places.map(function (p) { return p[1] + ' <b>' + it[p[0]] + '</b>'; }).join(' · ') + ' · total <b>' + it.total + '</b></div>' : '') +
      (setup ? '<div class="panel"><div class="sec-h"><h2>Item</h2></div>' + field('Name (with the size, e.g. “Bedsheet (king size)”)', '<input class="input" id="li-n" maxlength="40" value="' + esc(it ? it.item : '') + '">', true) +
        '<label class="toggle"><span>Goes to the laundry <small class="small">(shown in laundry lists)</small></span><input type="checkbox" id="li-w"' + (!it || it.wash !== false ? ' checked' : '') + '></label>' +
        field('Folder', '<select class="input" id="li-g">' + groups.map(function (g) { return '<option' + (g === (it ? it.group || 'Other' : groups[0]) ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>') +
        '<div class="grid2">' + field('Laundry price per piece (₹)', '<input class="input" id="li-p" inputmode="numeric" value="' + (it ? it.price || 0 : '') + '">', true) + field('Warn when clean ones are below', '<input class="input" id="li-l" inputmode="numeric" value="' + (it ? it.low || '' : '') + '">') + '</div>' +
        '<p class="err" id="err1" role="alert"></p><div class="btns"><button class="btn btn-line" type="button" id="li-s">' + (it ? 'Save item' : 'Add item') + '</button>' +
        (it ? '<button class="btn ' + (it.active === false ? 'btn-gold' : 'btn-danger') + '" type="button" id="li-x">' + (it.active === false ? 'Put back in the list' : 'Remove from the list') + '</button>' : '') + '</div>' +
        (it && it.active !== false ? '<p class="small">Removing hides it everywhere (stock, laundry, counting). Its history stays, and you can put it back later.</p>' : '') + '</div>' : '') +
      (it ? '<div class="panel"><div class="sec-h"><h2>Count</h2></div><div class="field"><span>What</span>' + seg('lm', setup ? ['Bought new', 'Torn / lost', 'Correct a count'] : ['Bought new'], 'Bought new') + '</div>' +
        '<div class="field" id="li-pw" hidden><span>Where</span>' + seg('lp', places.map(function (p) { return p[1]; }), 'Clean in store') + '</div>' +
        field('How many', '<input class="input" id="li-q" inputmode="numeric">', true) + field('Note', '<input class="input" id="li-note" maxlength="100" placeholder="Optional">') +
        '<p class="err" id="err2" role="alert"></p><button class="btn btn-gold" type="button" id="li-m">Save count</button></div>' : '');
    wireSegs(body, function () { var m = segVal(body, 'lm'); if ($('#li-pw', body)) $('#li-pw', body).hidden = m === 'Bought new'; var lab = $('#li-q', body) && $('#li-q', body).closest('.field').querySelector('span'); if (lab) lab.textContent = m === 'Correct a count' ? 'Real number there now' : 'How many'; });
    if ($('#li-s', body)) $('#li-s', body).onclick = function () {
      submit(this, $('#err1', body), 'deskLinenSave', { original: it ? it.item : '', item: $('#li-n', body).value, price: $('#li-p', body).value.replace(/\D/g, '') || 0, low: $('#li-l', body).value.replace(/\D/g, ''), group: $('#li-g', body).value, wash: $('#li-w', body).checked, active: it ? it.active !== false : true },
        function () { linenDone(it ? 'Saved' : 'Added'); });
    };
    if ($('#li-x', body)) $('#li-x', body).onclick = function () {
      var b = this, on = it.active === false;
      if (!on && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to remove ' + it.item; return; }
      submit(b, $('#err1', body), 'deskLinenSave', { original: it.item, item: it.item, price: it.price || 0, low: it.low || 0, group: it.group, wash: it.wash !== false, active: on }, function () { linenDone(on ? it.item + ' is back in the list' : it.item + ' removed'); });
    };
    if ($('#li-m', body)) $('#li-m', body).onclick = function () {
      var m = segVal(body, 'lm'), pl = places.filter(function (p) { return p[1] === segVal(body, 'lp'); })[0];
      submit(this, $('#err2', body), 'deskLinenMove', { item: it.item, mode: m === 'Bought new' ? 'new' : m === 'Torn / lost' ? 'out' : 'count', place: pl ? pl[0] : 'store', qty: $('#li-q', body).value.replace(/\D/g, ''), note: $('#li-note', body).value },
        function () { linenDone('Count saved'); });
    };
  }
  function openLaundryPay() {
    var d = LAU.data, body = openSheet('Pay the laundry bill');
    var unpaid = d.list.filter(function (x) { return !x.paid && x.total > 0; });
    body.innerHTML = '<div class="calc">Not paid yet: <b>' + inr(d.bill.unpaid) + '</b></div><p class="small">Every list with a bill that is not paid yet is marked paid, and the payment goes into Expenses as “Laundry service”.' + (unpaid.length ? ' Lists: ' + esc(unpaid.map(function (x) { return x.id + ' ' + inr(x.total); }).join(', ')) : '') + '</p>' +
      '<div class="field"><span>Paid by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + potBox('method', '') + refField('lp-ref') + field('Note', '<input class="input" id="lp-n" maxlength="200" placeholder="Optional">') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Mark paid</button>';
    wireSegs(body); wirePot(body);
    $('#go', body).onclick = function () { submit(this, $('#err', body), 'deskLaundryPaid', { pot: segVal(body, 'pot'), method: segVal(body, 'method'), ref: $('#lp-ref', body).value, note: $('#lp-n', body).value }, function (r) { laundryDone(inr(r.paid) + ' marked paid'); }); };
  }

  var STK = { view: 'supplies' };
  /* Stock → "Room items" folder: mattresses, pillows, bedsheets, blankets, towels… by size, where each piece is now */
  function viewRoomItems(v) {
    var L = S.st.linen || [], setup = S.me.role === 'Owner' || S.me.role === 'Manager' || S.me.role === 'Director', groups = [];
    L.forEach(function (i) { if (groups.indexOf(i.group) < 0) groups.push(i.group); });
    var html = '<p class="small">Everything that belongs in the rooms, counted where it is now: clean in the store, kept for reuse (came back clean, not washed yet), in the rooms, used (waiting for the laundry) and at the laundry.' + (mgr() ? ' Tap an item to add new ones bought' + (setup ? ', remove torn / lost ones or correct a count' : '') + '.' : '') + '</p>' +
      groups.map(function (g) {
        var its = L.filter(function (i) { return i.group === g; }), tot = its.reduce(function (a, i) { return a + i.total; }, 0), clean = its.reduce(function (a, i) { return a + i.store; }, 0);
        return '<details class="panel folder" open><summary><span class="fold-ic" aria-hidden="true">' + ICON.stock + '</span><h2>' + esc(g) + '</h2><span class="small">' + tot + ' in all · ' + clean + ' clean in store</span></summary>' +
          '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Item</th><th class="r">Clean</th><th class="r">Reuse</th><th class="r">Rooms</th><th class="r">To wash</th><th class="r">Laundry</th><th class="r">Total</th></tr></thead><tbody>' +
          its.map(function (i) { var low = i.low && i.store < i.low;
            return '<tr' + (mgr() ? ' class="tap" data-ri="' + esc(i.item) + '"' : '') + '><td><b>' + esc(i.item) + '</b>' + (low ? '<small class="warn-t">clean ones running low (warn below ' + i.low + ')</small>' : '') + '</td><td class="r">' + i.store + '</td><td class="r">' + (i.reuse || 0) + '</td><td class="r">' + i.rooms + '</td><td class="r">' + i.dirty + '</td><td class="r">' + i.laundry + '</td><td class="r"><b>' + i.total + '</b></td></tr>'; }).join('') +
          '</tbody></table></div></details>';
      }).join('') + (setup ? '<button class="btn btn-line" type="button" id="ri-new">Edit the item list (add, rename, delete)</button>' : '');
    v.insertAdjacentHTML('beforeend', html);
    $$('[data-ri]', v).forEach(function (b) { b.onclick = function () { openLinenItem(L.filter(function (i) { return i.item === b.dataset.ri; })[0]); }; });
    if ($('#ri-new', v)) $('#ri-new', v).onclick = function () { openLinenList(); };
  }
  function viewStock(v) {
    var tracked = S.st.items.filter(function (i) { return i.track; }), oth = tracked.filter(function (i) { return i.group === 'Others'; }), O = S.st.others || { gone: {}, rooms: [], recent: [] };
    function card(i) {
      var low = i.low > 0 && i.stock < i.low, g = i.group === 'Others' && O.gone[i.item];
      return '<div class="sk' + (low ? ' low' : '') + '"><div><h3>' + esc(i.item) + '</h3><p class="small">' + (g ? '<b>' + g.today + '</b> gone today · <b>' + g.month + '</b> this month' : i.sell ? 'Sold to rooms' : 'Supply') + (i.low ? ' · warn below ' + i.low : '') + '</p></div>' +
        '<div class="num">' + i.stock + '<small>' + (g ? 'left' : 'in stock') + '</small></div>' + (low ? '<p class="warn">Running low. Order more.</p>' : '') +
        '<div class="sk-btns"><button class="btn btn-quiet" type="button" data-mode="take" data-item="' + esc(i.item) + '">Take out</button>' +
        (mgr() ? '<button class="btn ' + (low ? 'btn-gold' : 'btn-line') + '" type="button" data-mode="add" data-item="' + esc(i.item) + '">Add stock</button><button class="btn btn-quiet" type="button" data-mode="count" data-item="' + esc(i.item) + '">Set count</button>' : '') +
        (owner() ? '<button class="btn btn-quiet" type="button" data-edit="' + esc(i.item) + '">Edit</button>' : '') + '</div></div>';
    }
    function newBtn(g) { return owner() ? '<button class="btn btn-line" type="button" data-new="' + g + '">+ New item</button>' : ''; }
    function othersBox() {
      if (!oth.length) return '';
      return '<div class="sec-h" id="oth-h"><h2>Others</h2><span class="small">use and throw</span></div><div class="stock">' + oth.map(card).join('') + '</div>' + newBtn('Others') +
        '<div class="sec-h"><h2>In which room</h2><span class="small">guests staying now</span></div>' +
        (O.rooms.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Room</th>' + oth.map(function (i) { return '<th class="r">' + esc(i.item) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          O.rooms.map(function (r) { return '<tr><td><b>Room ' + r.room + '</b></td>' + oth.map(function (i) { return '<td class="r">' + (r.items[i.item] || '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'
          : '<div class="empty">No plates, glasses, spoons or forks given to the rooms staying now.</div>') +
        (O.recent.length ? '<details class="panel folder"><summary><h2>Last given</h2><span class="small">date, room and who gave it</span></summary><div class="list">' + O.recent.map(function (x) {
          return '<div class="bl"><span class="t">Room ' + esc(x.room) + ' · ' + esc(Object.keys(x.items).map(function (k) { return x.items[k] + ' × ' + k; }).join(', ')) + '</span><span class="d">' + esc(tShort(x.at)) + ' · ' + esc(x.by) + '</span></div>'; }).join('') + '</div></details>' : '') +
        '<button class="btn btn-gold" type="button" id="oth-give">Give to a room</button>';
    }
    var tabsH = '<div class="seg narrow" id="stv"><button type="button" data-v="supplies" aria-pressed="' + (STK.view === 'supplies') + '">Supplies</button><button type="button" data-v="room" aria-pressed="' + (STK.view === 'room') + '">Room items (bedding &amp; towels)</button></div>';
    if (STK.view === 'room') {
      v.innerHTML = '<div class="hrow"><div><p class="kicker">Storage</p><h1 style="font-size:2rem">Stock</h1></div><button class="refresh" id="rf" type="button">Refresh</button></div>' + tabsH;
      viewRoomItems(v);
      $('#rf', v).onclick = function () { refresh(this); };
      $('#stv', v).onclick = function (e) { var b = e.target.closest('button'); if (b) { STK.view = b.dataset.v; render(); } };
      return;
    }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Storage</p><h1 style="font-size:2rem">Stock</h1></div><button class="refresh" id="rf" type="button">Refresh</button></div>' + tabsH +
      (S.st.toBuy.length ? '<div class="buy"><div class="sec-h"><h2>To buy</h2><span class="small">' + S.st.toBuy.length + (S.st.toBuy.length > 1 ? ' items are' : ' item is') + ' running low</span></div>' +
        '<div class="list">' + S.st.toBuy.map(function (b) {
          return '<div class="bl"><span class="t">' + esc(b.item) + '</span><span class="d">' + b.stock + ' left · warn below ' + b.low + '</span><span class="a">Buy about ' + b.buy + '</span></div>';
        }).join('') + '</div>' + (mgr() ? '<p class="small">When it arrives, tap <b>Add stock</b> on the item below.</p>' : '<p class="small">Tell reception what needs buying.</p>') + '</div>'
        : '<div class="note ok"><b>Nothing to buy</b>Every counted item is above its warning level.</div>') +
      '<div class="sec-h"><h2>In storage</h2></div>' +
      '<div class="stock">' + (tracked.length ? tracked.filter(function (i) { return i.group !== 'Others'; }).map(card).join('') : '<div class="empty">No items are counted yet.</div>') + '</div>' + newBtn('') + '<div id="i-off"></div>' + othersBox() +
      '<div class="sec-h"><h2>Recent movements</h2></div><div class="list">' + (S.st.stocklog.length ? S.st.stocklog.map(function (l) {
        return '<div class="bl"><span class="t">' + esc(l.item) + ' <span class="' + (l.change > 0 ? 'chg-plus' : 'chg-minus') + '">' + (l.change > 0 ? '+' : '') + l.change + '</span></span>' +
          '<span class="d">' + esc(tShort(l.at)) + ' · ' + esc(l.by) + ' · ' + esc(l.reason) + (l.room ? ' · Room ' + esc(l.room) : '') + '</span><span class="a">' + l.left + ' left</span></div>';
      }).join('') : '<div class="bl"><span class="d">Nothing yet</span></div>') + '</div>' +
      '<p class="small">Items added to a room are taken from stock automatically.</p>';
    $('#rf', v).onclick = function () { refresh(this); };
    $('#stv', v).onclick = function (e) { var b = e.target.closest('button'); if (b) { STK.view = b.dataset.v; render(); } };
    $$('[data-edit]', v).forEach(function (b) { b.onclick = function () { editItem(S.st.items.filter(function (i) { return i.item === b.dataset.edit; })[0]); }; });
    $$('[data-new]', v).forEach(function (b) { b.onclick = function () { editItem(null, b.dataset.new); }; });
    hiddenItems($('#i-off', v));
    if ($('#oth-give', v)) $('#oth-give', v).onclick = function () { S.addItem = '@others'; openAdd(null); };
    $$('[data-mode]', v).forEach(function (b) { b.onclick = function () { openStock(b.dataset.item, b.dataset.mode); }; });
  }

  function openStock(itemName, mode) {
    var it = S.st.items.filter(function (i) { return i.item === itemName; })[0];
    var title = { take: 'Take out', add: 'Add stock', count: 'Set count' }[mode];
    var body = openSheet(title + ' · ' + itemName);
    var occ = S.st.rooms.filter(function (r) { return r.status !== 'Occupied'; });
    body.innerHTML = '<div class="calc">In stock now: <b>' + it.stock + '</b></div>' +
      (mode === 'count' ? field('Counted in storage', '<input class="input" id="f-q" inputmode="numeric" value="' + it.stock + '">', true)
        : field(mode === 'add' ? 'How many arrived' : 'How many', '<input class="input" id="f-q" inputmode="numeric" value="' + (mode === 'add' ? '' : 1) + '">', true)) +
      (mode === 'take' ? field('For', '<select class="input" id="f-room"><option value="">General use</option>' + occ.map(function (r) { return '<option value="' + r.room + '">Setting up room ' + r.room + '</option>'; }).join('') + '</select>') +
        '<p class="small">To give items to a guest, use Add item instead, so it goes on their bill.</p>' : '') +
      field('Note', '<input class="input" id="f-note" maxlength="80" placeholder="' + (mode === 'add' ? 'e.g. Delivery from supplier' : 'Optional') + '">') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save</button>';
    $('#go', body).onclick = function () {
      var rm = $('#f-room', body);
      submit(this, $('#err', body), 'deskStock', { item: itemName, mode: mode, qty: $('#f-q', body).value.replace(/\D/g, ''), note: $('#f-note', body).value || (rm && rm.value ? 'Room setup' : ''), room: rm ? rm.value : '' },
        function (r) { toast(itemName + ': ' + r.stock + ' in stock'); closeSheet(); });
    };
  }

  /* ---------- Today (owner + reception): the dashboard ---------- */
  /* Today: "At the guest house now" (owner, 9 Dec 2026) */
  var hereTimer = null;
  function loadHere() {
    var box = $('#hereBox'); if (!box) { clearInterval(hereTimer); hereTimer = null; return; }
    api('deskHere').then(function (r) {
      box = $('#hereBox'); if (!box) return; var p = r.people || [];
      box.className = 'holbox here-box';
      box.innerHTML = '<div class="here-h"><p class="kicker">At the guest house now</p><span class="small">' + (p.length ? p.length + (p.length === 1 ? ' person' : ' people') : 'No one') + ' · updated ' + esc(clockOf(r.at)) + '</span></div>' +
        '<div class="here-list"><div class="here-p here-reception"><i></i><span><b>Reception desk</b><br><span class="small">+91 75011 01137</span></span>' + callBtn('7501101137') + '</div></div>' +
        (p.length ? '<div class="here-list">' + p.map(function (x) {
          return '<div class="here-p"><i></i><span><b>' + esc(x.name) + '</b> <span class="small">· ' + esc(x.role) + '</span><br><span class="small">' + (x.how === 'wifi' ? 'Guest house Wi-Fi' : 'Within 50 m') + ' · since ' + esc(clockOf(x.since)) + '</span></span>' + callBtn(x.phone) + '</div>';
        }).join('') + '</div>' : r.last ? '<div class="here-list"><div class="here-p here-last"><i></i><span><span class="small">Last at the guest house (only you see this)</span><br><b>' + esc(r.last.name) + '</b> <span class="small">· ' + esc(r.last.role) + '</span><br><span class="small">' + (r.last.how === 'wifi' ? 'Guest house Wi-Fi' : 'Within 50 m') + ' · ' + esc(tShort(r.last.at)) + '</span></span>' + callBtn(r.last.phone) + '</div></div>' : '');
    }, function () {});
  }
  function clockOf(st) { var m = /(\d{2}):(\d{2})/.exec(String(st || '').slice(11)); if (!m) return ''; var h = +m[1]; return (h % 12 || 12) + ':' + m[2] + (h < 12 ? ' AM' : ' PM'); }
  function viewToday(v) {
    if (!mgr()) { S.tab = 'rooms'; return render(); }
    var st = S.st, sm = st.summary;
    var inHouse = st.rooms.filter(function (r) { return r.stay; });
    var leaving = inHouse.filter(function (r) { return r.stay.leavesToday; });
    var dirty = st.rooms.filter(function (r) { return r.status === 'Needs cleaning'; });
    function row(r) { return '<div class="bl tap" data-room="' + r.room + '"><span class="t">Room ' + r.room + ' · ' + esc(r.stay.guest) + '</span><span class="d">' + r.stay.guests + ' guests · ' + esc(dShort(r.stay.checkin)) + ' to ' + esc(dShort(r.stay.checkout)) + '</span><span class="a">' + (r.stay.balance > 0 ? inr(r.stay.balance) + ' due' : 'Paid') + '</span></div>'; }
    var shifting = inHouse.filter(function (r) { return r.stay.shift && r.stay.shift.on <= st.today; });
    var shiftP = shifting.length ? '<div class="panel attn"><div class="sec-h"><h2>Shifting rooms today</h2></div><div class="list">' + shifting.map(function (r) { return '<div class="bl tap" data-room="' + r.room + '"><span class="t">Room ' + r.room + ' → Room ' + r.stay.shift.room + ' · ' + esc(r.stay.guest) + '</span><span class="d">' + (r.stay.shift.on < st.today ? 'was due ' + esc(dShort(r.stay.shift.on)) : 'today') + '</span><span class="a"><span class="pill gold">Open</span></span></div>'; }).join('') + '</div></div>' : '';
    var arrivals = shiftP + '<div class="panel"><div class="sec-h"><h2>Arriving</h2><span class="small">confirmed bookings</span></div><div class="list">' + (st.arrivals.length ? st.arrivals.map(function (b) {
      return '<div class="bl tap" data-booking="' + esc(b.id) + '"><span class="t">' + esc(b.guest) + ' · Room ' + b.rooms.join(', ') + '</span><span class="d">' + (b.comp === HOLD ? '' : b.guests + ' guests · ') + (b.checkin < st.today ? 'was due ' + esc(dShort(b.checkin)) : 'today') + (b.comp === HOLD ? ' · on hold' : ' · advance ' + inr(b.advancePaid)) + '</span><span class="a"><span class="pill gold">' + (b.comp === HOLD ? 'Open' : 'Check in') + '</span></span></div>';
    }).join('') : '<div class="bl"><span class="d">No booked arrivals today</span></div>') + '</div></div>';
    var leavingP = '<div class="panel"><div class="sec-h"><h2>Leaving today</h2></div><div class="list">' + (leaving.length ? leaving.map(row).join('') : '<div class="bl"><span class="d">No one leaves today</span></div>') + '</div></div>';
    var stayingP = '<div class="panel"><div class="sec-h"><h2>Staying now</h2></div><div class="list">' + (inHouse.length ? inHouse.filter(function (r) { return !r.stay.leavesToday; }).map(row).join('') || '<div class="bl"><span class="d">Everyone staying leaves today</span></div>' : '<div class="bl"><span class="d">No guests</span></div>') + '</div></div>';
    var pendingP = '<div class="panel"><div class="sec-h"><h2>Waiting for payment</h2><button class="linkbtn" type="button" data-go="bookings">All bookings →</button></div>' +
      '<div class="list"><div class="bl tap" data-go="bookings"><span class="t">' + st.pending + ' pending ' + (st.pending === 1 ? 'booking' : 'bookings') + '</span><span class="d">Not on the calendar until the advance is received and confirmed</span><span class="a">' + (st.pending ? '<span class="pill">Review</span>' : '') + '</span></div></div></div>';
    var apprP = approver() && st.approvals ? '<div class="panel attn"><div class="sec-h"><h2>Needs your approval</h2><button class="linkbtn" type="button" data-go="approvals">Review →</button></div>' +
      '<div class="list"><div class="bl tap" data-go="approvals"><span class="t">' + st.approvals + ' request' + (st.approvals > 1 ? 's' : '') + ' from reception</span><span class="d">Refunds, removed items, rate changes, corrections</span><span class="a"><span class="pill gold">Review</span></span></div></div></div>' : '';
    var buyP = '<div class="panel"><div class="sec-h"><h2>To buy</h2><button class="linkbtn" type="button" data-go="stock">Stock →</button></div><div class="list">' + (st.toBuy.length ? st.toBuy.map(function (b) {
      return '<div class="bl"><span class="t">' + esc(b.item) + '</span><span class="d">' + b.stock + ' left</span><span class="a">Buy ~' + b.buy + '</span></div>'; }).join('') : '<div class="bl"><span class="d">Nothing running low</span></div>') + '</div></div>';
    var recentP = '<div class="panel"><div class="sec-h"><h2>Recent check-outs</h2></div><div class="list">' + (st.recent.length ? st.recent.slice(0, 8).map(function (s) {
        return '<div class="bl tap" data-stay="' + esc(s.id) + '"><span class="t">Room ' + s.room + ' · ' + esc(s.guest) + '</span><span class="d">' + esc(dShort(s.checkin)) + ' to ' + esc(dShort(s.checkout)) + ' · bill ' + inr(s.roomTotal + s.extras) + '</span><span class="a">' + (s.balance > 0 ? inr(s.balance) + ' due' : s.balance < 0 ? inr(-s.balance) + ' refund' : 'Settled') + '</span></div>';
      }).join('') : '<div class="bl"><span class="d">None yet</span></div>') + '</div></div>';
    v.innerHTML = '<div class="hrow"><div><p class="kicker">' + esc(dLong(st.today)) + '</p><h1>Today</h1></div><div class="upd"><button class="refresh" id="rf" type="button">Refresh</button>' +
      '<button class="refresh gold" id="nb" type="button">+ New booking</button></div></div>' +
      '<div id="hereBox"></div>' + couponPanel() + lauPanel() +
      holBox(hols(st.today), 'Today') + holBox(holsIn(addDays(st.today, 1), addDays(st.today, 15)).filter(function (x) { return x.d > st.today; }), 'Coming up in the next two weeks') +
      '<div class="kpis">' +
      '<div class="kpi c-occ"><span>Occupied</span><b>' + inHouse.length + '<small>/' + st.rooms.length + '</small></b><small>' + sm.guests + ' guests in house</small></div>' +
      '<div class="kpi c-arr"><span>Arriving</span><b>' + st.arrivals.length + '</b><small>booked arrivals</small></div>' +
      '<div class="kpi c-out"><span>Leaving</span><b>' + leaving.length + '</b><small>check-out by 9 AM</small></div>' +
      '<div class="kpi c-dirty"><span>To clean</span><b>' + dirty.length + '</b><small>' + (st.rooms.length - inHouse.length - dirty.length) + ' rooms ready</small></div>' +
      '<button type="button" class="kpi cash tap" id="k-in"><span>Collected today</span><b>' + inr(sm.collected) + '</b><small>' + st.methods.filter(function (m) { return sm.byMethod[m]; }).map(function (m) { return m + ' ' + inr(sm.byMethod[m]); }).join(' · ') + (sm.bought ? '<br>with ' + inr(sm.bought) + ' for guest purchases' : '') + '</small></button>' +
      '<button type="button" class="kpi cash tap" id="k-due"><span>Still due</span><b>' + inr(sm.outstanding) + '</b><small>from guests in house</small></button></div>' + cashStrip() + oweStrip() +
      '<div class="dash"><div class="dcol">' + arrivals + leavingP + stayingP + '</div><div class="dcol">' + apprP + pendingP + buyP + recentP + '</div></div>' +
      '<p class="small">Every entry is saved in the Google Sheet with the name of the person who made it.</p>';
    $('#rf', v).onclick = function () { refresh(this); };
    $('#nb', v).onclick = function () { openBookingForm(null); };
    $('#k-in', v).onclick = function () { openCollected(); }; $('#k-due', v).onclick = openDues;
    wireLauPanel(v); wireCouponPanel(v); $$('[data-owe]', v).forEach(function (b) { b.onclick = openOwes; });
    if ($('#hereBox', v)) { loadHere(); if (!hereTimer) hereTimer = setInterval(loadHere, 60000); }
    $$('[data-room]', v).forEach(function (b) { b.onclick = function () { openRoom(Number(b.dataset.room)); }; });
    $$('[data-booking]', v).forEach(function (b) { b.onclick = function () { openBooking(b.dataset.booking); }; });
    $$('[data-go]', v).forEach(function (b) { b.onclick = function () { go(b.dataset.go); }; });
    $$('[data-stay]', v).forEach(function (b) { b.onclick = function () { var body = openSheet('Past stay'); body.innerHTML = '<div class="loading">Loading…</div>'; loadStay(body, b.dataset.stay); }; });
  }

  /* ---------- Settings (owner) ---------- */
  function viewSettings(v) {
    if (!owner()) { S.tab = 'rooms'; return render(); }
    v.innerHTML = '<div><p class="kicker">Owner only</p><h1>Settings</h1></div>' +
      '<div class="btns"><button class="btn btn-line" type="button" id="team">Team & PINs</button><button class="btn btn-line" type="button" id="prices">Items & prices</button><button class="btn btn-line" type="button" id="wa">WhatsApp</button><button class="btn btn-line" type="button" id="perm">Who can see what</button></div>' +
      '<div class="panel" id="gstp"><div class="sec-h"><h2>GST lookup</h2></div><p class="small">Write a guest\'s GST number and the company name and address come by themselves. It needs a free key from gstinapi.in.</p><div id="gst-st" class="calc">Checking…</div>' +
      field('Key from gstinapi.in', '<input class="input" id="gst-k" type="password" autocomplete="off" placeholder="Paste the key here">') + '<p class="err" id="gst-e" role="alert"></p><button class="btn btn-line" type="button" id="gst-s">Save the key</button></div>' +
      '<div class="panel"><div class="sec-h"><h2>Edit the lists</h2></div><p class="small">Change these yourself. It is saved on the server at once and everyone\'s app shows it.</p><div class="list">' +
      '<div class="bl tap" id="l-items"><span class="t">Items, prices and stock folders</span><span class="d">Water, kits, plates, spoons… what can be added to a room</span></div>' +
      Object.keys(LISTS).map(function (k) { return '<div class="bl tap" data-list="' + k + '"><span class="t">' + esc(LISTS[k][0]) + '</span><span class="d">' + esc(LISTS[k][1]) + '</span></div>'; }).join('') +
      '<div class="bl tap" id="l-linen"><span class="t">Bedding, towels and mattresses</span><span class="d">Add, rename or delete room items</span></div></div></div>' +
      '<div class="panel"><div class="sec-h"><h2>Cancellation policy</h2></div><div class="note">' + esc(S.st.policy.text) + '</div>' +
      '<p class="small">This text appears on the website booking form, in the house rules, in the WhatsApp confirmation and on every booking in this app.</p></div>' +
      '<div class="panel"><div class="sec-h"><h2>WhatsApp from the system</h2></div><div id="wauto" class="calc">Checking…</div>' +
      '<div class="btns"><button class="btn btn-line" type="button" id="wbot-t">…</button><button class="btn btn-line" type="button" id="wauto-t">…</button></div>' +
      '<p class="small"><b>Assistant replies</b>: answers guests who write to us first (menu, rooms, prices, booking). Always allowed by WhatsApp. It does not repeat its menu within 30 minutes and goes quiet for 6 hours when reception replies from the phone.<br>' +
      '<b>Messages we start</b> (welcome, membership invite, booking confirmation, bill): only to guests who agreed at check-in or booking, never after STOP, at most 40 a day and 2 per guest a day. When both are off, nothing at all is sent by the system; guests\' messages are still saved under WhatsApp.</p></div>';
    function waDraw(r) {
      $('#wauto', v).innerHTML = 'Assistant replies: <b>' + (r.bot ? 'On' : 'Off') + '</b> · Messages we start: <b>' + (r.on ? 'On' : 'Paused') + '</b>' + (r.on ? ' (' + r.sentToday + ' of ' + r.dayMax + ' sent today)' : '') + (r.waiting ? ' · ' + r.waiting + ' waiting' : '');
      var a = $('#wbot-t', v), b = $('#wauto-t', v);
      a.textContent = r.bot ? 'Turn assistant off' : 'Turn assistant on'; a.dataset.on = r.bot ? '1' : '';
      b.textContent = r.on ? 'Pause messages we start' : 'Start sending welcome / booking / bill'; b.dataset.on = r.on ? '1' : '';
    }
    function gstDraw(g) { $('#gst-st', v).innerHTML = g.hasKey ? '<b>On.</b>' + (g.left !== '' ? ' ' + esc(g.left) + ' lookups left.' : ' Try it with a GST number in any stay.') : '<b>Off.</b> The name and address are written by hand.'; }
    api('deskGstKey').then(gstDraw, function () { $('#gst-st', v).textContent = 'Could not check.'; });
    $('#gst-s', v).onclick = function () { var k = $('#gst-k', v); if (!k.value.trim()) { $('#gst-e', v).textContent = 'Paste the key first.'; return; } submit(this, $('#gst-e', v), 'deskGstKey', { gstApiKey: k.value.trim() }, function (g) { k.value = ''; gstDraw(g); toast('GST lookup is on'); }); };
    api('deskWaAuto', {}).then(waDraw, function () { $('#wauto', v).textContent = 'Could not check.'; });
    $('#wbot-t', v).onclick = function () { var b = this; busy(b, true); api('deskWaAuto', { bot: !b.dataset.on }).then(function (r) { busy(b, false); waDraw(r); toast(r.bot ? 'Assistant on' : 'Assistant off'); }, function (e) { busy(b, false); toast(errText(e)); }); };
    $('#wauto-t', v).onclick = function () { var b = this, on = !b.dataset.on; if (on && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Only after Meta approved the new templates. Tap again'; return; } busy(b, true); api('deskWaAuto', { on: on }).then(function (r) { busy(b, false); delete b.dataset.sure; waDraw(r); toast(r.on ? 'Messages we start: on' : 'Messages we start: paused'); }, function (e) { busy(b, false); toast(errText(e)); }); };
    $('#team', v).onclick = openTeam; $('#prices', v).onclick = openPrices; $('#l-items', v).onclick = openPrices; $('#l-linen', v).onclick = function () { openLinenList(); }; wireLists(v); $('#wa', v).onclick = openWhatsApp; $('#perm', v).onclick = openPerms;
  }
  /* Owner: connect the guest house WhatsApp number (Meta WhatsApp Cloud API) for automatic messages. */
  function openWhatsApp() {
    var body = openSheet('WhatsApp');
    var KIND = { welcome: 'Welcome at check-in', membership: 'Membership invite (first stay)', booking: 'Booking confirmed', bill: 'Bill PDF' };
    function draw(w, msg) {
      body.innerHTML = '<div class="bstat k-' + (w.connected ? 'ok' : 'warn') + '">' + ICON.bills + '<span>' + (w.connected ? '<b>Connected.</b> Automatic WhatsApp messages are on (phone number ID ' + esc(w.phoneId) + ').' : '<b>Not connected yet.</b> Nothing is sent on WhatsApp automatically until this is set up.') + '</span></div>' +
        (msg ? '<p class="ok-note">' + esc(msg) + '</p>' : '') +
        '<div class="panel"><div class="sec-h"><h2>What is sent automatically</h2></div><ul class="plain">' +
        '<li><b>Welcome</b> right after check-in: room, dates, how to find reception.</li>' +
        '<li><b>Membership invite</b> a few minutes later, only on a guest\'s first stay (and if not a member yet): all levels and benefits + join link.</li>' +
        '<li><b>Booking confirmed</b> when reception confirms a booking with the advance.</li>' +
        '<li><b>Bill PDF</b> 12 hours after check-out, together with the email.</li></ul>' +
        '<p class="small">Each uses a message template approved by Meta: ' + esc(Object.keys(w.templates).filter(function (k) { return k !== 'lang'; }).map(function (k) { return w.templates[k]; }).join(', ')) + ' (language: English).</p></div>' +
        '<div class="panel"><div class="sec-h"><h2>Connection</h2></div>' +
        field('Phone number ID (from Meta → WhatsApp → API setup)', '<input class="input" id="w-id" inputmode="numeric" value="' + esc(w.phoneId || '') + '">') +
        field('Permanent access token' + (w.hasToken ? ' (saved; leave empty to keep it)' : ''), '<input class="input" id="w-tok" type="password" autocomplete="off" placeholder="' + (w.hasToken ? '••••••••••••' : 'Paste the token here') + '">') +
        '<p class="err" id="w-err" role="alert"></p><div class="btn-row"><button class="btn btn-gold" type="button" id="w-save">Save connection</button>' + (w.phoneId || w.hasToken ? '<button class="btn btn-quiet sm danger" type="button" id="w-clear">Disconnect</button>' : '') + '</div>' +
        '<p class="small">The token is stored privately in Google, not in the sheet, and is never shown again.</p></div>' +
        (w.connected ? '<div class="panel"><div class="sec-h"><h2>Test</h2></div>' + field('Send Meta\'s “hello world” test to', nkPhoneHtml('w-to', '')) +
          '<p class="err" id="t-err" role="alert"></p><button class="btn btn-line" type="button" id="w-test">Send test message</button></div>' : '') +
        '<div class="panel"><div class="sec-h"><h2>Recent messages</h2></div>' + (w.recent.length ? '<div class="list">' + w.recent.map(function (m) {
          return '<div class="bl"><span class="t"><b>' + esc(KIND[m.kind] || m.kind) + ' · ' + esc(m.name || '') + '</b><small>' + esc(tShort(m.at)) + ' · ' + esc(m.to) + (m.info ? ' · ' + esc(m.info) : '') + '</small></span><span class="a"><span class="ptag k-' + (m.status === 'Sent' ? 'ok' : m.status === 'Waiting' ? 'wait' : 'bad') + '">' + esc(m.status) + '</span></span></div>';
        }).join('') + '</div>' : '<p class="small">None yet.</p>') +
        (w.bills.length ? '<div class="sec-h"><h3>Bills on WhatsApp</h3></div><div class="list">' + w.bills.map(function (b) { return '<div class="bl"><span class="t"><b>' + esc(b.no) + ' · ' + esc(b.guest) + '</b><small>' + esc(b.wa || '—') + '</small></span></div>'; }).join('') + '</div>' : '') + '</div>';
      $('#w-save', body).onclick = function () {
        var x = this; busy(x, true); $('#w-err', body).textContent = '';
        api('deskWaSave', { phoneId: $('#w-id', body).value.trim(), waToken: $('#w-tok', body).value.trim() || null })
          .then(function (r) { draw(r, r.connected ? 'Saved. WhatsApp is connected.' : 'Saved.'); }, function (e) { busy(x, false); $('#w-err', body).textContent = errText(e); });
      };
      var c = $('#w-clear', body); if (c) c.onclick = function () { var x = this; if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'Sure? Tap again'; return; } busy(x, true); api('deskWaSave', { clear: true }).then(function (r) { draw(r, 'Disconnected.'); }); };
      var t = $('#w-test', body); if (t) t.onclick = function () {
        var x = this; busy(x, true); $('#t-err', body).textContent = '';
        api('deskWaTest', { phone: nkPhoneVal('w-to', body) }).then(function () { busy(x, false); toast('Test sent'); }, function (e) { busy(x, false); $('#t-err', body).textContent = errText(e); });
      };
    }
    body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskWaStatus').then(function (w) { draw(w); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }

  /* ---------- Calendar + bookings data (loaded on demand) ---------- */
  var X = { cal: null, calFrom: null, day: null, bookings: null, bview: 'open' };
  function calDays() { return isDesk() ? 28 : 21; }
  function loadExtra() {
    if (S.tab === 'calendar') {
      if (!X.calFrom) X.calFrom = addDays(S.st ? S.st.today : new Date().toISOString().slice(0, 10), isDesk() ? -2 : 0);
      return api('deskCalendar', { from: X.calFrom, days: calDays() }).then(function (c) { if (X.cal === c) return; X.cal = c; if (S.tab === 'calendar') render(); }, function (e) { toast(errText(e)); });
    }
    if (S.tab === 'bookings') return api('deskBookings').then(function (r) { if (X.bookings === r) return; X.bookings = r; if (S.tab === 'bookings') render(); }, function (e) { toast(errText(e)); });
    return Promise.resolve();
  }
  /* what holds room n on the night of `day` */
  function nightOf(cal, n, day) {
    return cal.bars.filter(function (b) { return b.room === n && b.from <= day && day < b.to; })[0] || null;
  }

  /* ---------- Calendar ---------- */
  function viewCalendar(v) {
    var c = X.cal;
    if (!c) { v.innerHTML = '<div class="hrow"><div><p class="kicker">Availability</p><h1>Calendar</h1></div></div><div class="loading">Loading calendar…</div>'; return; }
    var days = []; for (var i = 0; i < c.days; i++) days.push(addDays(c.from, i));
    if (!X.day || X.day < c.from || X.day >= addDays(c.from, c.days)) X.day = c.today >= c.from && c.today < addDays(c.from, c.days) ? c.today : c.from;
    var last = addDays(c.from, c.days - 1), mm = MON[+c.from.slice(5, 7) - 1] + (c.from.slice(5, 7) !== last.slice(5, 7) ? ' – ' + MON[+last.slice(5, 7) - 1] : '') + ' ' + last.slice(0, 4);
    var head = '<div class="hrow"><div><p class="kicker">Availability · ' + mm + '</p><h1>Calendar</h1></div><div class="upd">' +
      '<button class="refresh" type="button" id="cp" aria-label="Earlier dates">‹' + (isDesk() ? ' Earlier' : '') + '</button><button class="refresh" type="button" id="ct">Today</button><button class="refresh" type="button" id="cn" aria-label="Later dates">' + (isDesk() ? 'Later ' : '') + '›</button>' +
      (mgr() ? '<button class="refresh gold" type="button" id="cb">+ ' + (isDesk() ? 'New booking' : 'Book') + '</button><button class="refresh" type="button" id="chold">Hold</button><button class="refresh" type="button" id="cshow">Show guest</button>' : '') + '</div></div>' + siteBox(c, X.day) +
      '<div class="legend"><span class="k-occ"><i></i>Guest staying</span><span class="k-arr"><i></i>Booked (advance paid)</span><span class="k-hold"><i></i>On hold</span><span class="k-past"><i></i>Stayed</span><span><i style="background:transparent;border:1px solid var(--line)"></i>Free</span><span class="k-gp"><i></i>Gaura Purnima festival</span><span class="k-fs"><i></i>Friday / Saturday</span><span class="k-hf"><i></i>Mayapur festival</span><span class="k-hin"><i></i>Indian holiday</span><span class="k-hx"><i></i>International</span></div>';
    var pend = c.pending.length ? '<div class="panel"><div class="sec-h"><h2>Waiting for payment</h2><span class="small">not on the calendar yet</span></div><div class="list">' + c.pending.map(function (b) {
      return '<div class="bl tap" data-booking="' + esc(b.id) + '"><span class="t">' + esc(b.guest) + '</span><span class="d">' + esc(dShort(b.checkin)) + ' to ' + esc(dShort(b.checkout)) + ' · ' + b.guests + ' guests · ' + b.roomsNeeded + (b.roomsNeeded > 1 ? ' rooms' : ' room') + '</span><span class="a"><span class="pill">Pending</span></span></div>';
    }).join('') + '</div></div>' : '';
    var body;
    if (isDesk()) {
      var cols = 'grid-template-columns:132px repeat(' + c.days + ',minmax(30px,1fr))';
      var g = '<div class="cal" style="' + cols + '"><div class="cal-corner">Room</div>' + days.map(function (d, j) {
        var dd = new Date(d + 'T00:00:00Z'), we = isFS(d);
        var wash = dayWash(d), tip = dayTip(d);
        return '<button type="button" class="cal-h' + (d === c.today ? ' today' : '') + (we ? ' fs' : '') + (wash ? ' hol' : '') + (j < 5 ? ' tl' : j > days.length - 6 ? ' tr' : '') + (d === X.day ? ' sel' : '') + '" data-day="' + d + '" style="grid-column:' + (j + 2) + (wash ? ';' + wash : '') + '"' + (tip ? ' data-tip="' + esc(tip) + '" aria-label="' + esc(tip.replace(/\n/g, ', ')) + '"' : '') + '><span>' + (dd.getUTCDate() === 1 ? '<i>' + MON[dd.getUTCMonth()] + '</i>' : WD[dd.getUTCDay()].slice(0, 2)) + '</span><b>' + dd.getUTCDate() + '</b></button>';
      }).join('');
      c.rooms.forEach(function (r, ri) {
        var row = ri + 2;
        g += '<div class="cal-room" style="grid-row:' + row + '"><b>' + r.room + '</b><span>' + esc(r.type.replace('Deluxe ', '')) + '</span></div>';
        days.forEach(function (d, j) { g += '<button type="button" class="cal-cell' + (d === c.today ? ' today' : '') + (isFS(d) ? ' fs' : '') + '" style="grid-row:' + row + ';grid-column:' + (j + 2) + '" data-room="' + r.room + '" data-day="' + d + '" aria-label="Room ' + r.room + ', ' + dLong(d) + '"></button>'; });
        c.bars.filter(function (b) { return b.room === r.room; }).forEach(function (b) {
          var s0 = Math.max(0, nights(c.from, b.from)), e0 = Math.min(c.days, nights(c.from, b.to));
          if (e0 <= s0) return;
          g += '<button type="button" class="cal-bar b-' + (b.comp === HOLD ? 'hold' : b.kind) + (nights(c.from, b.from) < 0 ? ' cut-l' : '') + (nights(c.from, b.to) > c.days ? ' cut-r' : '') + '" style="grid-row:' + row + ';grid-column:' + (s0 + 2) + ' / ' + (e0 + 2) + '" data-kind="' + b.kind + '" data-id="' + esc(b.id) + '" title="' + esc(b.guest + ' · ' + dShort(b.from) + ' to ' + dShort(b.to) + (b.shift ? ' · ' + b.shift : '')) + '">' + (b.comp === HOLD ? 'Hold: ' : '') + esc(b.guest) + (b.guests && b.comp !== HOLD ? ' · ' + b.guests : '') + '</button>';
        });
      });
      var fr = c.rooms.length + 2;
      g += '<div class="cal-room cal-free" style="grid-row:' + fr + '"><b>Free</b><span>rooms</span></div>' + days.map(function (d, j) {
        var n = c.rooms.filter(function (r) { var x = nightOf(c, r.room, d); return !x; }).length;
        return '<div class="cal-fc' + (n === 0 ? ' full' : '') + '" style="grid-row:' + fr + ';grid-column:' + (j + 2) + '">' + n + '</div>';
      }).join('') + '</div>';
      body = '<div class="cal-wrap">' + g + '</div><p class="small">Click a day for its full list. Click an empty square to book that room' + (mgr() ? '' : ' (reception only)') + '. The bottom row shows how many rooms are free each night.</p>' + dayPanel(c, X.day) + pend;
    } else {
      body = '<div class="daystrip" id="ds">' + days.map(function (d) {
        var dd = new Date(d + 'T00:00:00Z'), n = c.rooms.filter(function (r) { return !nightOf(c, r.room, d); }).length;
        var wash = dayWash(d), cl = (d === c.today ? 'today ' : '') + (isFS(d) ? 'fs ' : '') + (wash ? 'hol' : '');
        return '<button type="button" data-day="' + d + '" aria-pressed="' + (d === X.day) + '"' + (cl ? ' class="' + cl.trim() + '"' : '') + (wash ? ' style="' + wash + '"' : '') + '><span>' + WD[dd.getUTCDay()] + '</span><b>' + dd.getUTCDate() + '</b><small>' + n + ' free</small></button>';
      }).join('') + '</div>' + dayPanel(c, X.day) + pend;
    }
    v.innerHTML = head + body + festFolders(c);
    $('#cp', v).onclick = function () { X.calFrom = addDays(c.from, -Math.round(c.days / 2)); X.cal = null; render(); loadExtra(); };
    $('#cn', v).onclick = function () { X.calFrom = addDays(c.from, Math.round(c.days / 2)); X.cal = null; render(); loadExtra(); };
    $('#ct', v).onclick = function () { X.calFrom = addDays(c.today, isDesk() ? -2 : 0); X.day = c.today; X.cal = null; render(); loadExtra(); };
    if ($('#chold', v)) { $('#chold', v).onclick = function () { openHold({ checkin: X.day < c.today ? c.today : X.day }); }; $('#cshow', v).onclick = function () { openGuestView(X.day < c.today ? c.today : X.day); }; }
    if ($('#cb', v)) $('#cb', v).onclick = function () { openBookingForm({ checkin: X.day, checkout: addDays(X.day, 1) }); };
    $$('[data-day]:not(.cal-cell)', v).forEach(function (b) { b.onclick = function () { X.day = b.dataset.day; render(); var dp = $('#daypanel'); if (dp && isDesk()) dp.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; });
    $$('.cal-cell', v).forEach(function (b) { b.onclick = function () { if (mgr()) openBookingForm({ checkin: b.dataset.day, checkout: addDays(b.dataset.day, 1), roomPick: Number(b.dataset.room) }); else { X.day = b.dataset.day; render(); } }; });
    $$('.cal-bar, [data-bar]', v).forEach(function (b) { b.onclick = function () { openBar(b.dataset.kind, b.dataset.id); }; });
    $$('[data-booking]', v).forEach(function (b) { b.onclick = function () { openBooking(b.dataset.booking); }; });
    var sel = $('#ds [aria-pressed="true"]', v); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function festFolders(c) {
    var today = c.today, end = addDays(today, 400), F = (window.NK_CAL || []).filter(function (x) { return x.c.indexOf('f') >= 0 && (x.e || x.d) >= today && x.d <= end; });
    var g = window.NK_GP, GI = g ? g.items.filter(function (x) { return (x.e || x.d) >= today; }) : [];
    function row(x, gpMain) { return '<div class="fr' + (gpMain ? ' main' : '') + '"><span class="fd">' + esc(dShort(x.d)) + (x.e ? ' – ' + esc(dShort(x.e)) : '') + '</span><span class="fn">' + esc(x.n) + (x.big ? ' <span class="htag h-busy">Busy</span>' : '') + '</span></div>'; }
    return '<div class="panel fest"><div class="sec-h"><h2>Festivals</h2><span class="small">from the shared calendar · plan rooms and staff</span></div>' +
      (GI.length ? '<details class="ff gp"><summary><b>Gaura Purnima Festival 2027</b><span class="small">' + esc(dShort(g.from)) + ' – ' + esc(dShort(g.to)) + ' · official ISKCON Mayapur program · busiest weeks of the year</span></summary>' + GI.map(function (x) { return row(x, /GAURA PURNIMA/.test(x.n)); }).join('') + '</details>' : '') +
      '<details class="ff"><summary><b>Mayapur festivals</b><span class="small">' + F.length + ' festival dates in the next 12 months</span></summary>' + F.map(function (x) { return row(x); }).join('') + '</details></div>';
  }
  function openBar(kind, id) {
    if (kind === 'booked') { if (mgr()) openBooking(id); else toast('Booked. Ask reception for details.'); return; }
    var body = openSheet(kind === 'stay' ? 'Staying' : 'Past stay'); body.innerHTML = '<div class="loading">Loading…</div>'; loadStay(body, id);
  }
  /* front desk: choose what the website calendar shows for this date (all room types, or one type) */
  var SITE_OPT = [['auto', 'Automatic'], ['full', 'Sold out'], ['few', 'Almost full'], ['busy', 'High demand'], ['fill', 'Popular night'], ['open', 'Available']];
  function siteBox(c, d) {
    if (!mgr() || d < c.today) return '';
    var row = (c.site || {})[d] || {}, types = [];
    c.rooms.forEach(function (r) { if (types.indexOf(r.type) < 0) types.push(r.type); });
    var vals = types.map(function (t) { return row[t] || row['*'] || 'auto'; }), same = vals.every(function (v) { return v === vals[0]; });
    function chip(t, name, cur) { return '<label class="sitechip' + (cur !== 'auto' ? ' on v-' + cur : '') + '"><span>' + esc(name) + '</span><select data-siteshow="' + esc(t) + '" data-sday="' + d + '" aria-label="Website shows for ' + esc(name) + ' on ' + esc(dShort(d)) + '">' + (cur === 'mixed' ? '<option value="" selected disabled>Mixed</option>' : '') + SITE_OPT.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
    return '<div class="sitebar" title="What guests see on the website calendar for this date. Click a date in the calendar to change another day."><b>On the website · ' + esc(dShort(d)) + '</b>' +
      chip('*', 'All rooms', same ? vals[0] : 'mixed') + types.map(function (t, i) { return chip(t, t, vals[i]); }).join('') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var s = e.target.closest && e.target.closest('[data-siteshow]'); if (!s || !s.value) return;
    var d = s.dataset.sday; s.disabled = true;
    api('deskSiteShow', { day: d, type: s.dataset.siteshow, show: s.value }).then(function (r) {
      if (X.cal) { X.cal.site = X.cal.site || {}; if (Object.keys(r.show || {}).length) X.cal.site[d] = r.show; else delete X.cal.site[d]; }
      toast('Website updated for ' + dShort(d)); if (S.tab === 'calendar') render();
    }, function (err) { s.disabled = false; toast(errText(err)); });
  });
  function dayPanel(c, d) {
    var out = {}; if (d === c.today) (S.st.rooms || []).forEach(function (r) { if (r.stay && r.stay.leavesToday) out[r.room] = 1; }); // free tonight, but the guest has not left yet
    var rows = c.rooms.map(function (r) { return { r: r, x: nightOf(c, r.room, d) }; });
    var occ = rows.filter(function (o) { return o.x && o.x.kind !== 'booked'; }).length, bk = rows.filter(function (o) { return o.x && o.x.kind === 'booked'; }).length, fr = rows.length - occ - bk;
    return '<div class="panel' + (isFS(d) ? ' fs-panel' : '') + '" id="daypanel"><div class="sec-h"><h2>Night of ' + esc(dLong(d)) + '</h2><span class="small">' + (d === c.today ? 'tonight' : '') + (isFS(d) ? (d === c.today ? ' · ' : '') + '<span class="htag h-fs">' + WD[new Date(d + 'T00:00:00Z').getUTCDay()] + ' night</span>' : '') + '</span></div>' + holBox(hols(d), 'On this date') +
      '<div class="counts"><div class="count c-ready"><b>' + fr + '</b><span>Free</span></div><div class="count c-arr"><b>' + bk + '</b><span>Booked</span></div><div class="count c-occ"><b>' + occ + '</b><span>' + (d < c.today ? 'Stayed' : 'Staying') + '</span></div><div class="count"><b>' + rows.length + '</b><span>Rooms</span></div></div>' +
      '<div class="list daylist">' + rows.map(function (o) {
        var x = o.x, k = x ? (x.comp === HOLD ? 'hold' : x.kind === 'booked' ? 'arr' : x.kind === 'past' ? 'past' : 'occ') : (d === c.today && o.r.status === 'Needs cleaning' ? 'dirty' : 'ready');
        var label = x ? (x.kind === 'booked' ? (x.comp === HOLD ? 'On hold' : x.comp ? 'Reserved · free' : 'Booked') : x.kind === 'past' ? 'Stayed' : x.planned ? 'Shifting in' : 'Staying') : (k === 'dirty' ? 'Free · to clean' : 'Free');
        return '<div class="bl' + (x || mgr() ? ' tap' : '') + ' k-' + k + '"' + (x ? ' data-bar="1" data-kind="' + x.kind + '" data-id="' + esc(x.id) + '"' : mgr() ? ' data-new="' + o.r.room + '"' : '') + '>' +
          '<span class="t"><i class="dot"></i>Room ' + o.r.room + ' · ' + esc(o.r.type.replace('Deluxe ', '')) + '</span><span class="d">' + (x ? esc(x.guest) + ' · ' + esc(dShort(x.from)) + ' to ' + esc(dShort(x.to)) + (x.shift ? ' · shifts ' + esc(x.shift) : '') : esc(o.r.beds) + (out[o.r.room] ? ' · after today’s check-out' : '')) + '</span><span class="a">' + label + '</span></div>';
      }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var n = e.target.closest && e.target.closest('[data-new]');
    if (n && S.tab === 'calendar' && mgr()) openBookingForm({ checkin: X.day, checkout: addDays(X.day, 1), roomPick: Number(n.dataset.new) });
  });

  /* ---------- Bookings list ---------- */
  var BSTAT = { Pending: 'pend', Confirmed: 'conf', 'Checked in': 'done', Cancelled: 'canc', 'No-show': 'nosh' };
  function viewBookings(v) {
    if (!mgr()) { S.tab = 'rooms'; return render(); }
    var r = X.bookings;
    var head = '<div class="hrow"><div><p class="kicker">Advance bookings</p><h1>Bookings</h1></div><div class="upd"><button class="refresh" type="button" id="rf">Refresh</button><button class="refresh gold" type="button" id="nb">+ New booking</button><button class="refresh" type="button" id="nh">Hold rooms</button></div></div>' +
      '<div class="seg narrow" id="bv"><button type="button" data-v="open" aria-pressed="' + (X.bview === 'open') + '">Open</button><button type="button" data-v="closed" aria-pressed="' + (X.bview === 'closed') + '">Closed</button></div>';
    if (!r) { v.innerHTML = head + '<div class="loading">Loading bookings…</div>'; wire(); return; }
    var list = X.bview === 'open' ? r.open : r.closed;
    var pend = r.open.filter(function (b) { return b.status === 'Pending'; }).length;
    var html = head + (X.bview === 'open' ? '<div class="note gold"><b>' + pend + ' waiting for payment</b>A booking is confirmed and its rooms blocked only after the advance (50%) is received and recorded here.</div>' : '');
    if (!list.length) html += '<div class="empty">' + (X.bview === 'open' ? 'No open bookings.' : 'No closed bookings yet.') + '</div>';
    else if (isDesk()) {
      html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Status</th><th>Guest</th><th>Check-in</th><th>Nights</th><th>Guests</th><th>Rooms</th><th class="r">Total</th><th class="r">Advance</th><th>Source</th></tr></thead><tbody>' +
        list.map(function (b) {
          return '<tr data-booking="' + esc(b.id) + '"><td><span class="st-pill s-' + BSTAT[b.status] + '">' + bStat(b) + '</span></td><td><b>' + esc(b.guest) + '</b><small>' + esc(nkPhoneShow(b.phone)) + '</small></td>' +
            '<td>' + esc(dLong(b.checkin)) + '<small>to ' + esc(dShort(b.checkout)) + '</small></td><td>' + b.nights + '</td><td>' + b.guests + '</td>' +
            '<td>' + (b.rooms.length ? b.rooms.join(', ') : '<span class="muted">' + b.roomsNeeded + ' needed</span>') + '</td>' + (b.comp === HOLD ? '<td class="r" colspan="2"><span class="muted">Room held</span></td>' : b.comp ? '<td class="r" colspan="2"><span class="bal comp">Free · ' + esc(b.comp) + '</span></td>' : '<td class="r">' + inr(b.total) + '</td>' +
            '<td class="r">' + inr(b.advancePaid) + '<small>' + (b.said ? '<span class="said-tag">says paid ' + inr(b.said.amount) + ' · check</span>' : b.status === 'Pending' ? 'needs ' + inr(b.advanceDue) : b.refunded ? 'refunded ' + inr(b.refunded) : b.paidKind === 'full' ? 'Full payment' : 'of ' + inr(b.advanceDue)) + '</small></td>') + '<td>' + esc(b.source) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      html += '<div class="bcards">' + list.map(function (b) {
        return '<button type="button" class="bcard" data-booking="' + esc(b.id) + '"><span class="st-pill s-' + BSTAT[b.status] + '">' + bStat(b) + '</span><b>' + esc(b.guest) + '</b>' +
          '<span>' + esc(dShort(b.checkin)) + ' → ' + esc(dShort(b.checkout)) + ' · ' + b.nights + 'n' + (b.comp === HOLD ? '' : ' · ' + b.guests + ' guests') + '</span>' +
          '<span>' + (b.rooms.length ? 'Room ' + b.rooms.join(', ') : b.roomsNeeded + (b.roomsNeeded > 1 ? ' rooms' : ' room') + ' needed') + (b.comp === HOLD ? '' : ' · ') + (b.comp === HOLD ? '' : b.comp ? 'Free · ' + esc(b.comp) : b.status === 'Pending' ? 'advance ' + inr(b.advanceDue) + ' needed' : (b.paidKind === 'full' ? 'full payment received ' : b.paidKind === 'half' ? '50% advance received ' : 'paid ') + inr(b.advancePaid)) + '</span>' + (b.said ? '<span class="said-tag">Guest says ' + (b.said.full ? 'full payment ' : '50% advance ') + inr(b.said.amount) + ' · check</span>' : '') + '</button>';
      }).join('') + '</div>';
    }
    v.innerHTML = html; wire();
    function wire() {
      $('#rf', v).onclick = function () { var bt = this; busy(bt, true); loadExtra().then(function () { busy(bt, false); }); };
      $('#nb', v).onclick = function () { openBookingForm(null); };
      $('#nh', v).onclick = function () { openHold({}); };
      $('#bv', v).onclick = function (e) { var b = e.target.closest('button'); if (b) { X.bview = b.dataset.v; render(); } };
      $$('[data-booking]', v).forEach(function (b) { b.onclick = function () { openBooking(b.dataset.booking); }; });
    }
  }

  /* ---------- One booking ---------- */
  function openBooking(id) {
    var body = openSheet('Booking');
    body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskBooking', { id: id }).then(function (r) { drawBooking(body, r.booking); }, function (e) { body.innerHTML = '<div class="note">' + esc(errText(e)) + '</div>'; });
  }
  function waText(b, link) {
    var p = S.st.policy;
    return 'Hare Krishna ' + b.guest.split(' ')[0] + '! 🙏 Thank you for choosing us. We are delighted to confirm that your reservation at Nikadi Guest House, Mayapur is CONFIRMED.\n\n' +
      'Booking: ' + b.id + '\nRoom' + (b.rooms.length > 1 ? 's' : '') + ': ' + b.rooms.join(', ') + '\nCheck-in: ' + dLong(b.checkin) + ', from 11:00 AM\nCheck-out: ' + dLong(b.checkout) + ', by 9:00 AM\n' +
      'Guests: ' + b.guests + (b.comp ? '\nYou are our guest: no charge for the room.\n\n' : '\n' + (b.split && b.split.length > 1 ? b.split.map(function (x) { return x.n + ' × ' + x.type + ': ' + nkInr(x.rate) + ' per room per night'; }).join('\n') : 'Rate: ' + nkInr(Math.round(b.rate)) + ' per room per night' + (b.rooms.length > 1 ? ' × ' + b.rooms.length + ' rooms' : '')) + (b.discount ? '\n' + b.discText + ': −' + nkInr(b.discount) : '') + '\nTotal' + (b.nights > 1 ? ' for ' + b.nights + ' nights' : '') + ': ' + nkInr(b.total) + (b.paidKind === 'full' ? '\nFull payment received: ' + nkInr(b.advancePaid) + '\nNothing more to pay at check-in.' : '\nAdvance received: ' + nkInr(b.advancePaid) + '\nBalance at check-in: ' + nkInr(Math.max(0, b.total - b.advancePaid + b.refunded))) + '\n\n' + (link ? '📄 Your booking confirmation with the advance receipt (view or save as PDF): ' + link + '\n\n' : '') +
      'Cancellation policy: ' + p.text + '\n\n') +
      'Reception is on the first floor: enter at the left corner of the building, by the picture of Sri Chaitanya Mahaprabhu, and take the stairs up. We are opposite ISKCON Gate No. 4.\n\nOur entire team eagerly awaits your arrival. Should you require anything before then, we are only a message away. Wishing you a serene journey and a truly blessed stay. 🙏\nTeam Nikadi · +91 75011 01137';
  }
  /* Booking confirmation PDF: made ready in the background. On a phone "Send WhatsApp confirmation" shares the PDF with the message;
     on a computer WhatsApp can't be handed a file, so the message opens in the guest's chat with a link to the PDF. */
  var PAIDK = { full: 'Full payment received', half: '50% advance received', part: 'Part of the advance received' };
  function wireConfirmation(b, body) {
    var wa = $('#k-wa', body), view = $('#k-cview', body), C = null, pdf = null, phone = window.matchMedia('(pointer: coarse)').matches;
    function note(t) { var n = $('#k-cmsg', body); if (n) { n.textContent = t || ''; n.hidden = !t; } }
    var job = api('deskConfirmation', { id: b.id }).then(function (r) {
      C = r; if (b.phone) wa.href = 'https://wa.me/' + nkPhoneTel(b.phone).slice(1) + '?text=' + encodeURIComponent(waText(b, r.url));
      return r;
    });
    function mkPdf() { return NikadiBillPdf.make(C.confirmation, { base: '', onePage: true, title: 'Booking confirmation', name: 'Nikadi-Booking-confirmation-' + b.id + '.pdf', html: function (o) { return NikadiBill.confirmHTML(C.confirmation, o); } }).then(function (p) { pdf = p; }); }
    job.catch(function () {});
    view.onclick = function () {
      if (demo) { job.then(function () { var w = window.open('', '_blank'); if (w) { w.document.open(); w.document.write(NikadiBill.confirmHTML(C.confirmation, { toolbar: true, logo: '../img/brand/logo.png' })); w.document.close(); } }); return; }
      if (C) { window.open(C.url, '_blank', 'noopener'); return; }
      var w = window.open('', '_blank'); job.then(function () { w.location = C.url; }, function (e) { if (C && w) { w.location = C.url; return; } if (w) w.close(); toast(errText(e)); });
    };
    /* the guest's own chat opens with the message ready, also when they never wrote to us (owner, 26 Dec 2026). A shared FILE makes WhatsApp ask
       "send to…", which is no use for a new number, so the PDF goes as a link; the file has its own button. */
    var lab = wa.textContent; wa.textContent = 'Getting the message ready…';
    job.then(function () { wa.textContent = lab; }, function () { wa.textContent = lab; });
    wa.onclick = function (e) { if (!C) { e.preventDefault(); note('One moment: the message is being prepared.'); return; } note('WhatsApp opens ' + nkPhoneShow(b.phone) + ' with the message ready: tap send.' + pdfNext('booking confirmation' + (b.advancePaid > 0 ? ' with the ' + (b.paidKind === 'full' ? 'payment' : 'advance') + ' receipt' : ''))); };
    if (!b.phone) wa.onclick = function (e) { e.preventDefault(); note('No phone number on this booking. Add it with “Edit dates or rooms”.'); };
    var pf = $('#k-cfile', body);
    if (pf) { job.then(mkPdf).catch(function () {}); pf.onclick = function () { pdfStep(pf, function () { return pdf; }, function () { return job.then(mkPdf); }, note, b.guest); }; }
  }
  /* ---------- Hold a room for someone: only a rough name, rooms and dates; the website closes those rooms too ---------- */
  var HOLD = 'Held';
  function bStat(b) { return b.comp === HOLD ? (b.status === 'Confirmed' ? 'On hold' : 'Hold ended') : esc(b.status); }
  function openHold(pre, parentBody) {
    if (!mgr()) return;
    var t = S.st.today, cin = pre.checkin || t, body = openSheet(pre.id ? 'Change the hold' : 'Hold rooms', 'arr'), picked = (pre.rooms || []).slice(), seq = 0;
    body.innerHTML = field('Held for', '<input class="input" id="h-name" maxlength="80" value="' + esc(pre.guest || '') + '" placeholder="A rough name, e.g. Gopi’s guest">', true) +
      '<div class="grid2">' + field('From', '<input class="input" type="date" id="h-in" value="' + esc(cin) + '"' + (pre.id ? '' : ' min="' + t + '"') + '>', true) + field('Until (leaves)', '<input class="input" type="date" id="h-out" value="' + esc(pre.checkout || addDays(cin, 1)) + '">', true) + '</div>' +
      '<div class="field"><span>Rooms</span><div class="pick" id="h-pick"></div></div>' + field('Note (optional)', '<input class="input" id="h-note" maxlength="400" value="' + esc(pre.notes || '') + '">') +
      '<p class="small">These rooms also close on the website until you release them.</p><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + (pre.id ? 'Save the hold' : 'Hold') + '</button>';
    function draw() {
      var a = $('#h-in', body).value, b = $('#h-out', body).value, me = ++seq, pk = $('#h-pick', body);
      if (!(nights(a, b) > 0)) { pk.innerHTML = '<span class="small">Until must be after From.</span>'; return; }
      freeRooms(a, b, pre.id).then(function (fr) {
        if (me !== seq) return;
        picked = picked.filter(function (n) { return fr[n] === true; });
        pk.innerHTML = S.st.rooms.map(function (r) { var ok = fr[r.room] === true; return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (picked.indexOf(r.room) >= 0) + '"' + (ok ? '' : ' disabled') + '><b>' + r.room + '</b><small>' + esc(ok ? r.type.replace('Deluxe ', '') : 'Taken') + '</small></button>'; }).join('');
      });
    }
    $('#h-pick', body).onclick = function (e) { var x = e.target.closest('button'); if (!x || x.disabled) return; var n = Number(x.dataset.room), i = picked.indexOf(n); if (i >= 0) picked.splice(i, 1); else picked.push(n); x.setAttribute('aria-pressed', i < 0); };
    $('#h-in', body).addEventListener('change', function () { var o = $('#h-out', body); if (this.value && !(nights(this.value, o.value) > 0)) o.value = addDays(this.value, 1); draw(); });
    $('#h-out', body).addEventListener('change', draw); draw();
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskHold', { id: pre.id || '', guest: $('#h-name', body).value, checkin: $('#h-in', body).value, checkout: $('#h-out', body).value, rooms: picked, notes: $('#h-note', body).value }, function (r) {
        vibrate(); toast('Room ' + r.booking.rooms.join(', ') + ' on hold for ' + r.booking.guest); X.cal = null; X.bookings = null;
        if (parentBody) { closeSheet(); drawBooking(parentBody, r.booking); refresh(); } else after(sheets.length);
      });
    };
  }
  function drawHold(body, b) {
    var open = b.status === 'Confirmed';
    body.innerHTML = '<div class="hrow"><div><p class="kicker"><span class="st-pill s-' + BSTAT[b.status] + '">' + bStat(b) + '</span> · ' + esc(b.id) + '</p><h2 style="font-size:1.9rem">' + esc(b.guest) + '</h2></div></div>' +
      '<dl class="facts"><div><dt>From</dt><dd>' + esc(dLong(b.checkin)) + '</dd></div><div><dt>Until</dt><dd>' + esc(dLong(b.checkout)) + '</dd></div><div><dt>Rooms</dt><dd>Room ' + b.rooms.join(', ') + '</dd></div><div><dt>Held by</dt><dd>' + esc(b.createdBy) + '<small class="muted"> · ' + esc(tShort(b.created)) + '</small></dd></div></dl>' +
      (b.notes ? '<div class="note"><b>Note</b>' + esc(b.notes) + '</div>' : '') + (b.closeNote ? '<p class="small">' + esc(b.closeNote) + (b.closedBy ? ' · ' + esc(b.closedBy) : '') + '</p>' : '') +
      (open && mgr() ? '<div class="btns">' + (b.checkin <= S.st.today ? '<button class="btn btn-gold wide big-cta" id="h-in" type="button">Guest has arrived</button>' : '') +
        '<button class="btn btn-line" id="h-book" type="button">Make it a booking</button><button class="btn btn-quiet" id="h-edit" type="button">Change the hold</button><button class="btn btn-danger wide" id="h-rel" type="button">Release the room' + (b.rooms.length > 1 ? 's' : '') + '</button></div>' : '');
    if (!open || !mgr()) return;
    function details(arrived) { openBookingForm(Object.assign({}, b, { fromHold: b.guest, arrived: arrived, guest: '', phone: '', comp: '', rate: 0, rateNote: '', guests: Math.max(1, b.rooms.length * 2), notes: 'Held for ' + b.guest + (b.notes ? ' · ' + b.notes : '') }), body); }
    if ($('#h-in', body)) $('#h-in', body).onclick = function () { details(true); };
    $('#h-book', body).onclick = function () { details(false); };
    $('#h-edit', body).onclick = function () { openHold(b, body); };
    $('#h-rel', body).onclick = function () {
      var x = this; if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again to release'; return; }
      busy(x, true); api('deskHoldRelease', { id: b.id }).then(function () { vibrate(); toast('Room ' + b.rooms.join(', ') + ' is free again'); X.cal = null; X.bookings = null; after(sheets.length); }, function (e) { busy(x, false); toast(errText(e)); });
    };
  }
  /* what the guest at the desk may see: no names, phones or money; the numbers are the real ones */
  function openGuestView(day) {
    var body = openSheet('Room availability');
    body.innerHTML = '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="g-in" min="' + S.st.today + '" value="' + esc(day) + '">') + field('Check-out', '<input class="input" type="date" id="g-out" value="' + esc(addDays(day, 1)) + '">') + '</div><div id="g-list" class="gv"></div>';
    var seq = 0;
    function draw() {
      var a = $('#g-in', body).value, b = $('#g-out', body).value, me = ++seq, L = $('#g-list', body); if (!(nights(a, b) > 0)) { L.innerHTML = '<p class="small">Check-out must be after check-in.</p>'; return; }
      L.innerHTML = '<div class="loading">Checking…</div>';
      api('deskCalendar', { from: a, days: Math.min(62, nights(a, b)) }).then(function (c) {
        if (me !== seq) return;
        var T = {}; c.rooms.forEach(function (r) { var o = T[r.type] = T[r.type] || { n: 0, all: 0 }; o.all++; if (!c.bars.some(function (x) { return x.room === r.room && x.kind !== 'past' && x.from < b && a < x.to; })) o.n++; });
        L.innerHTML = Object.keys(T).map(function (k) { var n = T[k].n; return '<div class="gv-r' + (n ? n <= 3 ? ' low' : '' : ' none') + '"><b>' + esc(k) + '</b><span>' + (!n ? 'Not available' : n > 3 ? 'Available' : 'Only ' + n + (n > 1 ? ' rooms' : ' room') + ' left') + '</span></div>'; }).join('') +
          (Object.keys(T).some(function (k) { return T[k].n > 0 && T[k].n <= 3; }) ? '<p class="gv-h">Please book soon: a room is kept only after the advance is paid.</p>' : '');
      }, function (e) { if (me === seq) L.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
    }
    $('#g-in', body).addEventListener('change', function () { var o = $('#g-out', body); if (this.value && !(nights(this.value, o.value) > 0)) o.value = addDays(this.value, 1); draw(); });
    $('#g-out', body).addEventListener('change', draw); draw();
  }

  function drawBooking(body, b) {
    if (b.comp === HOLD) return drawHold(body, b);
    var t = S.st.today, open = b.status === 'Pending' || b.status === 'Confirmed';
    var bal = Math.max(0, b.total - b.advancePaid + b.refunded), conf = b.status === 'Confirmed' && !b.comp && mgr() && b.advancePaid - b.refunded > 0;
    var h = '<div class="hrow"><div><p class="kicker"><span class="st-pill s-' + BSTAT[b.status] + '">' + esc(b.status) + '</span> · ' + esc(b.id) + '</p><h2 style="font-size:1.9rem">' + esc(b.guest) + '</h2>' + (b.paidKind ? '<p class="pk pk-' + b.paidKind + '">' + PAIDK[b.paidKind] + (b.paidKind === 'full' ? ' · nothing to pay at check-in' : '') + '</p>' : '') + '</div></div>' +
      '<dl class="facts"><div><dt>Check-in</dt><dd>' + esc(dLong(b.checkin)) + '</dd></div><div><dt>Check-out</dt><dd>' + esc(dLong(b.checkout)) + '</dd></div>' +
      '<div><dt>Guests · nights</dt><dd>' + b.guests + ' · ' + b.nights + '</dd></div><div><dt>Rooms</dt><dd>' + (b.rooms.length ? 'Room ' + b.rooms.join(', ') : b.roomsNeeded + ' needed · ' + esc(b.roomType)) + '</dd></div>' +
      '<div><dt>Phone</dt><dd>' + (b.phone ? '<a href="tel:' + esc(nkPhoneTel(b.phone)) + '">' + esc(nkPhoneShow(b.phone)) + '</a>' : '—') + '</dd></div><div><dt>Source</dt><dd>' + esc(b.source) + (b.email ? '<small class="muted"> · ' + esc(b.email) + '</small>' : '') + '</dd></div></dl>' +
      (b.merged ? '<p class="small">Same booking, joined: ' + esc(b.merged.split(',').join(', ')) + '. Those numbers now open this booking.</p>' : '') +
      (b.same && open && mgr() ? '<div class="note gold same"><b>Is this the same booking twice?</b>' + (b.same[0].dates && b.same[0].samePhone ? 'Same phone number and same dates.' : b.same[0].samePhone ? 'Same phone number, dates that overlap.' : 'Same name and same dates.') +
        b.same.slice(0, 4).map(function (x) { return sameCard(x) + '<button class="btn btn-gold" type="button" data-merge="' + esc(x.id) + '">Yes, same: keep only ' + esc(x.id) + '</button><button class="btn btn-quiet" type="button" data-look="' + esc(x.id) + '">Open ' + esc(x.id) + '</button>'; }).join('') + '<button class="btn btn-line" type="button" id="k-notsame">No, these are separate bookings</button></div>' : '') +
      (b.cancelAsk ? '<div class="note bad"><b>The guest asked to cancel · ' + esc(tShort(b.cancelAsk)) + '</b>' + (b.cancelWhy ? esc(b.cancelWhy) + '<br>' : '') + (b.said ? 'The guest also says they have paid: check the account first. ' : '') + 'Policy, counted from that day: ' + (b.refundable > 0 ? 'refund ' + inr(b.refundable) : 'no refund') + '.<br><button class="btn btn-quiet" id="k-keep" type="button">Guest wants to keep the booking</button></div>' : '') +
      (b.said ? '<div class="note gold said"><b>Guest says: ' + (b.said.full ? 'full payment' : '50% advance') + ' ' + inr(b.said.amount) + ' · check the account</b>' + esc(b.said.method) + ' reference <b class="said-ref">' + esc(b.said.ref) + '</b> · ' + esc(tShort(b.said.at)) + '<br>Look for this payment in the bank or UPI app first. If it is there, tap “Money received: confirm”. To refuse, tap “Cancel booking”.' + (b.said.used ? '<br><span class="said-bad">Careful: this number is already recorded for ' + esc(b.said.used) + '.</span>' : '') + '</div>' : '') +
      (b.notes ? '<div class="note"><b>Notes</b>' + esc(b.notes) + '</div>' : '') +
      (b.comp ? '<div class="note comp-note"><b>Free stay · ' + esc(b.comp) + '</b>' + (b.compRef ? esc(b.compRef) : 'No charge') + ' · no advance, nothing to pay</div><div hidden>' : '') +
      '<div class="bill"><h3>Money</h3>' +
      (b.split && b.split.length > 1 ? b.split.map(function (x) { return '<div class="bl"><span class="t">' + x.n + ' × ' + esc(x.type) + '</span><span class="d">' + inr(x.rate) + ' per room per night</span><span class="a">' + inr(x.n * x.rate * b.nights) + '</span></div>'; }).join('') +
        '<div class="bl sum"><span class="t">' + b.nights + (b.nights > 1 ? ' nights' : ' night') + ' × ' + Math.max(b.rooms.length, b.roomsNeeded) + ' rooms</span><span class="d">Each room type at its own rate' + (b.rateNote ? ' · ' + esc(b.rateNote) : '') + '</span><span class="a">' + inr(b.total + (b.discount || 0)) + '</span></div>' : 
      '<div class="bl sum"><span class="t">' + b.nights + (b.nights > 1 ? ' nights' : ' night') + ' × ' + Math.max(b.rooms.length, b.roomsNeeded) + (Math.max(b.rooms.length, b.roomsNeeded) > 1 ? ' rooms' : ' room') + ' × ' + inr(b.rate) + '</span><span class="d">Rate per room per night' + (b.rateNote ? ' · ' + esc(b.rateNote) : '') + '</span><span class="a">' + inr(b.total + (b.discount || 0)) + '</span></div>') +
      (b.discount ? '<div class="bl paid"><span class="t">' + esc(b.discText) + '</span><span class="a">− ' + inr(b.discount) + '</span></div><div class="bl sum"><span class="t">Total after discount</span><span class="a">' + inr(b.total) + '</span></div>' : '') +
      '<div class="bl' + (open && mgr() ? ' tap' : '') + '" id="k-adv"><span class="t">' + (b.advanceSet ? 'Advance agreed' : 'Advance needed (50%)') + '</span><span class="d">' + (open && mgr() ? 'Tap to change the advance for this guest' : '') + '</span><span class="a">' + inr(b.advanceDue) + '</span></div>' +
      b.payments.map(function (p) { return '<div class="bl tap ' + (p.amount < 0 ? 'refund' : 'paid') + '" data-pay="' + esc(p.id) + '"><span class="t">' + (p.amount < 0 ? 'Refunded · ' : 'Received · ') + esc(p.method) + '</span><span class="d">' + esc(tShort(p.at)) + ' · ' + esc(p.by) + (p.ref ? ' · Ref ' + esc(p.ref) : '') + '</span><span class="a">' + (p.amount < 0 ? '+ ' + inr(-p.amount) : '− ' + inr(p.amount)) + '</span></div>'; }).join('') +
      (b.status === 'Pending' ? '<div class="bl due"><span class="t">Not confirmed yet</span><span class="a">' + inr(b.advanceDue) + ' to receive</span></div>'
        : b.status === 'Confirmed' ? '<div class="bl due"><span class="t">Balance at check-in</span><span class="a">' + inr(bal) + '</span></div>' : '') + '</div>' + (b.comp ? '</div>' : '') +
      (b.closeNote ? '<div class="note"><b>' + esc(b.status) + (b.closedBy ? ' · ' + esc(b.closedBy) : '') + '</b>' + esc(b.closeNote) + '</div>' : '') +
      (b.confirmedBy ? '<p class="small">Confirmed by ' + esc(b.confirmedBy) + ' · ' + esc(tShort(b.confirmedAt)) + '. Created ' + esc(tShort(b.created)) + ' by ' + esc(b.createdBy) + '.</p>' : '<p class="small">Created ' + esc(tShort(b.created)) + ' by ' + esc(b.createdBy) + '.</p>');
    if (b.status === 'Pending') h += '<div class="btns"><button class="btn btn-gold wide big-cta" id="k-conf" type="button">' + (b.comp ? 'Reserve rooms: confirm' : 'Money received: confirm') + '</button>' + (!b.comp && b.phone ? '<button class="btn btn-line" id="k-wadv" type="button">WhatsApp: ask for the advance</button>' : '') + (b.comp || !mgr() ? '' : '<button class="btn btn-quiet" id="k-disc" type="button">' + (b.discount ? 'Change discount' : 'Give discount') + '</button>') + '<button class="btn btn-quiet" id="k-edit" type="button">Edit</button><button class="btn btn-danger" id="k-cancel" type="button">Cancel booking</button></div>';
    if (b.status === 'Confirmed') {
      h += '<div class="btns">' + (b.checkin <= t ? '<button class="btn btn-gold wide big-cta" id="k-in" type="button">Guest arrived: check in</button>' : '') + (conf ? '<p class="small wide" id="k-cmsg" style="order:0" hidden></p>' : '') +
        '<a class="btn btn-line" style="text-align:center" id="k-wa" target="_blank" rel="noopener" href="' + (b.phone ? 'https://wa.me/' + esc(nkPhoneTel(b.phone).slice(1)) + '?text=' + encodeURIComponent(waText(b)) : '#') + '">' + 'Send WhatsApp confirmation' + '</a>' + (conf ? '<button class="btn btn-line" id="k-cfile" type="button">' + 'Send confirmation PDF' + '</button>' : '') + (conf ? '<button class="btn btn-line" id="k-cview" type="button">View / print confirmation</button>' : '') + '' +
        (b.comp ? '' : '<button class="btn btn-quiet" id="k-pay" type="button">Add payment</button>' + (mgr() ? '<button class="btn btn-quiet" id="k-disc" type="button">' + (b.discount ? 'Change discount' : 'Give discount') + '</button>' : '')) + '<button class="btn btn-quiet" id="k-edit" type="button">Edit dates or rooms</button>' +
        (b.advancePaid - b.refunded > 0 ? '<button class="btn btn-quiet" id="k-ref" type="button">Refund part of advance</button>' : '') +
        '<button class="btn btn-danger" id="k-cancel" type="button">Cancel booking</button>' + (b.checkin <= t ? '<button class="btn btn-danger" id="k-ns" type="button">Guest did not come</button>' : '') + '</div>';
    }
    if (b.status === 'Checked in' && b.undoIn && mgr()) h += undoInBox(b.undoIn, b.undoInRooms, true);
    if (b.status === 'Cancelled') {
      var ckept = Math.max(0, b.advancePaid - b.refunded);
      if (b.stmt) h += '<div class="bstat ' + (ckept > 0 ? 'k-bad' : 'k-ok') + '"><span><b>Cancellation invoice ready.</b> ' + (b.refunded > 0 ? inr(b.refunded) + ' refunded to the guest. ' : '') + (ckept > 0 && b.closeKind === 'house' ? '<b>' + inr(ckept) + ' is still to be refunded</b>, because we cancelled. Tap “Refund money” when it is sent. ' : ckept > 0 ? inr(ckept) + ' of the advance is kept (cancellation policy' + (b.festNoRefund ? ', festival months: non-refundable advance' : '') + '). ' : 'Nothing is kept. ') + 'A refund given later is added to it automatically.</span></div>';
      h += '<div class="btns">' + (b.phone ? '<button class="btn btn-' + (b.stmt ? 'gold' : 'line') + '" id="k-wcan" type="button">Send cancellation message</button>' : '') + (b.stmt ? '<button class="btn btn-line" id="k-nspdf" type="button">View cancellation invoice</button><button class="btn btn-line" id="k-cxpdf" type="button">Send cancellation PDF</button><p class="small wide" id="k-cxmsg" hidden></p>' : '') + '</div>';
    }
    if (b.status === 'No-show') {
      var kept = Math.max(0, b.advancePaid - b.refunded);
      h += '<div class="bstat k-bad"><span><b>Guest did not come.</b> ' + (kept > 0 ? 'The advance of ' + inr(kept) + ' is with us and is not refundable (cancellation policy). ' : 'No advance is held. ') + 'The balance of ' + inr(Math.max(0, b.total - b.advancePaid)) + ' is no longer due.</span></div>' +
        '<div class="btns">' + (b.phone ? '<button class="btn btn-gold" id="k-wns" type="button">Send no-show message</button>' : '') + '<button class="btn btn-line" id="k-nspdf" type="button">View cancellation invoice</button><button class="btn btn-line" id="k-cxpdf" type="button">Send cancellation PDF</button><p class="small wide" id="k-cxmsg" hidden></p></div>' +
        '';
    }
    if ((b.status === 'Cancelled' || b.status === 'No-show') && b.advancePaid - b.refunded > 0) h += '<div class="btns"><button class="btn btn-quiet" id="k-ref" type="button">Refund money (' + inr(b.advancePaid - b.refunded) + (b.closeKind === 'house' ? ' to refund' : ' kept') + ')</button></div>';
    if ((b.status === 'Cancelled' || b.status === 'No-show') && mgr() && S.st.cancelEdit) h += '<div class="btns"><button class="btn btn-line" id="k-cedit" type="button">Change the cancellation</button>' + (b.canReopen ? '<button class="btn btn-line" id="k-reopen" type="button">Reverse the cancellation</button>' : '') + '</div>' +
      '<p class="small">Change: guest cancelled, guest did not come, or we cancelled; also the date and the reason. The invoice and the WhatsApp message follow it.' + (b.canReopen ? ' Reverse: the booking is open again.' : ' The booked dates are over, so it cannot be opened again.') + '</p>';
    if (b.closeLog && b.closeLog.length > 1 || (b.closeLog && b.closeLog.length && open)) h += '<details class="small"><summary>Cancellation history</summary>' + b.closeLog.slice().reverse().map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</details>';
    if (b.payments.length) h += '<p class="small">Tap a payment to edit it: amount, cash or UPI.' + (rcp() ? ' Changes go to the manager for approval.' : '') + '</p>';
    if (open && !b.comp && b.fest) h += b.festOld ? '<div class="note gold"><b>Festival months · old rule for this booking</b>The advance was recorded before 30 Nov 2026, when the guest was told the 3-day rule, so that rule still applies to this booking.</div>'
      : '<div class="note bad fest-note"><b>NON-REFUNDABLE ADVANCE · festival months</b>This stay is between 24 December and 31 March. The advance is not refunded if the guest cancels, and cannot be moved to another date.</div>';
    if (open && !b.comp) h += '<div class="policy"><b>Cancellation policy</b>' + esc(S.st.policy.text) + '</div>';
    body.innerHTML = h;
    var q = function (sel) { return $(sel, body); };
    if (conf && q('#k-cview')) wireConfirmation(b, body);
    $$('[data-merge]', body).forEach(function (x) { x.onclick = function () {
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again: ' + b.id + ' vanishes, ' + x.dataset.merge + ' stays'; return; }
      busy(x, true); api('deskBookingMerge', { id: b.id, into: x.dataset.merge }).then(function (r) { vibrate(); toast('One booking now: ' + r.booking.id); X.cal = null; X.bookings = null; drawBooking(body, r.booking); refresh(); if (S.tab === 'calendar' || S.tab === 'bookings') loadExtra(); }, function (e) { busy(x, false); toast(errText(e)); });
    }; });
    $$('[data-look]', body).forEach(function (x) { x.onclick = function () { openBooking(x.dataset.look); }; });
    if (q('#k-notsame')) q('#k-notsame').onclick = function () { var x = this; busy(x, true); api('deskBookingNotSame', { id: b.id }).then(function (r) { toast('Kept as separate bookings'); X.bookings = null; drawBooking(body, r.booking); }, function (e) { busy(x, false); toast(errText(e)); }); };
    if (q('#k-disc')) q('#k-disc').onclick = function () { openDiscount('booking', b, body); };
    if (q('#k-keep')) q('#k-keep').onclick = function () { var x = this; busy(x, true); api('deskBookingKeep', { id: b.id }).then(function (r) { toast('The booking stays'); drawBooking(body, r.booking); refresh(); }, function (e) { busy(x, false); toast(errText(e)); }); };
    if (q('#k-conf')) q('#k-conf').onclick = function () { openConfirm(b, body); };
    if (q('#k-wadv')) q('#k-wadv').onclick = function () { WK.open = b.id; openWaSend('enq'); };
    if (q('#k-wcan')) q('#k-wcan').onclick = function () { if (b.stmt) nsLink(this, function () { WK.open = b.id; openWaSend('enq'); }); else { WK.open = b.id; openWaSend('enq'); } };
    /* the statement is online (like a bill): make sure this booking has its link, then open the ready message, which carries it */
    function nsLink(x, then) { if (b.stmtUrl) return then(b.stmtUrl); busy(x, true); api('deskNoShowLink', { id: b.id }).then(function (r) { busy(x, false); b.stmtUrl = r.url; WK.data = null; then(r.url); }, function (e) { busy(x, false); toast(errText(e)); }); }
    if (q('#k-wns')) q('#k-wns').onclick = function () { nsLink(this, function () { WK.open = b.id; openWaSend('enq'); }); };
    if (q('#k-nspdf')) q('#k-nspdf').onclick = function () { var w = window.open('', '_blank'); nsLink(this, function (u) { if (w) w.location = u; else location.href = u; }); };
    if (q('#k-cxpdf')) { // the cancellation invoice as a PDF file, after the message
      var cxPdf = null, cxNote = function (t) { var n = q('#k-cxmsg'); if (n) { n.textContent = t || ''; n.hidden = !t; } };
      q('#k-cxpdf').onclick = function () {
        pdfStep(this, function () { return cxPdf; }, function () {
          return api('deskNoShowLink', { id: b.id }).then(function (r) { b.stmtUrl = r.url; return api('deskStatementView', { id: String(r.url).split('s=')[1] }); }).then(function (r) {
            var d = r.statement; return NikadiBillPdf.make(d, { base: '', title: 'Cancellation invoice', name: 'Nikadi-Cancellation-invoice-' + d.no + '.pdf', html: function (o) { return NikadiBill.noShowHTML(d, o); } });
          }).then(function (p) { cxPdf = p; });
        }, cxNote, b.guest);
      };
    }
    if (open && mgr() && !b.comp) q('#k-adv').onclick = function () { openAdvance(b, body); };
    if (q('#k-edit')) q('#k-edit').onclick = function () { openBookingForm(b, body); };
    if (q('#k-cancel')) q('#k-cancel').onclick = function () { openCancel(b, body); };
    if (q('#k-cedit')) q('#k-cedit').onclick = function () { openCloseEdit(b, body); };
    if (q('#k-reopen')) q('#k-reopen').onclick = function () { openReopen(b, body); };
    if (q('#k-pay')) q('#k-pay').onclick = function () { openBookingPay(b, body); };
    if (q('#k-ref')) q('#k-ref').onclick = function () { openRefund('booking', b, body); };
    $$('[data-pay]', body).forEach(function (row) { row.onclick = function () { var p = b.payments.filter(function (x) { return x.id === row.dataset.pay; })[0]; if (p) openVoid(p, 'booking', body); }; });
    if (q('#k-in')) q('#k-in').onclick = function () {
      var x = this; busy(x, true);
      api('deskBookingCheckIn', { id: b.id }).then(function (r) { vibrate(); toast(b.guest + ' checked in to room ' + b.rooms.join(', ')); after(sheets.length); void r; },
        function (e) { busy(x, false); toast(errText(e)); });
    };
    if (q('#b-undoin')) q('#b-undoin').onclick = function () { openUndoCheckin({ booking: b.id }, b.guest, b.undoInRooms || b.rooms, true, 2); };
    if (q('#k-ns')) q('#k-ns').onclick = function () {
      var x = this;
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again: no-show, advance kept'; return; }
      busy(x, true);
      api('deskBookingNoShow', { id: b.id }).then(function (r) { toast('Marked as no-show. Rooms are free again.'); drawBooking(body, r.booking); X.cal = null; }, function (e) { busy(x, false); toast(errText(e)); });
    };
  }

  /* new booking or edit (pending: details; confirmed: also dates and rooms) */
  function openBookingForm(b, parentBody) {
    var isNew = !b || !b.id, pre = b || {};
    var body = openSheet(isNew ? 'New booking' : pre.arrived ? 'Guest has arrived' : pre.fromHold ? 'Guest details' : 'Edit booking');
    var t = S.st.today, cin = pre.checkin || t, cout = pre.checkout || addDays(cin, 1);
    var types = ['Any', 'Deluxe Double (King)', 'Deluxe Twin', 'Large Twin'];
    body.innerHTML = (isNew ? '<p class="small">Saved as <b>Pending</b>. It goes on the calendar only after you confirm it (paying guests: after the advance is recorded; free stays: just pick the rooms). <button class="linkbtn" type="button" id="b-hold">Only hold the room instead</button></p>' : pre.fromHold ? '<div class="note gold"><b>On hold for: ' + esc(pre.fromHold) + '</b>Now write the guest’s own name and number.</div>' : '') +
      '<div class="grid2">' + field('Guest name', '<input class="input" id="b-guest" maxlength="80" value="' + esc(pre.guest || '') + '">', true) +
      field('Phone', nkPhoneHtml('b-phone', pre.phone || ''), true) + '</div>' + waConsentHtml(pre.id && !pre.fromHold ? !!pre.waOk : undefined, false, false) +
      field('Email', '<input class="input" id="b-email" type="email" maxlength="80" value="' + esc(pre.email || '') + '">') +
      '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="b-in" value="' + esc(cin) + '">', true) + field('Check-out', '<input class="input" type="date" id="b-out" value="' + esc(cout) + '">', true) + '</div>' +
      '<div class="grid2">' + field('Guests', '<input class="input" id="b-guests" inputmode="numeric" value="' + (pre.guests || 2) + '">', true) +
      (pre.status === 'Confirmed' ? '<div></div>' : field('Rooms needed', '<input class="input" id="b-rooms" inputmode="numeric" value="' + (pre.roomsNeeded || 1) + '">')) + '</div>' +
      '<p class="small" id="b-hint"></p>' +
      (pre.status === 'Confirmed' ? '<div class="field"><span>Room numbers</span><div class="pick" id="b-pick"></div></div>' : field('Room preference', '<select class="input" id="b-type">' + types.map(function (x) { return '<option' + (x === (pre.roomType || 'Any') ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') + '<div id="b-mix"></div><div id="b-split"></div>') +
      '<div class="field"><span>Stay</span>' + seg('bstype', ['Paying guest', 'Free stay'], pre.comp ? 'Free stay' : 'Paying guest') + '</div>' +
      '<div id="b-freew"' + (pre.comp ? '' : ' hidden') + '><div class="field"><span>Whose guest <i>*</i></span>' + seg('bcomp', S.st.compHosts || [], pre.comp || '') + '</div>' +
      field('Reference', '<input class="input" id="b-cref" maxlength="120" value="' + esc(pre.compRef || '') + '" placeholder="e.g. Sent by Prahlad for the festival, temple guest…">') +
      '<p class="small">No charge and no advance: confirming just reserves the room in their name. At check-in it becomes a free stay; water, kits and other items are still counted from stock.</p></div>' +
      '<div id="b-paidw"' + (pre.comp ? ' hidden' : '') + '><div id="b-ratew">' + field('Rate per room per night (₹)', '<input class="input" id="b-rate" inputmode="numeric" value="' + (Math.round(pre.rate || 0) || (pre.roomPick && roomOf(pre.roomPick) ? roomOf(pre.roomPick).rate : 5000)) + '">', true) + '</div><div id="b-trates"></div><div id="b-rnote">' + (pre.rateNote ? '<p class="small">' + esc(pre.rateNote) + '</p>' : '') + '</div>' + discBox(pre) + '</div>' +
      (isNew ? '<div class="field"><span>Booked by</span>' + seg('src', ['Phone', 'WhatsApp', 'Walk-in', 'Website', 'Other'], 'Phone') + '</div>' : '') +
      field('Notes', '<textarea class="input" id="b-notes" rows="2" maxlength="400" placeholder="Arrival time, requests, negotiation…">' + esc(pre.notes || '') + '</textarea>') +
      (rcp() && pre.status === 'Confirmed' && !pre.fromHold ? '<p class="small">Changing the rate or discount of a confirmed booking needs a manager\'s approval.</p>' + field('Reason for the change', '<input class="input" id="b-why" maxlength="200">') : '') +
      '<div class="calc" id="b-calc"></div><div id="b-fest"></div><p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + (isNew ? 'Save booking (pending)' : pre.arrived ? 'Save and check in' : pre.fromHold ? 'Save booking' : 'Save changes') + '</button>';
    if ($('#b-hold', body)) $('#b-hold', body).onclick = function () { var a = $('#b-in', body).value, o = $('#b-out', body).value; closeSheet(); setTimeout(function () { openHold({ checkin: a, checkout: o, rooms: pre.roomPick ? [pre.roomPick] : [], guest: pre.guest }); }, 60); };
    var bFree = function () { return segVal(body, 'bstype') === 'Free stay'; };
    wireSegs(body, function () { $('#b-freew', body).hidden = !bFree(); $('#b-paidw', body).hidden = bFree(); calc(); });
    var picked = (pre.rooms || []).slice();
    if (isNew && pre.roomPick) { var rp = roomOf(pre.roomPick); if (rp) { var sel = $('#b-type', body); sel.value = rp.type === 'Deluxe Double' ? 'Deluxe Double (King)' : rp.type; } }
    /* More rooms than one type has (we have only 2 Deluxe Twin and 2 Large Twin): say so and let them choose the type for the other rooms. */
    var CAPS = typeCaps(), preMix = mixParse(pre.roomType), mixSig = '', type2 = preMix.length > 1 ? preMix[1][1] : '';
    if (preMix.length && $('#b-type', body)) $('#b-type', body).value = RATE_KEY[preMix[0][1]];
    function roomsN() { var g = Number($('#b-guests', body).value.replace(/\D/g, '')) || 0; if (split && !$('#b-pick', body)) return Math.max(1, ROOM_TYPES.reduce(function (a, k) { return a + (cnt[k] || 0); }, 0)); return $('#b-rooms', body) ? Math.max(Number($('#b-rooms', body).value.replace(/\D/g, '')) || 1, Math.ceil(g / 3)) : picked.length || 1; }
    function mixNow() { // → [[count, type], …] or null when one type is enough
      if (split || rowsMode()) { var cm = curMix(); return cm && cm.length > 1 ? cm : null; }
      var sel = $('#b-type', body), k = sel ? typeKey(sel.value) : '', rn = roomsN(); if (!k || rn <= CAPS[k]) return null;
      var others = ROOM_TYPES.filter(function (x) { return x !== k; }), k2 = others.indexOf(type2) >= 0 ? type2 : others[0], k3 = others.filter(function (x) { return x !== k2; })[0];
      var a = CAPS[k], b2 = Math.min(rn - a, CAPS[k2]), c = Math.min(rn - a - b2, CAPS[k3]);
      return [[a, k], [b2, k2], [c, k3]].filter(function (x) { return x[0] > 0; });
    }
    function mixText(m) { return m.map(function (x) { return x[0] + ' ' + x[1]; }).join(' + '); }
    /* ---- Different room types in one booking: how many of each, and a rate for each type ----
       cnt = rooms of each type (pending bookings: typed here; confirmed: from the room numbers picked), tr = rate per room per night for each type.
       A rate fills itself with that type's usual / member price until the desk types its own. */
    var split = !!S.st.typeRates && pre.status !== 'Confirmed', cnt = {}, tr = {}, autoT = {}, rateSig = null, lastQ = null;
    var flat0 = !pre.rates && pre.rate > 0 && !pre.rateAuto && !pre.comp ? Math.round(pre.rate) : 0; // one agreed rate for every room
    ROOM_TYPES.forEach(function (k) { cnt[k] = 0; tr[k] = pre.rates && pre.rates[k] ? pre.rates[k] : flat0; autoT[k] = !tr[k] || (!!pre.rateAuto && !flat0); });
    preMix.forEach(function (x) { cnt[x[1]] = Math.min(x[0], CAPS[x[1]]); });
    if (!preMix.length) { // one type (or "Any", or the room tapped on the calendar): start with that
      var rp0 = pre.roomPick && roomOf(pre.roomPick), k0 = typeKey(rp0 ? rp0.type : pre.roomType) || 'Deluxe Double', left0 = Math.max(1, Number(pre.roomsNeeded) || 1);
      [k0].concat(ROOM_TYPES.filter(function (k) { return k !== k0; })).forEach(function (k) { var put = Math.min(left0, CAPS[k]); cnt[k] = put; left0 -= put; });
    }
    function isPick() { return !!$('#b-pick', body); }
    function curMix() { // [[count, type], …] of this booking when the types are known one by one, else null
      if (isPick()) { var c = {}; picked.forEach(function (n) { var ro = roomOf(n), k = typeKey(ro && ro.type) || 'Deluxe Double'; c[k] = (c[k] || 0) + 1; }); return ROOM_TYPES.filter(function (k) { return c[k]; }).map(function (k) { return [c[k], k]; }); }
      return split ? ROOM_TYPES.filter(function (k) { return cnt[k] > 0; }).map(function (k) { return [cnt[k], k]; }) : null;
    }
    function multi() { var m = S.st.typeRates ? curMix() : null; return m && m.length && (m.length > 1 || rowsMode()) && !bFree() ? m : null; }
    function hideField(sel, on) { var el = $(sel, body), f = el && el.closest('.field'); if (f) f.hidden = on; }
    /* ---- Rooms and rates in one block (easy on a phone): one line per room type with − / + for the number of rooms and its rate beside it ---- */
    function rowsMode() { return !!S.st.typeRates && !isPick(); }
    function syncRows() {
      var box = $('#b-split', body); if (!box || !box.firstChild) return;
      $$('.rr-row', box).forEach(function (row) {
        var k = row.dataset.k, on = cnt[k] > 0, inp = $('.b-tr', row);
        row.classList.toggle('on', on); $('.rr-n', row).textContent = cnt[k] || 0;
        $('[data-d="-1"]', row).disabled = !on; $('[data-d="1"]', row).disabled = cnt[k] >= CAPS[k];
        $('.rr-rate', row).hidden = !on || bFree();
        if (document.activeElement !== inp) inp.value = tr[k] || '';
      });
      var tot = ROOM_TYPES.reduce(function (a, k) { return a + cnt[k]; }, 0);
      $('#b-rrsum', box).textContent = tot ? tot + (tot > 1 ? ' rooms' : ' room') + ' in this booking' : 'Tap + to add a room';
    }
    function drawSplit() {
      var box = $('#b-split', body); if (!box) return;
      if (!rowsMode()) { box.innerHTML = ''; return; }
      hideField('#b-type', true); hideField('#b-rooms', true);
      if (!box.firstChild) {
        box.innerHTML = '<div class="rr"><p class="label">Rooms and rate per night <i>*</i></p>' + ROOM_TYPES.map(function (k) {
          return '<div class="rr-row" data-k="' + esc(k) + '"><div class="rr-name"><b>' + esc(RATE_KEY[k] || k) + '</b><small>we have ' + CAPS[k] + '</small></div>' +
            '<div class="rr-ctl"><button type="button" class="rr-b" data-d="-1" aria-label="One ' + esc(k) + ' room less">−</button><output class="rr-n">0</output><button type="button" class="rr-b" data-d="1" aria-label="One ' + esc(k) + ' room more">+</button></div>' +
            '<label class="rr-rate"><span>₹</span><input class="input b-tr" data-k="' + esc(k) + '" inputmode="numeric" maxlength="6" aria-label="Rate per night for ' + esc(k) + '"></label></div>'; }).join('') +
          '<p class="small" id="b-rrsum"></p><p class="small rr-note" id="b-rrnote"></p></div>';
        box.addEventListener('click', function (e) {
          var x = e.target.closest('.rr-b'); if (!x || x.disabled) return;
          var k = x.closest('.rr-row').dataset.k; cnt[k] = Math.max(0, Math.min(CAPS[k], (cnt[k] || 0) + Number(x.dataset.d)));
          $('#b-rrnote', body).textContent = cnt[k] >= CAPS[k] && Number(x.dataset.d) > 0 ? 'That is all our ' + k + ' rooms (' + CAPS[k] + '). For more rooms, add another type.' : '';
          vibrate(8); syncRows(); calc(); requote();
        });
        $$('.b-tr', box).forEach(function (el) { el.addEventListener('input', function () { tr[el.dataset.k] = Number(el.value.replace(/\D/g, '')) || 0; autoT[el.dataset.k] = false; calc(); }); });
      }
      syncRows();
    }
    /* enough rooms for the guests (3 to a room, as before): add rooms where there is space and say so */
    function fitGuests() {
      if (!rowsMode()) return;
      var g = Number($('#b-guests', body).value.replace(/\D/g, '')) || 0, need = Math.ceil(g / 3), have = ROOM_TYPES.reduce(function (a, k) { return a + cnt[k]; }, 0), added = 0;
      var order = ROOM_TYPES.filter(function (k) { return cnt[k] > 0; }).concat(ROOM_TYPES.filter(function (k) { return !cnt[k]; }));
      order.forEach(function (k) { while (have < need && cnt[k] < CAPS[k]) { cnt[k]++; have++; added++; } });
      if (added) { $('#b-rrnote', body).textContent = g + ' guests need ' + need + ' rooms (3 to a room), so ' + added + (added > 1 ? ' rooms were' : ' room was') + ' added. Change the room types if needed.'; syncRows(); }
    }
    function enterSplit() {}
    function drawRates() { // one rate box for each room type in the booking
      var box = $('#b-trates', body), m = rowsMode() ? null : multi(), sig = m ? mixText(m) : '';
      $('#b-ratew', body).hidden = !!m || rowsMode();
      if (rowsMode()) syncRows();
      if (sig === rateSig) return; rateSig = sig;
      if (!m) { box.innerHTML = ''; return; }
      box.innerHTML = '<p class="label">Rate for each room type (₹ per room per night)</p>' + m.map(function (x) {
        return '<label class="trow"><span>' + x[0] + ' × ' + esc(x[1]) + '</span><input class="input b-tr" data-k="' + esc(x[1]) + '" inputmode="numeric" value="' + (tr[x[1]] || '') + '"></label>'; }).join('') +
        '<p class="small">Each type has its own rate. The total, the advance and the guest\'s message use these exact rates.</p>';
      $$('.b-tr', box).forEach(function (el) { el.addEventListener('input', function () { tr[el.dataset.k] = Number(el.value.replace(/\D/g, '')) || 0; autoT[el.dataset.k] = false; calc(); }); });
      if (lastQ) fillRates(lastQ);
    }
    function fillRates(q) {
      if (!q || !q.byType) return; lastQ = q;
      ROOM_TYPES.forEach(function (k) { if (autoT[k] || !(tr[k] > 0)) { tr[k] = q.byType[k]; var el = $('.b-tr[data-k="' + k + '"]', body); if (el && document.activeElement !== el) el.value = tr[k]; } });
    }
    function drawMix() {
      var box = $('#b-mix', body); if (!box) return;
      if (split) { box.innerHTML = ''; mixSig = ''; return; }
      var m = mixNow(), sig = m ? mixText(m) : '';
      if (sig === mixSig) return; mixSig = sig;
      if (!m) { box.innerHTML = ''; return; }
      var k = m[0][1], rn = roomsN(), extra = rn - CAPS[k], others = ROOM_TYPES.filter(function (x) { return x !== k; }), k2 = m[1] ? m[1][1] : others[0], total = m.reduce(function (a, x) { return a + x[0]; }, 0);
      box.innerHTML = '<div class="note mixnote"><b>We have only ' + CAPS[k] + ' ' + esc(k) + ' rooms.</b>Tell the guest, and choose the room type for the other ' + extra + (extra > 1 ? ' rooms' : ' room') + ':' +
        '<select class="input" id="b-type2">' + others.map(function (o) { return '<option value="' + esc(o) + '"' + (o === k2 ? ' selected' : '') + '>' + esc(o) + ' (we have ' + CAPS[o] + ')</option>'; }).join('') + '</select>' +
        (m[2] ? '<span class="small">Only ' + CAPS[k2] + ' ' + esc(k2) + ' rooms too, so the last ' + m[2][0] + (m[2][0] > 1 ? ' are ' : ' is ') + esc(m[2][1]) + '.</span>' : '') +
        '<span class="mixsum">This booking: <b>' + esc(mixText(m)) + '</b></span>' +
        (total < rn ? '<span class="err">We have only ' + total + ' rooms in all.</span>' : '') + '</div>';
      $('#b-type2', body).onchange = function () { type2 = this.value; mixSig = ''; calc(); requote(); };
    }
    /* the rate fills itself (usual price of these rooms and dates, or the member price for a member's number) until someone types a rate by hand */
    var autoRate = isNew || pre.fromHold ? true : !!pre.rateAuto, quoteT = 0;
    function requote() {
      clearTimeout(quoteT); quoteT = setTimeout(function () {
        var cin = $('#b-in', body).value, cout = $('#b-out', body).value; if (!(nights(cin, cout) > 0) || bFree()) return;
        var m = mixNow(), d = { checkin: cin, checkout: cout, phone: nkPhoneOk(nkPhoneVal('b-phone', body)) || '' };
        if ($('#b-pick', body)) { if (!picked.length) return; d.rooms = picked; } else { var sm = split ? curMix() : null; d.roomType = m ? mixText(m) : sm && sm.length ? (RATE_KEY[sm[0][1]] || sm[0][1]) : $('#b-type', body).value; d.roomsNeeded = roomsN(); }
        api('deskQuote', d).then(function (q) {
          var rt = $('#b-rate', body); if (!rt) return;
          fillRates(q);
          if (rowsMode()) syncRows();
          if (multi()) { calc(); $('#b-rnote', body).innerHTML = q.member ? '<p class="mem-l mem-auto">' + esc(q.member.tier) + ' member: ' + q.member.discount + '% off is already in the rates that fill by themselves.</p>' : ''; return; }
          if (autoRate) { var was = Number(rt.value.replace(/\D/g, '')) || 0; rt.value = q.rate; calc(); if (q.member && was !== q.rate) toast(q.member.tier + ' member price applied: ' + inr(q.rate) + ' a room a night'); }
          $('#b-rnote', body).innerHTML = memLine(q, autoRate) || (m ? '<p class="small">Average of ' + esc(mixText(m)) + '</p>' : '');
        }, function () {});
      }, 300);
    }
    function calc() {
      var n = nights($('#b-in', body).value, $('#b-out', body).value), g = Number($('#b-guests', body).value.replace(/\D/g, '')) || 0;
      var rn = roomsN(); drawMix();
      var bf = $('#b-fest', body); if (bf) bf.innerHTML = festStay($('#b-in', body).value, $('#b-out', body).value) && !bFree() ? FEST_TELL : '';
      drawRates();
      var mm = multi(), rate = Number($('#b-rate', body).value.replace(/\D/g, '')) || 0, tot = mm ? n * mm.reduce(function (a, x) { return a + x[0] * (tr[x[1]] || 0); }, 0) : n * rn * rate;
      var dsc = discRead(body), net = tot - discCut(dsc, tot); /* the 50% is taken after the discount */
      $('#b-hint', body).textContent = g > 3 ? g + ' guests need at least ' + Math.ceil(g / 3) + ' rooms (maximum 3 per room).' : '';
      $('#b-calc', body).innerHTML = n > 0 && bFree() ? n + (n > 1 ? ' nights' : ' night') + ' × ' + rn + (rn > 1 ? ' rooms' : ' room') + ' · <b>free stay</b>, no advance' : n > 0 && rowsMode() && !mm && !bFree() ? '<b>Tap + to add a room</b>' : n > 0 && mm ? mm.map(function (x) { return x[0] + ' × ' + esc(x[1]) + ' × ' + inr(tr[x[1]] || 0); }).join('<br>+ ') + '<br>× ' + n + (n > 1 ? ' nights' : ' night') + ' = <b>' + inr(tot) + '</b>' + discLine(dsc, tot) + '<br>Advance to confirm (50%): <b>' + inr(Math.ceil(net / 2)) + '</b>' : n > 0 ? n + (n > 1 ? ' nights' : ' night') + ' × ' + rn + (rn > 1 ? ' rooms' : ' room') + ' × ' + inr(rate) + ' = <b>' + inr(tot) + '</b>' + discLine(dsc, tot) + '<br>Advance to confirm (50%): <b>' + inr(Math.ceil(net / 2)) + '</b>' : 'Check-out must be after check-in';
    }
    function drawPick() {
      var pk = $('#b-pick', body); if (!pk) return;
      pk.innerHTML = '<span class="small">Checking free rooms…</span>';
      freeRooms($('#b-in', body).value, $('#b-out', body).value, pre.id).then(function (fr) {
        pk.innerHTML = S.st.rooms.map(function (r) { var ok = fr[r.room] === true || picked.indexOf(r.room) >= 0 && fr[r.room] === true;
          return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (picked.indexOf(r.room) >= 0) + '"' + (fr[r.room] === true ? '' : ' disabled title="' + esc(fr[r.room] || '') + '"') + '>' + r.room + '<small>' + esc(r.type.replace('Deluxe ', '')) + '</small></button>'; void ok; }).join('');
        picked = picked.filter(function (n) { return fr[n] === true; });
        pk.onclick = function (e) { var x = e.target.closest('button'); if (!x || x.disabled) return; var n = Number(x.dataset.room), i = picked.indexOf(n); if (i >= 0) picked.splice(i, 1); else picked.push(n); x.setAttribute('aria-pressed', i < 0); calc(); requote(); };
        calc();
      });
    }
    ['#b-in', '#b-out', '#b-guests', '#b-rooms', '#b-rate'].forEach(function (x) { var el = $(x, body); if (el) el.addEventListener('input', calc); });
    ['#b-in', '#b-out'].forEach(function (x) { $(x, body).addEventListener('change', drawPick); });
    $('#b-rate', body).addEventListener('input', function () { autoRate = false; });
    ['#b-in', '#b-out', '#b-guests', '#b-rooms', '#b-type', '#b-phone', '#b-phone-cc'].forEach(function (x) { var el = $(x, body); if (el) { el.addEventListener('change', requote); if (x !== '#b-type') el.addEventListener('input', requote); } });
    if ($('#b-type', body)) $('#b-type', body).addEventListener('change', function () { mixSig = ''; calc(); });
    $('#b-guests', body).addEventListener('change', function () { fitGuests(); calc(); requote(); });
    $$('[data-seg="bstype"] button', body).forEach(function (x) { x.addEventListener('click', function () { setTimeout(function () { syncRows(); calc(); }, 0); }); });
    discWire(body, function () { calc(); });
    drawSplit(); calc(); drawPick(); if (isNew || split || isPick()) requote();
    $('#go', body).onclick = function () {
      var d = { guest: $('#b-guest', body).value, phone: nkPhoneVal('b-phone', body), email: $('#b-email', body).value, checkin: $('#b-in', body).value, checkout: $('#b-out', body).value,
        guests: $('#b-guests', body).value.replace(/\D/g, ''), rate: $('#b-rate', body).value.replace(/\D/g, ''), notes: $('#b-notes', body).value,
        comp: bFree() ? segVal(body, 'bcomp') : '', compRef: bFree() ? $('#b-cref', body).value : '' };
      if (bFree() && !d.comp) { $('#err', body).textContent = 'Pick whose guest this is.'; vibrate(); return; }
      var wok3 = waConsentVal(body, d.phone);
      if (wok3 === undefined) { $('#err', body).textContent = 'Ask the guest: may we message them on WhatsApp about the booking, updates, the bill and a review? Tap Guest agreed or No.'; vibrate(); return; }
      if ((isNew || pre.fromHold) && d.phone && wok3 === false) { $('#err', body).textContent = 'The guest has to agree to WhatsApp messages (booking, updates, bill, review) before we can take the booking. On WhatsApp: they reply YES.'; vibrate(); return; }
      if (wok3 != null) d.waOk = wok3;
      if (bFree()) delete d.rate; else Object.assign(d, discRead(body));
      if ($('#b-rooms', body)) d.roomsNeeded = $('#b-rooms', body).value.replace(/\D/g, '');
      if ($('#b-type', body)) { var mx = mixNow(), sm2 = split ? curMix() : null; d.roomType = mx ? mixText(mx) : sm2 && sm2.length ? (RATE_KEY[sm2[0][1]] || sm2[0][1]) : $('#b-type', body).value; if (split) d.roomsNeeded = roomsN(); }
      if (rowsMode()) {
        var cm2 = curMix() || []; if (!cm2.length) { $('#err', body).textContent = 'Add at least one room: tap + beside the room type.'; vibrate(); return; }
        d.roomType = cm2.length > 1 ? mixText(cm2) : (RATE_KEY[cm2[0][1]] || cm2[0][1]); d.roomsNeeded = roomsN();
      }
      var mm2 = multi();
      if (mm2) {
        var bad = mm2.filter(function (x) { return !(tr[x[1]] > 0); })[0];
        if (bad) { $('#err', body).textContent = 'Enter the rate for ' + bad[1] + '.'; vibrate(); return; }
        d.rates = {}; mm2.forEach(function (x) { d.rates[x[1]] = tr[x[1]]; }); d.rate = '';
      }
      if (pre.status === 'Confirmed') d.rooms = picked;
      if ($('#b-why', body)) d.reason = $('#b-why', body).value;
      if (isNew) { d.source = segVal(body, 'src'); if (pre.roomPick) d.notes = (d.notes ? d.notes + ' · ' : '') + 'Asked for room ' + pre.roomPick; }
      else d.id = pre.id;
      var btn = this; send(false);
      function send(newOk) { if (isNew) d.newOk = newOk; submit(btn, $('#err', body), isNew ? 'deskBookingCreate' : 'deskBookingUpdate', d, function (r) {
        if (r.same) return sameAsk(body, r.same, { again: function () { send(true); }, dates: '#b-in' });
        X.cal = null; X.bookings = null;
        if (pre.arrived) { // from a hold: check in straight away
          return api('deskBookingCheckIn', { id: r.booking.id }).then(function () { vibrate(); toast(r.booking.guest + ' checked in to room ' + r.booking.rooms.join(', ')); after(sheets.length); },
            function (e) { toast('Details saved. ' + errText(e)); closeSheet(); if (parentBody) drawBooking(parentBody, r.booking); refresh(); });
        }
        toast(isNew ? 'Booking saved as pending' : 'Booking updated');
        closeSheet();
        if (parentBody) drawBooking(parentBody, r.booking); else setTimeout(function () { openBooking(r.booking.id); }, 60);
        if (S.tab === 'calendar' || S.tab === 'bookings') loadExtra();
      }); }
    };
  }

  /* which rooms are free for [from, to)?  room -> true | reason text */
  function freeRooms(from, to, skipBooking) {
    if (!from || !to || nights(from, to) <= 0) return Promise.resolve({});
    return api('deskCalendar', { from: from, days: Math.min(62, nights(from, to)) }).then(function (c) {
      var out = {};
      c.rooms.forEach(function (r) {
        var hit = c.bars.filter(function (b) { return b.room === r.room && b.kind !== 'past' && b.id !== skipBooking && b.from < to && from < b.to; })[0];
        out[r.room] = hit ? (hit.kind === 'booked' ? 'Booked: ' : 'Staying: ') + hit.guest + ' ' + dShort(hit.from) + '–' + dShort(hit.to) : true;
      });
      return out;
    }, function () { var o = {}; S.st.rooms.forEach(function (r) { o[r.room] = true; }); return o; });
  }

  function openConfirm(b, parentBody) {
    var body = openSheet('Confirm booking', 'arr');
    var want = b.roomsNeeded, pref = String(b.roomType || 'Any').toLowerCase();
    body.innerHTML = '<div class="note"><b>' + esc(b.guest) + ' · ' + esc(dShort(b.checkin)) + ' to ' + esc(dShort(b.checkout)) + '</b>' + b.guests + ' guests · ' + want + (want > 1 ? ' rooms' : ' room') + ' · ' + esc(b.roomType) + '</div>' +
      '<div class="field"><span class="label">1 · Choose ' + want + (want > 1 ? ' rooms' : ' room') + ' (free on these dates)</span><div class="pick" id="c-pick"><span class="small">Checking free rooms…</span></div></div>' +
      (b.comp ? '<div class="note comp-note"><b>Free stay · ' + esc(b.comp) + '</b>' + (b.compRef ? esc(b.compRef) : 'No charge') + ' · no advance needed</div><div hidden>' : '') +
      '<div id="c-ratew">' + field('Rate per room per night (₹)', '<input class="input" id="c-rate" inputmode="numeric" value="' + Math.round(b.rate) + '">') + '</div><div id="c-split"></div><p class="small" id="c-rnote">' + esc(b.rateNote || '') + '</p>' +
      '<div class="calc" id="c-calc"></div>' +
      '<p class="label">2 · Money received</p>' +
      field('Amount received (₹)', '<input class="input" id="c-amt" inputmode="numeric" value="' + b.advanceDue + '">', true) +
      '<div class="field"><span>Received by</span>' + paySeg('UPI') + '</div>' + refField('c-ref') +
      (!b.comp && festStay(b.checkin, b.checkout) ? FEST_TELL : '') + '<div class="policy"><b>Cancellation policy</b>' + esc(S.st.policy.text) + '</div>' + (b.comp ? '</div>' : '') +
      '<p class="err" id="err" role="alert"></p><div id="c-warn"></div><button class="btn btn-gold big-cta" id="go" type="button">' + (b.comp ? 'Reserve the rooms: confirm' : 'Money received: confirm booking') + '</button>' +
      '<p class="small">Saved with your name (' + esc(S.me.name) + ') and the time. The rooms are then blocked on the calendar.</p>';
    wireSegs(body); wirePay(body, '#c-amt');
    if (b.said) { $('#c-ref', body).value = b.said.ref; $('#c-amt', body).value = b.said.amount; $$('[data-seg="method"] button', body).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === b.said.method); }); }
    var picked = [];
    /* rooms of different types: each type at its own rate (the booking's own rates, or the usual / member price of each type) */
    var cq = null, cFlat = false;
    function cSplit() {
      if (b.comp || cFlat || !cq || !cq.byType || !(cq.rates || cq.auto)) return null;
      var c = {}; picked.forEach(function (n) { var ro = roomOf(n), k = typeKey(ro && ro.type) || 'Deluxe Double'; c[k] = (c[k] || 0) + 1; });
      var ks = ROOM_TYPES.filter(function (k) { return c[k]; }); if (ks.length < 2) return null;
      return ks.map(function (k) { return { n: c[k], type: k, rate: (cq.rates && cq.rates[k]) || cq.byType[k] }; });
    }
    function total() { var sp = cSplit(), gr = sp ? b.nights * sp.reduce(function (a, x) { return a + x.n * x.rate; }, 0) : b.nights * Math.max(picked.length, 1) * (Number($('#c-rate', body).value.replace(/\D/g, '')) || 0); return gr - discCut(b, gr); }
    function drawCSplit() {
      var sp = cSplit(), box = $('#c-split', body); $('#c-ratew', body).hidden = !!sp;
      box.innerHTML = sp ? '<div class="note"><b>Each room type at its own rate</b>' + sp.map(function (x) { return x.n + ' × ' + esc(x.type) + ' · ' + inr(x.rate) + ' per room per night'; }).join('<br>') +
        '<br><button class="btn btn-quiet" type="button" id="c-flat">Use one rate for all rooms instead</button><span class="small"> To change a type\'s rate, use Edit on the booking.</span></div>' : '';
      if (sp) $('#c-flat', body).onclick = function () { cFlat = true; cAuto = false; calc(); };
    }
    function calc() { drawCSplit(); var tt = total(); $('#c-calc', body).innerHTML = 'Total ' + inr(tt) + ' · advance needed (50%) <b>' + inr(Math.ceil(tt / 2)) + '</b>'; $('#c-warn', body).innerHTML = ''; $('#go', body).dataset.sure = ''; }
    /* the rate follows the rooms picked (twin and double cost differently), until someone types a rate by hand */
    var cAuto = !b.comp, cAmt = !b.advanceSet && !b.said, cT = 0;
    $('#c-rate', body).addEventListener('input', function () { cAuto = false; calc(); });
    $('#c-amt', body).addEventListener('input', function () { cAmt = false; });
    function cQuote() {
      clearTimeout(cT); if (!cAuto || !picked.length) return;
      cT = setTimeout(function () { var ask = picked.slice(); api('deskQuote', { id: b.id, rooms: ask }).then(function (q) {
        if (!cAuto || !$('#c-rate', body) || ask.join() !== picked.join()) return;
        cq = q; $('#c-rate', body).value = Math.round(q.rate); $('#c-rnote', body).textContent = q.note || ''; calc();
        if (cAmt) $('#c-amt', body).value = Math.ceil(total() / 2);
      }, function () {}); }, 250);
    }
    freeRooms(b.checkin, b.checkout, b.id).then(function (fr) {
      var pk = $('#c-pick', body);
      var free = S.st.rooms.filter(function (r) { return fr[r.room] === true; });
      var match = free.filter(function (r) { return pref === 'any' || pref.indexOf(r.type.toLowerCase().replace('deluxe double', 'deluxe double')) >= 0 || (pref.indexOf('king') >= 0 && r.type === 'Deluxe Double'); });
      picked = (match.length >= want ? match : free).slice(0, want).map(function (r) { return r.room; });
      var wantMix = mixParse(b.roomType); // "2 Deluxe Twin + 3 Deluxe Double": pick free rooms of each type
      if (wantMix.length) { picked = []; wantMix.forEach(function (x) { free.filter(function (r) { return typeKey(r.type) === x[1]; }).slice(0, x[0]).forEach(function (r) { picked.push(r.room); }); });
        free.forEach(function (r) { if (picked.length < want && picked.indexOf(r.room) < 0) picked.push(r.room); }); }
      pk.innerHTML = S.st.rooms.map(function (r) { return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (picked.indexOf(r.room) >= 0) + '"' + (fr[r.room] === true ? '' : ' disabled title="' + esc(fr[r.room] || '') + '"') + '>' + r.room + '<small>' + esc(r.type.replace('Deluxe ', '')) + '</small></button>'; }).join('') +
        (free.length < want ? '<p class="err" style="grid-column:1/-1">Only ' + free.length + ' free on these dates.</p>' : '');
      pk.onclick = function (e) { var x = e.target.closest('button'); if (!x || x.disabled) return; var n = Number(x.dataset.room), i = picked.indexOf(n); if (i >= 0) picked.splice(i, 1); else picked.push(n); x.setAttribute('aria-pressed', i < 0); calc(); cQuote(); };
      calc(); cQuote();
    });
    $('#go', body).onclick = function () {
      var btn = this, amt = Number($('#c-amt', body).value.replace(/\D/g, '')) || 0, need = Math.ceil(total() / 2);
      if (!b.comp && amt > 0 && amt < need && !btn.dataset.sure) {
        btn.dataset.sure = 1;
        $('#c-warn', body).innerHTML = '<div class="conf">' + inr(amt) + ' is less than the 50% advance (' + inr(need) + '). Tap the button again to confirm: the advance for this booking will be set to ' + inr(amt) + '.</div>';
        return;
      }
      submit(btn, $('#err', body), 'deskBookingConfirm', { id: b.id, rooms: picked, rate: b.comp || cSplit() ? '' : $('#c-rate', body).value.replace(/\D/g, ''), amount: $('#c-amt', body).value.replace(/\D/g, ''), method: payArgs(body, '#c-ref').method, split: payArgs(body, '#c-ref').split, ref: $('#c-ref', body).value, refSure: refSure(btn, $('#c-ref', body).value) },
        function (r) { vibrate(); toast((b.comp ? 'Reserved for ' + b.guest : 'Confirmed') + ' · room ' + r.booking.rooms.join(', ') + ' blocked'); X.cal = null; X.bookings = null; closeSheet(); drawBooking(parentBody, r.booking); refresh(); });
    };
  }

  function openAdvance(b, parentBody) {
    var body = openSheet('Advance for this booking'), half = Math.ceil(b.total / 2);
    body.innerHTML = '<div class="calc">Total ' + inr(b.total) + ' · usual 50% advance <b>' + inr(half) + '</b> · received so far <b>' + inr(b.advancePaid - b.refunded) + '</b></div>' +
      field('Advance this guest pays (₹)', '<input class="input" id="a-amt" inputmode="numeric" value="' + b.advanceDue + '">', true) +
      '<div class="btns"><button class="btn btn-quiet" type="button" id="a-half">Use 50% (' + inr(half) + ')</button><button class="btn btn-quiet" type="button" id="a-paid">Use amount received (' + inr(b.advancePaid - b.refunded) + ')</button></div>' +
      '<p class="small">Some guests pay less than 50%. Set the amount you agreed here: the booking then shows it as the advance, and the rest is collected at check-in.</p>' +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save advance</button>';
    $('#a-half', body).onclick = function () { $('#a-amt', body).value = half; };
    $('#a-paid', body).onclick = function () { $('#a-amt', body).value = b.advancePaid - b.refunded; };
    $('#go', body).onclick = function () {
      var v = Number($('#a-amt', body).value.replace(/\D/g, '')) || 0;
      submit(this, $('#err', body), 'deskBookingAdvance', { id: b.id, amount: v === half ? 0 : v }, function (r) { toast('Advance set to ' + inr(r.booking.advanceDue)); closeSheet(); drawBooking(parentBody, r.booking); X.bookings = null; });
    };
  }

  function openBookingPay(b, parentBody) {
    var body = openSheet('Add payment');
    body.innerHTML = '<div class="calc">Balance at check-in: <b>' + inr(Math.max(0, b.total - b.advancePaid)) + '</b></div>' +
      field('Amount (₹)', '<input class="input" id="f-amt" inputmode="numeric">', true) + '<div class="field"><span>Paid by</span>' + paySeg('UPI') + '</div>' + refField('f-ref') +
      field('Note', '<input class="input" id="f-note" maxlength="120">') + '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save payment</button>';
    wireSegs(body); wirePay(body, '#f-amt');
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskBookingPay', { id: b.id, amount: $('#f-amt', body).value.replace(/\D/g, ''), method: payArgs(body, '#f-ref').method, split: payArgs(body, '#f-ref').split, ref: $('#f-ref', body).value, refSure: refSure(this, $('#f-ref', body).value), note: $('#f-note', body).value },
        function (r) { toast('Payment saved'); closeSheet(); drawBooking(parentBody, r.booking); });
    };
  }

  /* who cancelled: used when cancelling and when correcting it later */
  var CLOSE_K = { guest: 'Guest cancelled', noshow: 'Guest did not come', house: 'We cancelled', nopay: 'Advance not received' };
  function closeKey(label) { return Object.keys(CLOSE_K).filter(function (k) { return CLOSE_K[k] === label; })[0] || ''; }
  function openCloseEdit(b, parentBody) {
    var body = openSheet('Change the cancellation', 'dirty'), t = S.st.today, held = Math.max(0, b.advancePaid - b.refunded), day0 = String(b.closedAt || t).slice(0, 10);
    var ks = ['guest'].concat(b.wasConfirmed && b.checkin <= t ? ['noshow'] : [], ['house'], b.wasConfirmed ? [] : ['nopay']); if (ks.indexOf(b.closeKind) < 0) ks.push(b.closeKind);
    body.innerHTML = '<div class="note"><b>' + esc(b.guest) + ' · ' + esc(dShort(b.checkin)) + ' to ' + esc(dShort(b.checkout)) + '</b>Now: ' + esc(CLOSE_K[b.closeKind] || b.status) + (b.advancePaid > 0 ? ' · advance ' + inr(b.advancePaid) + (b.refunded > 0 ? ', refunded ' + inr(b.refunded) : '') : '') + '</div>' +
      '<div class="field"><span>What happened</span>' + seg('ck', ks.map(function (k) { return CLOSE_K[k]; }), CLOSE_K[b.closeKind]) + '</div>' +
      field('Date it was cancelled', '<input class="input" type="date" id="x-date" max="' + t + '" value="' + day0 + '">') +
      field('Reason (for us, the guest does not see it)', '<input class="input" id="x-why" maxlength="160" value="' + esc(b.closeWhy || '') + '" placeholder="e.g. Train cancelled, room repair">') +
      '<div id="x-tell"></div>' + (rcp() && b.advancePaid > 0 ? '<div class="note gold"><b>Needs approval</b>Money is recorded on this booking, so the change is sent to the manager. Please write the reason.</div>' : '') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save the change</button>';
    function tell() {
      var k = closeKey(segVal(body, 'ck')), d = $('#x-date', body).value || day0, n = nights(d, b.checkin), x = '';
      if (b.advancePaid > 0) {
        if (k === 'house') x = '<div class="note ' + (held > 0 ? 'bad' : 'ok') + '"><b>We cancelled: full refund</b>The invoice says we cancelled and that the whole advance goes back. ' + (held > 0 ? inr(held) + ' is still with us: after saving, tap “Refund money” and record it.' : 'Everything is refunded already.') + '</div>';
        else if (k === 'noshow') x = '<div class="note"><b>Guest did not come</b>The invoice says no-show' + (held > 0 ? ' and that ' + inr(held) + ' is not refundable.' : ', and that the advance was refunded.') + '</div>';
        else x = '<div class="note"><b>' + esc(CLOSE_K[k] || '') + (n >= 0 ? ' · ' + n + (n === 1 ? ' day' : ' days') + ' before check-in' : '') + '</b>' + (held <= 0 ? 'The invoice says the advance was refunded in full.' : b.festNoRefund ? 'Festival months: the invoice says ' + inr(held) + ' is not refundable.' : n >= 3 ? 'With this date the policy gives the full advance back. ' + inr(held) + ' is still with us: record the refund with “Refund money”.' : 'Less than 3 days before check-in: the invoice says ' + inr(held) + ' is not refundable.') + '</div>';
      }
      $('#x-tell', body).innerHTML = x;
    }
    wireSegs(body, tell); $('#x-date', body).onchange = tell; tell();
    $('#go', body).onclick = function () {
      submit(this, $('#err', body), 'deskBookingCloseEdit', { id: b.id, kind: closeKey(segVal(body, 'ck')), date: $('#x-date', body).value, reason: $('#x-why', body).value }, function (r) { toast('Cancellation updated' + (r.booking.stmt ? '. The invoice is updated too' : '')); X.cal = null; X.bookings = null; WK.data = null; closeSheet(); drawBooking(parentBody, r.booking); refresh(); });
    };
  }
  function openReopen(b, parentBody) {
    var body = openSheet('Reverse the cancellation', 'arr'), refs = b.payments.filter(function (p) { return p.amount < 0; }), want = Math.max(1, b.roomsNeeded), picked = [], fr = null, undo = {};
    body.innerHTML = '<div class="note"><b>' + esc(b.guest) + ' · ' + esc(dShort(b.checkin)) + ' to ' + esc(dShort(b.checkout)) + '</b>' + b.guests + ' guests · ' + want + (want > 1 ? ' rooms' : ' room') + '</div>' +
      refs.map(function (p) { return '<div class="field"><span>Refund of ' + inr(-p.amount) + ' (' + esc(p.method) + ', ' + esc(tShort(p.at)) + ')</span>' + seg('rf-' + p.id, ['Sent to the guest', 'Not sent: remove it'], 'Sent to the guest') + '</div>'; }).join('') +
      '<div id="r-tell"></div><div class="field" id="r-rooms"><span class="label">Rooms (free on these dates)</span><div class="pick" id="c-pick"><span class="small">Checking free rooms…</span></div></div>' +
      field('Reason', '<input class="input" id="x-why" maxlength="160" placeholder="e.g. Guest is coming after all">') + (rcp() && b.wasConfirmed ? '<div class="note gold"><b>Needs approval</b>This is sent to the manager. The booking opens again when they approve it.</div>' : '') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Open the booking again</button>';
    function calc() {
      var back = 0; undo = {}; refs.forEach(function (p) { if (/^Not/.test(segVal(body, 'rf-' + p.id))) { undo[p.id] = 1; back -= p.amount; } });
      var held = Math.max(0, b.advancePaid - b.refunded + back), conf = b.wasConfirmed && (b.comp || held > 0);
      $('#r-rooms', body).hidden = !conf;
      $('#r-tell', body).innerHTML = conf ? '<div class="note ok"><b>It becomes Confirmed again</b>' + (b.comp ? 'Free stay: the rooms are blocked again.' : 'Advance with us: ' + inr(held) + '. Balance at check-in: ' + inr(Math.max(0, b.total - held)) + '. The rooms are blocked again, and the guest’s link shows the booking confirmation instead of the cancellation invoice.') + '</div>'
        : '<div class="note gold"><b>It becomes Pending</b>No advance is with us, so no room is held yet. Take the advance and confirm it as usual.</div>';
      return conf;
    }
    wireSegs(body, calc); var go = $('#go', body); calc();
    if (b.wasConfirmed) freeRooms(b.checkin, b.checkout, b.id).then(function (x) {
      fr = x; picked = b.rooms.filter(function (n) { return fr[n] === true; }); var pk = $('#c-pick', body), gone = b.rooms.filter(function (n) { return fr[n] !== true; });
      pk.innerHTML = S.st.rooms.map(function (r) { return '<button type="button" data-room="' + r.room + '" aria-pressed="' + (picked.indexOf(r.room) >= 0) + '"' + (fr[r.room] === true ? '' : ' disabled title="' + esc(fr[r.room] || '') + '"') + '>' + r.room + '<small>' + esc(r.type.replace('Deluxe ', '')) + '</small></button>'; }).join('') +
        (gone.length ? '<p class="err" style="grid-column:1/-1">Room ' + gone.join(', ') + (gone.length > 1 ? ' are' : ' is') + ' taken by another guest now. Choose ' + (want > 1 ? want + ' free rooms.' : 'a free room.') + ' The agreed rate stays the same.</p>' : '');
      pk.onclick = function (e) { var x = e.target.closest('button'); if (!x || x.disabled) return; var n = Number(x.dataset.room), i = picked.indexOf(n); if (i >= 0) picked.splice(i, 1); else picked.push(n); x.setAttribute('aria-pressed', i < 0); };
    }, function (e) { $('#c-pick', body).innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
    go.onclick = function () {
      var conf = calc();
      if (conf && picked.length !== want) { $('#err', body).textContent = 'Choose ' + want + (want > 1 ? ' rooms.' : ' room.'); return; }
      submit(this, $('#err', body), 'deskBookingReopen', { id: b.id, undo: Object.keys(undo), rooms: conf ? picked : [], reason: $('#x-why', body).value }, function (r) { vibrate(); toast(r.booking.status === 'Confirmed' ? 'Booking is confirmed again: room ' + r.booking.rooms.join(', ') : 'Booking is open again, waiting for the advance'); X.cal = null; X.bookings = null; WK.data = null; closeSheet(); drawBooking(parentBody, r.booking); refresh(); });
    };
  }

  function openCancel(b, parentBody) {
    var body = openSheet('Cancel booking', 'dirty');
    var paid = b.advancePaid - b.refunded, refund = b.refundable || 0, days = b.daysBefore;
    var outcome = b.status === 'Pending' ? '<div class="note"><b>Not confirmed</b>No advance was recorded, so there is nothing to refund. The booking will be closed.</div>'
      : b.festNoRefund ? '<div class="note bad fest-note"><b>No refund · NON-REFUNDABLE ADVANCE (festival months)</b>This stay is between 24 December and 31 March, so the advance of ' + inr(paid) + ' is kept whenever the booking is cancelled. It cannot be moved to another date.' + (owner() ? ' Only you, the owner, can give back a different amount below.' : '') + '</div>'
      : refund > 0 ? '<div class="note ok"><b>Full refund: ' + inr(refund) + '</b>Cancelled ' + days + ' days before check-in (3 or more days), so the full advance is refunded.' + (b.festOld ? ' This is a festival-month stay, but the advance was recorded before 30 Nov 2026, so the old 3-day rule applies to it.' : '') + '</div>'
      : '<div class="note bad"><b>No refund</b>' + (days < 0 ? 'The check-in date has passed.' : days === 0 ? 'Cancelled on the day of arrival.' : 'Cancelled ' + days + (days === 1 ? ' day' : ' days') + ' before check-in (less than 3).') + ' The advance of ' + inr(paid) + ' is kept, as per the policy. It cannot be moved to another date.</div>';
    var kinds = S.st.cancelEdit ? (b.status === 'Pending' ? (b.cancelAsk ? ['guest', 'house', 'nopay'] : b.said ? ['house', 'guest', 'nopay'] : ['nopay', 'guest', 'house']) : ['guest', 'house']) : [];
    var YES = 'Yes, it came', NO = 'No, not found';
    body.innerHTML = (b.said ? '<div class="field"><span>Did the ' + inr(b.said.amount) + ' (ref ' + esc(b.said.ref) + ') reach the account?</span>' + seg('came', [YES, NO], '') + '</div>' : '') +
      '<div id="x-ckw">' + (kinds.length ? '<div class="field"><span>Who cancelled</span>' + seg('ck', kinds.map(function (k) { return CLOSE_K[k]; }), CLOSE_K[kinds[0]]) + '</div>' : '') + '</div><div id="x-out">' + outcome + '</div>' +
      (kinds.length && b.status === 'Confirmed' && paid > 0 ? '<div class="field" id="x-later" hidden><span>Refund of ' + inr(paid) + '</span>' + seg('later', ['Send it now', 'I will send it later'], 'Send it now') + '</div>' : '') +
      (b.status === 'Confirmed' && (refund > 0 || owner() || (kinds.length && paid > 0)) ? (owner() ? field('Refund amount (₹)' + (refund > 0 ? '' : ' (owner can change)'), '<input class="input" id="x-amt" inputmode="numeric" value="' + refund + '">') : '') +
        '<div id="x-how"' + (refund > 0 ? '' : ' hidden') + '><div class="field"><span>Refunded by</span>' + seg('method', S.st.methods, 'UPI') + '</div>' + refField('x-ref') + '</div>' : '') +
      field('Reason', '<input class="input" id="x-why" maxlength="160" placeholder="e.g. Guest changed plans">') +
      '<div class="policy"><b>Cancellation policy</b>' + esc(S.st.policy.text) + '</div>' +
      (rcp() && b.status === 'Confirmed' ? '<div class="note gold"><b>Needs approval</b>This booking has money recorded, so the cancellation is sent to the manager. It is cancelled when they approve it.</div>' : '') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-danger big-cta" id="go" type="button">' + (rcp() && b.status === 'Confirmed' ? 'Send cancellation for approval' : 'Cancel this booking') + '</button>';
    var amtEl = $('#x-amt', body), lat = $('#x-later', body), kWas = '';
    function ckind() { return closeKey(segVal(body, 'ck')); }
    function isLater() { return ckind() === 'house' && !!lat && /later/.test(segVal(body, 'later')); }
    /* we cancel = the whole advance goes back; guest cancels = the policy decides */
    function came() { return b.said ? segVal(body, 'came') : ''; }
    function kindSet() {
      if (b.said) { var yes = came() === YES; $('#x-ckw', body).hidden = yes; if (yes) { $('#x-out', body).innerHTML = '<div class="note ok"><b>We give back ' + inr(b.said.amount) + '</b>The payment is recorded and shows as money still to refund. After this, send the ready WhatsApp message: it asks the guest for their UPI QR code. When the money is sent, tap “Refund money” on this booking.</div>'; return; } }
      var k = ckind(), house = k === 'house' && b.status === 'Confirmed'; if (!kinds.length) return;
      if (lat) lat.hidden = !house;
      $('#x-out', body).innerHTML = house && paid > 0 ? '<div class="note ok"><b>We cancel: full refund ' + inr(paid) + '</b>The guest did not cancel, so the policy does not apply and the whole advance goes back. The invoice and the message say so, with an apology.</div>' : outcome;
      if (amtEl && k !== kWas) amtEl.value = house ? paid : refund; kWas = k;
      if (amtEl) amtEl.closest('.field').hidden = isLater();
      if ($('#x-how', body)) $('#x-how', body).hidden = isLater() || !(amtEl ? Number(amtEl.value.replace(/\D/g, '')) > 0 : (house ? paid : refund) > 0);
    }
    wireSegs(body, kindSet); kindSet();
    if (amtEl) amtEl.addEventListener('input', function () { $('#x-how', body).hidden = isLater() || !(Number(amtEl.value.replace(/\D/g, '')) > 0); });
    $('#go', body).onclick = function () {
      var x = this;
      if (b.said && !came()) { $('#err', body).textContent = 'First choose if the money reached the account.'; return; }
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again to confirm'; return; }
      var d = { id: b.id, reason: $('#x-why', body).value };
      if (b.said && came() === YES) { d.paidIn = true; d.refSure = refSure(x, b.said.ref); }
      if (kinds.length) d.kind = ckind(); if (isLater()) d.later = true;
      if (amtEl && !isLater()) d.refund = amtEl.value.replace(/\D/g, '');
      if ($('#x-how', body)) { d.method = segVal(body, 'method'); d.ref = $('#x-ref', body).value; }
      submit(x, $('#err', body), 'deskBookingCancel', d, function (r) { toast('Booking cancelled'); X.cal = null; X.bookings = null; closeSheet(); drawBooking(parentBody, r.booking); refresh(); });
    };
  }

  /* ---------- Refunds and corrections ---------- */
  function openRefund(kind, o, parentBody, preset) {
    var max = kind === 'stay' ? o.paid : o.advancePaid - o.refunded;
    var body = openSheet(kind === 'stay' ? 'Refund · Room ' + o.room : 'Refund advance');
    body.innerHTML = '<div class="calc">' + (kind === 'stay' ? 'Paid on this bill: <b>' + inr(o.paid) + '</b>' + (o.balance < 0 ? ' · guest overpaid by <b>' + inr(-o.balance) + '</b>' : '') : 'Advance held: <b>' + inr(max) + '</b>') + '</div>' +
      approvalNote() +
      field('Amount to give back (₹)', '<input class="input" id="r-amt" inputmode="numeric" value="' + (preset || (o.balance < 0 ? -o.balance : '')) + '">', true) +
      '<div class="field"><span>Paid back by</span>' + seg('method', S.st.methods, 'Cash') + '</div>' + refField('r-ref') +
      reasonField('r-why', 'e.g. Extra mattress cancelled, guest overpaid') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">' + goLabel('Record refund') + '</button>' +
      '<p class="small">The refund is saved with your name and appears on the bill and in the Payments tab of the sheet.</p>';
    wireSegs(body);
    $('#go', body).onclick = function () {
      var amt = Number($('#r-amt', body).value.replace(/\D/g, '')) || 0;
      if (amt > max) { $('#err', body).textContent = 'That is more than ' + inr(max) + '.'; return; }
      submit(this, $('#err', body), kind === 'stay' ? 'deskRefund' : 'deskBookingRefund', { id: o.id, amount: String(amt), method: segVal(body, 'method'), ref: $('#r-ref', body).value, reason: $('#r-why', body).value },
        function (r) { toast('Refund recorded'); closeSheet(); if (parentBody) { if (r.stay) drawStay(parentBody, r.stay); else drawBooking(parentBody, r.booking); } else refresh(); });
    };
  }

  /* Edit a payment: amount, cash / UPI / both, transaction no.; or cancel a wrong entry */
  function openVoid(p, kind, parentBody) {
    var body = openSheet('Edit payment'), known = S.st.methods.indexOf(p.method) >= 0;
    body.innerHTML = '<div class="bill"><div class="bl ' + (p.amount < 0 ? 'refund' : 'paid') + '"><span class="t">' + (p.amount < 0 ? 'Refund · ' : 'Payment · ') + esc(p.method) + '</span><span class="d">' + esc(tShort(p.at)) + ' · ' + esc(p.by) + (p.ref ? ' · Ref ' + esc(p.ref) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</span><span class="a">' + inr(Math.abs(p.amount)) + '</span></div></div>' +
      field('Amount (₹)', '<input class="input" id="v-amt" inputmode="numeric" value="' + Math.abs(p.amount) + '">') +
      '<div class="field"><span>' + (p.amount < 0 ? 'Paid back by' : 'Paid by') + '</span>' + paySeg(known ? p.method : 'UPI') + '</div>' +
      field('Transaction / reference no. (UPI, card or bank)', '<input class="input" id="v-ref" maxlength="40" value="' + esc(p.ref || '') + '">') +
      '<div id="v-whyw" hidden>' + approvalNote() + reasonField('v-why2', 'e.g. ₹1,500 was cash and ₹2,000 UPI') + '</div>' +
      '<p class="err" id="aerr" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="samt">Save</button><p class="small">The old entry stays in the record as corrected.</p>' +
      '<details class="billx"><summary>Entered by mistake? Cancel the whole entry</summary>' +
      '<p class="small">Only if the whole entry is wrong, for example entered twice.</p>' + reasonField('v-why', 'e.g. Entered twice by mistake') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-danger big-cta" id="go" type="button">' + goLabel('Cancel this entry') + '</button></details>';
    function done(msg) { return function (r) { toast(msg); closeSheet(); if (r.stay) drawStay(parentBody, r.stay); else if (r.booking) drawBooking(parentBody, r.booking); }; }
    function args() { var a = payArgs(body, '#v-ref'), amt = Number($('#v-amt', body).value.replace(/\D/g, '')) || 0; return a.split || [{ method: a.method, amount: amt, ref: a.method === 'Cash' ? '' : a.ref.trim() }]; }
    function money() { var L = args(); return L.length > 1 || L[0].amount !== Math.abs(p.amount) || L[0].method !== p.method; } // more than the transaction no. changed
    function look() { var m = money(); $('#v-whyw', body).hidden = !m; $('#samt', body).textContent = m ? goLabel('Save the change') : 'Save transaction no.'; }
    wireSegs(body); wirePay(body, '#v-amt'); $('[data-seg="method"]', body).addEventListener('click', look); $('#v-amt', body).addEventListener('input', look); look();
    $('#samt', body).onclick = function () {
      if (!money()) return submit(this, $('#aerr', body), 'deskPaymentRef', { id: p.id, ref: $('#v-ref', body).value.trim() }, done('Transaction number saved'));
      submit(this, $('#aerr', body), 'deskPayEdit', { id: p.id, split: args(), reason: $('#v-why2', body).value }, done('Payment updated'));
    };
    $('#go', body).onclick = function () {
      var x = this;
      if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Tap again to confirm'; return; }
      submit(x, $('#err', body), 'deskVoidPayment', { id: p.id, reason: $('#v-why', body).value }, function (r) {
        toast('Entry cancelled'); closeSheet(); if (r.stay) drawStay(parentBody, r.stay); else if (r.booking) drawBooking(parentBody, r.booking); });
    };
    void kind;
  }

  /* ---------- Approvals (managers) / My requests (reception) ---------- */
  var TYPE_LABEL = { editCharge: 'Bill item', refund: 'Refund', voidPayment: 'Payment correction', payEdit: 'Payment change', payAmount: 'Payment amount change', updateStay: 'Rate change', bookingUpdate: 'Rate change', bookingCancel: 'Cancellation', bookingCloseEdit: 'Cancellation changed', bookingReopen: 'Cancellation reversed', bookingRefund: 'Refund', undoCheckout: 'Reverse check-out', undoCheckin: 'Reverse check-in', shift: 'Room shift price' };
  var REQ = null;
  function viewApprovals(v) {
    var title = approver() ? 'Approvals' : 'My requests';
    if (!REQ) { v.innerHTML = '<div><p class="kicker">Money changes</p><h1>' + title + '</h1></div><div class="loading">Loading…</div>'; loadReq(); return; }
    function card(r, live) {
      return '<article class="req' + (live ? ' live' : '') + '"><header><span class="st-pill s-' + (r.status === 'Pending' ? 'pend' : r.status === 'Approved' ? 'conf' : 'canc') + '">' + esc(r.status) + '</span>' +
        '<span class="req-type">' + esc(TYPE_LABEL[r.type] || r.type) + '</span><time>' + esc(tShort(r.at)) + '</time></header>' +
        '<p class="req-what">' + esc(r.summary) + '</p><p class="req-why"><b>' + esc(r.by) + ':</b> “' + esc(r.reason) + '”</p>' +
        (r.status !== 'Pending' ? '<p class="small">' + esc(r.status) + ' by ' + esc(r.decidedBy) + ' · ' + esc(tShort(r.decidedAt)) + (r.decisionNote ? ' · ' + esc(r.decisionNote) : '') + '</p>' : '') +
        (live ? '<div class="req-act"><input class="input" placeholder="Note (optional)" maxlength="200" data-note="' + esc(r.id) + '"><button class="btn btn-ok" type="button" data-ok="' + esc(r.id) + '">Approve</button><button class="btn btn-danger" type="button" data-no="' + esc(r.id) + '">Reject</button></div><p class="err" data-err="' + esc(r.id) + '"></p>' : '') +
        '</article>';
    }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Money changes</p><h1>' + title + '</h1></div><button class="refresh" id="rf" type="button">Refresh</button></div>' +
      (approver() ? '<p class="sub">Receptionists cannot change money that is already recorded or reverse a check-out. Their requests wait here. When you approve, the change is made at once and saved with both names.</p>'
        : '<p class="sub">Changes to recorded money (refunds, removing paid items, rate changes, corrections) are sent to the manager. You see their decision here.</p>') +
      '<div class="sec-h"><h2>Waiting</h2><span class="small">' + REQ.pending.length + '</span></div>' +
      (REQ.pending.length ? '<div class="reqs">' + REQ.pending.map(function (r) { return card(r, approver()); }).join('') + '</div>' : '<div class="note ok"><b>All clear</b>Nothing is waiting for approval.</div>') +
      '<div class="sec-h"><h2>Decided</h2></div>' + (REQ.done.length ? '<div class="reqs">' + REQ.done.map(function (r) { return card(r, false); }).join('') + '</div>' : '<div class="empty">Nothing yet.</div>');
    $('#rf', v).onclick = function () { REQ = null; render(); };
    $$('[data-ok],[data-no]', v).forEach(function (b) {
      b.onclick = function () {
        var idv = b.dataset.ok || b.dataset.no, ok = !!b.dataset.ok, err = $('[data-err="' + idv + '"]', v);
        busy(b, true); err.textContent = '';
        api('deskRequestDecide', { id: idv, approve: ok, note: $('[data-note="' + idv + '"]', v).value }).then(function (r) {
          vibrate(); toast(ok ? 'Approved and done' : 'Rejected'); REQ = r; render(); refresh(); X.cal = null; X.bookings = null;
        }, function (e) { busy(b, false); err.textContent = errText(e); });
      };
    });
  }
  function loadReq() { api('deskRequests').then(function (r) { REQ = r; if (S.tab === 'approvals') render(); }, function (e) { toast(errText(e)); }); }

  /* ---------- Sales report (owner only) ---------- */
  var REP = { year: null, data: null };
  function viewReports(v) {
    if (!owner()) { S.tab = 'rooms'; return render(); }
    var yr = REP.year || S.st.today.slice(0, 4);
    if (!REP.data || REP.data.year !== yr) {
      v.innerHTML = '<div><p class="kicker">Owner only</p><h1>Sales</h1></div><div class="loading">Adding up ' + esc(yr) + '…</div>';
      api('deskReport', { year: yr }).then(function (r) { REP.data = r; REP.year = r.year; if (S.tab === 'reports') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = REP.data, t = d.total, max = Math.max.apply(null, d.months.map(function (m) { return m.sales; }).concat([1]));
    var curM = d.partial ? Number(S.st.today.slice(5, 7)) : 12, best = d.months.reduce(function (a, m) { return m.sales > a.sales ? m : a; }, d.months[0]);
    function short(n) { return n >= 100000 ? '₹' + (n / 100000).toFixed(n >= 1000000 ? 0 : 1) + 'L' : n >= 1000 ? '₹' + Math.round(n / 1000) + 'k' : '₹' + n; }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Owner only · ' + (d.partial ? 'so far this year' : 'full year') + '</p><h1>Sales ' + esc(d.year) + '</h1></div>' +
      '<div class="upd">' + d.years.map(function (y) { return '<button type="button" class="refresh' + (y === d.year ? ' gold' : '') + '" data-year="' + esc(y) + '">' + esc(y) + '</button>'; }).join('') + '<button class="refresh" type="button" id="rf">Refresh</button></div></div>' +
      '<div class="kpis">' +
      '<div class="kpi cash"><span>Total sales</span><b>' + inr(t.sales) + '</b><small>Rooms ' + inr(t.rooms) + ' · extras ' + inr(t.extras) + '</small></div>' +
      '<div class="kpi cash"><span>Money collected</span><b>' + inr(t.collected - t.refunds) + '</b><small>' + (t.refunds ? 'after ' + inr(t.refunds) + ' refunds' : 'no refunds') + '</small></div>' +
      '<div class="kpi c-occ"><span>Room nights sold</span><b>' + t.nights + '</b><small>' + t.stays + ' stays · ' + t.guests + ' guests</small></div>' +
      '<div class="kpi c-arr"><span>Occupancy</span><b>' + t.occupancy + '<small>%</small></b><small>of ' + d.rooms + ' rooms × the year</small></div>' +
      '<div class="kpi c-ready"><span>Average room rate</span><b>' + inr(t.adr) + '</b><small>per night sold</small></div>' +
      '<div class="kpi c-dirty"><span>Best month</span><b>' + (best.sales ? MON[best.month - 1] : '–') + '</b><small>' + (best.sales ? inr(best.sales) : 'no sales yet') + '</small></div></div>' +
      '<div class="panel"><div class="sec-h"><h2>Sales by month</h2><span class="small">tap a month for details</span></div><div class="bars">' + d.months.map(function (m) {
        var h = m.sales ? Math.max(3, Math.round(m.sales / max * 100)) : 0, fut = d.partial && m.month > curM;
        return '<button type="button" class="bar-col' + (m.month === curM && d.partial ? ' now' : '') + (fut ? ' fut' : '') + '" data-month="' + m.month + '" aria-label="' + MON[m.month - 1] + ' ' + inr(m.sales) + '"><span class="bar-v">' + (m.sales ? short(m.sales) : '') + '</span><span class="bar-track"><span class="bar-fill" style="height:' + h + '%"></span></span><span class="bar-m">' + MON[m.month - 1] + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="tbl-wrap"><table class="tbl rep"><thead><tr><th>Month</th><th class="r">Sales</th><th class="r hide-s">Rooms</th><th class="r hide-s">Extras</th><th class="r">Nights</th><th class="r hide-s">Occ.</th><th class="r hide-s">Avg rate</th><th class="r">Collected</th><th class="r hide-s">Refunds</th></tr></thead><tbody>' +
      d.months.filter(function (m) { return !(d.partial && m.month > curM); }).map(function (m) {
        return '<tr data-month="' + m.month + '"><td><b>' + MON[m.month - 1] + '</b></td><td class="r">' + inr(m.sales) + '</td><td class="r hide-s">' + inr(m.rooms) + '</td><td class="r hide-s">' + inr(m.extras) + '</td><td class="r">' + m.nights + '</td><td class="r hide-s">' + m.occupancy + '%</td><td class="r hide-s">' + (m.adr ? inr(m.adr) : '–') + '</td><td class="r">' + inr(m.collected - m.refunds) + '</td><td class="r hide-s">' + (m.refunds ? inr(m.refunds) : '–') + '</td></tr>';
      }).join('') +
      '<tr class="tot"><td><b>' + esc(d.year) + '</b></td><td class="r"><b>' + inr(t.sales) + '</b></td><td class="r hide-s">' + inr(t.rooms) + '</td><td class="r hide-s">' + inr(t.extras) + '</td><td class="r"><b>' + t.nights + '</b></td><td class="r hide-s">' + t.occupancy + '%</td><td class="r hide-s">' + inr(t.adr) + '</td><td class="r"><b>' + inr(t.collected - t.refunds) + '</b></td><td class="r hide-s">' + (t.refunds ? inr(t.refunds) : '–') + '</td></tr>' +
      '</tbody></table></div>' +
      '<div class="dash"><div class="dcol"><div class="panel"><div class="sec-h"><h2>Money by method</h2></div><div class="list">' + Object.keys(t.byMethod).map(function (k) {
        return '<div class="bl"><span class="t">' + esc(k) + '</span><span class="a">' + inr(t.byMethod[k]) + '</span></div>'; }).join('') + (Object.keys(t.byMethod).length ? '' : '<div class="bl"><span class="d">No payments yet</span></div>') + '</div></div></div>' +
      '<div class="dcol"><div class="panel"><div class="sec-h"><h2>Items sold</h2></div><div class="list">' + (d.items.length ? d.items.map(function (i) {
        return '<div class="bl"><span class="t">' + esc(i.item) + '</span><span class="d">' + i.qty + ' sold' + (i.free ? ' · ' + i.free + ' given free' : '') + '</span><span class="a">' + inr(i.amount) + '</span></div>'; }).join('') : '<div class="bl"><span class="d">Nothing yet</span></div>') + '</div></div>' +
      '<div class="panel"><div class="sec-h"><h2>Bookings</h2></div><div class="list"><div class="bl"><span class="t">Bookings made</span><span class="a">' + d.bookings.made + '</span></div><div class="bl"><span class="t">Cancelled</span><span class="a">' + d.bookings.cancelled + '</span></div><div class="bl"><span class="t">No-shows</span><span class="a">' + d.bookings.noShow + '</span></div></div></div></div></div>' +
      '<p class="small">Sales count each stay (room + extras) in the month the guest checked out. Money collected counts payments on the day they were received, after refunds. Guests staying now are added when they check out.</p>';
    $$('[data-year]', v).forEach(function (b) { b.onclick = function () { REP.year = b.dataset.year; REP.data = null; render(); }; });
    $('#rf', v).onclick = function () { REP.data = null; render(); };
    $$('[data-month]', v).forEach(function (b) { b.onclick = function () { monthSheet(d, Number(b.dataset.month)); }; });
  }
  function monthSheet(d, mn) {
    var m = d.months[mn - 1], body = openSheet(MON[mn - 1] + ' ' + d.year);
    body.innerHTML = '<div class="kpis"><div class="kpi cash"><span>Sales</span><b>' + inr(m.sales) + '</b><small>' + m.stays + ' stays</small></div><div class="kpi cash"><span>Collected</span><b>' + inr(m.collected - m.refunds) + '</b><small>' + (m.refunds ? inr(m.refunds) + ' refunded' : 'no refunds') + '</small></div></div>' +
      '<div class="list">' +
      [['Room charges', inr(m.rooms)], ['Extras (water, kits, mattress, late check-out)', inr(m.extras)], ['Room nights sold', m.nights], ['Guests', m.guests], ['Occupancy', m.occupancy + '%'], ['Average room rate', m.adr ? inr(m.adr) : '–']]
        .map(function (r) { return '<div class="bl"><span class="t">' + r[0] + '</span><span class="a">' + r[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="sec-h"><h2>Money received by method</h2></div><div class="list">' + (Object.keys(m.byMethod).length ? Object.keys(m.byMethod).map(function (k) { return '<div class="bl"><span class="t">' + esc(k) + '</span><span class="a">' + inr(m.byMethod[k]) + '</span></div>'; }).join('') : '<div class="bl"><span class="d">No payments this month</span></div>') + '</div>';
  }

  /* ---------- Bills (GST tax invoices) ---------- */
  function titleSeg(id, val) {
    return '<div class="seg title-seg" id="' + id + '">' + [['Mr.', 'Mr.'], ['Ms.', 'Ms.'], ['Mrs.', 'Mrs.'], ['Dr.', 'Dr.'], ['', 'Name only']].map(function (o) {
      return '<button type="button" data-t="' + o[0] + '" aria-pressed="' + (o[0] === val) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function wireTitleSeg(root, onChange) {
    $$('.title-seg', root).forEach(function (g) {
      $$('button', g).forEach(function (b) { b.onclick = function () { $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); if (onChange) onChange(b.dataset.t); }; });
    });
  }
  function titleVal(root, id) { var b = $('#' + id + ' [aria-pressed="true"]', root); return b ? b.dataset.t : ''; }
  function showBill(b) {
    var d = Object.assign({}, b.data, { url: b.url });
    if (!demo) { window.open(b.url, '_blank', 'noopener'); return; }
    var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to see the bill'); return; }
    w.document.open(); w.document.write(NikadiBill.billHTML(d, { toolbar: true, logo: '../img/brand/logo.png' })); w.document.close();
  }
  function whenText(st) {
    var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(st || '')); if (!m) return st || '';
    var h = +m[4], mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1];
    return +m[3] + ' ' + mon + ', ' + ((h % 12) || 12) + ':' + m[5] + (h < 12 ? ' AM' : ' PM');
  }
  function billStatus(b) {
    var st = String(b.status || '');
    if (st === 'Scheduled') return { k: 'wait', t: 'Will be emailed automatically to ' + b.email + ' on ' + whenText(b.sendAt) + (b.hasPdf ? ' (PDF ready)' : '') };
    if (st === 'Sent') return { k: 'ok', t: 'Emailed: ' + String(b.sent || '').replace(' → ', ' to ') };
    if (st === 'No email') return { k: 'warn', t: 'No email address, so nothing is sent automatically. Send it on WhatsApp' + (approver() ? ', or add an email below.' : ', or ask a manager to add an email.') };
    if (/^Stopped/.test(st)) return { k: 'warn', t: 'Automatic email stopped (' + st.replace(/^Stopped by /, 'by ') + ').' };
    if (/^Failed/.test(st)) return { k: 'bad', t: 'The automatic email did not go through. ' + (approver() ? 'Use “Email now”.' : 'Ask a manager to send it.') };
    return { k: 'wait', t: st };
  }
  function printBill(b) {
    var d = Object.assign({}, b.data, { url: b.url });
    if (!demo) { var w0 = window.open(b.url + '&print=1', '_blank'); if (!w0) toast('Allow pop-ups to print the bill'); return; }
    var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print the bill'); return; }
    w.document.open(); w.document.write(NikadiBill.billHTML(d, { logo: '../img/brand/logo.png' })); w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 700);
  }
  function openBill(b, o) {
    o = o || {};
    var body = openSheet('Bill ' + b.no), pdf = null, pdfJob = null, A = approver();
    function billData(b) { var d = JSON.parse(JSON.stringify(b.data)); d.url = b.url; return d; }
    function makePdf(b) {
      if (pdf) return Promise.resolve(pdf);
      if (!pdfJob) pdfJob = NikadiBillPdf.make(billData(b), { base: '' }).then(function (r) { pdf = r; pdfJob = null; return r; }, function (e) { pdfJob = null; throw e; });
      return pdfJob;
    }
    function savePdf(b) { // keep the PDF on the server so the automatic email can attach it
      return makePdf(b).then(function (r) { return api('deskBillPdf', { id: b.stay, pdf: r.base64() }); }).then(function (r) { return Object.assign(r.bill, { stay: b.stay }); });
    }
    var OPEN = {};
    /* After any change: fetch the re-made bill, save a fresh PDF for the automatic email, redraw. */
    function refresh(b, msg) {
      pdf = null; pdfJob = null;
      return api('deskBill', { id: b.stay }).then(function (r) { var nb = Object.assign(r.bill, { stay: b.stay }); return nb.status === 'Sent' ? nb : savePdf(nb); })
        .then(function (nb) { draw(nb, msg); }, function (e) { toast(errText(e)); });
    }
    function editors(b) {
      api('deskStay', { id: b.stay }).then(function (r) {
        var st = r.stay, er = $('#ed-room', body), ei = $('#ed-items', body), ep = $('#ed-pays', body);
        if (!er) return;
        /* room */
        er.className = '';
        er.innerHTML = rateFields(st, 'e-rate', 'Rate per night (₹, incl. GST)') +
          field('Discount name on the bill (optional)', '<input class="input" id="e-note" maxlength="60" value="' + esc(/^Booking /.test(st.rateNote || '') ? '' : st.rateNote || '') + '" placeholder="e.g. Festival offer, Repeat guest">') + discBox(st) +
          '<div class="field"><span>Check-in</span><div class="input ro">' + esc(dShort(st.checkin)) + '</div></div>' +
          field('Check-out date', '<input class="input" id="e-out" type="date" value="' + esc(st.checkout) + '" min="' + esc(st.checkin) + '">') +
          '<div class="field"><span>Guests</span>' + stepper('e-g', st.guests, 1, 20) + '</div>' +
          '<p class="small">Now: ' + st.nights + ' night' + (st.nights > 1 ? 's' : '') + (st.legs ? '' : ' × ' + inr(st.rate)) + (st.discount ? ' − ' + inr(st.discount) + ' discount' : '') + ' = ' + inr(st.roomTotal) + '. The usual price stays on the bill and the difference shows as a discount.</p>' +
          '<p class="err" id="e-rerr" role="alert"></p><button class="btn btn-gold" type="button" id="e-rsave">Save room changes</button>';
        wireSegs(er); wireSteppers(er); discWire(er);
        $('#e-rsave', er).onclick = function () {
          var x = this; busy(x, true); $('#e-rerr', er).textContent = '';
          api('deskUpdateStay', { id: st.id, discKind: discRead(er).discKind, discVal: discRead(er).discVal, rate: st.legs ? undefined : $('#e-rate', er).value.replace(/\D/g, ''), legRates: st.legs ? rateRead(st, 'e-rate', er) : undefined, rateNote: $('#e-note', er).value.trim(), checkout: $('#e-out', er).value, guests: Number($('#e-g', er).textContent) })
            .then(function () { return refresh(b, 'Room changes saved. Bill, sales and member points are updated.'); }, function (e) { busy(x, false); $('#e-rerr', er).textContent = errText(e); });
        };
        /* items: quantity, free or paid, and the total the guest actually paid */
        ei.className = '';
        var all = S.st.items.filter(function (i) { return i.active !== false; });
        function money2(v) { return Math.round(Number(String(v).replace(/[^\d.]/g, '')) || 0); }
        ei.innerHTML = (st.charges.length ? '<div class="list">' + st.charges.map(function (ch, k) {
            return '<div class="bl ed-row" data-c="' + k + '"><span class="t"><b>' + esc(ch.item) + '</b><small>' + (ch.mats ? esc(ch.mats + ' × ' + nn(ch.nights)) + ' (Qty = nights) · ' : '') + esc(dShort(ch.at)) + (ch.free ? ' · free' : ' · ' + inr(ch.total)) + '</small></span>' +
              '<span class="ed-ctl"><label class="ed-n">Qty<input class="input sm" data-q inputmode="numeric" value="' + esc(ch.qty) + '"></label>' +
              '<label class="ed-free"><input type="checkbox" data-f' + (ch.free ? ' checked' : '') + '> Free</label>' +
              '<label class="ed-n">Total paid ₹<input class="input sm" data-t inputmode="numeric" value="' + esc(ch.free ? '' : ch.total) + '"' + (ch.free ? ' disabled' : '') + '></label>' +
              '<button class="btn btn-quiet sm" type="button" data-save>Save</button><button class="btn btn-quiet sm danger" type="button" data-del>Remove</button></span>' +
              '<small class="ed-each" data-e></small></div>';
          }).join('') + '</div>' : '<p class="small">No items on this bill.</p>') +
          '<div class="sec-h"><h3>Add an item</h3></div>' +
          '<div class="ed-add"><select class="input" id="e-it">' + all.map(function (i) { return '<option value="' + esc(i.item) + '" data-price="' + esc(i.price) + '" data-sell="' + (i.sell === false ? '0' : '1') + '">' + esc(i.item) + (i.sell === false ? ' · free item' : ' · ' + inr(i.price)) + '</option>'; }).join('') + '</select>' +
          '<label class="ed-n">Qty<input class="input sm" id="e-iq" inputmode="numeric" value="1"></label>' +
          '<label class="ed-free"><input type="checkbox" id="e-if"> Free</label>' +
          '<label class="ed-n">Total paid ₹<input class="input sm" id="e-it2" inputmode="numeric" placeholder="usual"></label>' +
          '<button class="btn btn-gold sm" type="button" id="e-iadd">Add</button></div>' +
          '<p class="err" id="e-ierr" role="alert"></p><p class="small">Tick <b>Free</b> if it was given free, or write the <b>total the guest paid</b> for all of them (e.g. 2 water bottles for ₹30). Adding, changing or removing items also corrects the stock.</p>';
        function ierr(e) { $('#e-ierr', ei).textContent = errText(e); }
        $$('[data-c]', ei).forEach(function (row) {
          var ch = st.charges[+row.dataset.c], q = $('[data-q]', row), f = $('[data-f]', row), t = $('[data-t]', row), e = $('[data-e]', row);
          function each() { var n = Math.max(1, money2(q.value)); t.disabled = f.checked; e.textContent = f.checked ? 'Free · not on the bill total' : t.value ? '= ' + inr(Math.round(money2(t.value) / n * 100) / 100) + ' each' : ''; }
          q.oninput = function () { if (!f.checked && ch.price && !t.dataset.typed) t.value = Math.round(ch.price * Math.max(1, money2(q.value))); each(); };
          t.oninput = function () { t.dataset.typed = '1'; each(); };
          f.onchange = function () { if (!f.checked && !t.value) t.value = Math.round((ch.price || (S.st.items.filter(function (i) { return i.item === ch.item; })[0] || {}).price || 0) * Math.max(1, money2(q.value))); each(); };
          each();
          $('[data-save]', row).onclick = function () {
            var x = this; busy(x, true);
            api('deskEditCharge', { id: ch.id, qty: Math.max(1, money2(q.value)), free: f.checked, price: 0, total: f.checked ? '' : String(money2(t.value)), reason: 'Bill corrected after check-out' })
              .then(function () { return refresh(b, ch.item + ' changed. Stock and bill updated.'); }, function (e2) { busy(x, false); ierr(e2); });
          };
          $('[data-del]', row).onclick = function () {
            var x = this;
            if (x.dataset.sure !== '1') { x.dataset.sure = '1'; x.textContent = 'Sure?'; return; }
            busy(x, true);
            api('deskEditCharge', { id: ch.id, remove: true, reason: 'Removed from bill after check-out' })
              .then(function () { return refresh(b, ch.item + ' removed. Stock and bill updated.'); }, function (e2) { busy(x, false); ierr(e2); });
          };
        });
        var sel = $('#e-it', ei), af = $('#e-if', ei), at = $('#e-it2', ei);
        function addState() { var o = sel.options[sel.selectedIndex]; if (o && o.dataset.sell === '0') { af.checked = true; af.disabled = true; } else af.disabled = false; at.disabled = af.checked; }
        sel.onchange = addState; af.onchange = addState; addState();
        $('#e-iadd', ei).onclick = function () {
          var x = this; busy(x, true);
          api('deskCharge', { id: st.id, item: sel.value, qty: Math.max(1, money2($('#e-iq', ei).value)), free: af.checked, total: af.checked || !at.value.trim() ? undefined : String(money2(at.value)) })
            .then(function () { return refresh(b, 'Item added. Stock and bill updated.'); }, function (e2) { busy(x, false); ierr(e2); });
        };
        /* payments */
        ep.className = '';
        var PAYS = (st.advancePays || []).map(function (p) { return Object.assign({ adv: true }, p); }).concat(st.payments.filter(function (p) { return p.method !== 'From advance'; }));
        ep.innerHTML = (PAYS.length ? '<div class="list">' + PAYS.map(function (pm, k) {
            return '<div class="bl ed-row" data-p="' + k + '"><span class="t"><b>' + inr(pm.amount) + ' · ' + esc(pm.method) + '</b><small>' + esc(dShort(pm.at)) + (pm.note ? ' · ' + esc(pm.note) : '') + '</small></span>' +
              '<span class="ed-ctl"><input class="input" data-ref maxlength="40" value="' + esc(pm.ref || '') + '" placeholder="Transaction / ref. no." aria-label="Transaction number"><button class="btn btn-quiet sm" type="button" data-sref>Save no.</button></span>' +
              (pm.adv ? '' : '<span class="ed-ctl"><input class="input" data-why placeholder="Why cancel?" maxlength="120"><button class="btn btn-quiet sm danger" type="button" data-void>Cancel entry</button></span>') + '</div>';
          }).join('') + '</div>' : '<p class="small">No payments recorded.</p>') +
          '<div class="sec-h"><h3>Add a payment</h3></div>' +
          field('Amount (₹)', '<input class="input" id="e-pamt" inputmode="numeric">') + '<div class="field"><span>Paid by</span>' + seg('epm', S.st.methods, 'UPI') + '</div>' + refField('e-pref') +
          '<button class="btn btn-gold" type="button" id="e-padd">Add payment</button>' +
          '<div class="sec-h"><h3>Give money back</h3></div>' +
          field('Amount (₹)', '<input class="input" id="e-ramt" inputmode="numeric">') + '<div class="field"><span>Paid back by</span>' + seg('erm', S.st.methods, 'UPI') + '</div>' + refField('e-rref') +
          field('Reason', '<input class="input" id="e-rwhy" maxlength="120">') +
          '<button class="btn btn-line" type="button" id="e-radd">Record refund</button><p class="err" id="e-perr" role="alert"></p>';
        wireSegs(ep);
        function perr(e) { $('#e-perr', ep).textContent = errText(e); }
        $$('[data-p]', ep).forEach(function (row) {
          var pm = PAYS[+row.dataset.p], v = $('[data-void]', row);
          $('[data-sref]', row).onclick = function () {
            var x = this; busy(x, true);
            api('deskPaymentRef', { id: pm.id, ref: $('[data-ref]', row).value.trim() })
              .then(function () { return refresh(b, 'Transaction number saved on the bill.'); }, function (e) { busy(x, false); perr(e); });
          };
          if (!v) return;
          v.onclick = function () {
            var x = this; busy(x, true);
            api('deskVoidPayment', { id: pm.id, reason: $('[data-why]', row).value.trim() })
              .then(function () { return refresh(b, 'Payment entry cancelled. Bill and sales updated.'); }, function (e) { busy(x, false); perr(e); });
          };
        });
        $('#e-padd', ep).onclick = function () {
          var x = this; busy(x, true);
          api('deskPay', { id: st.id, amount: $('#e-pamt', ep).value.replace(/\D/g, ''), method: segVal(ep, 'epm'), ref: $('#e-pref', ep).value.trim() })
            .then(function () { return refresh(b, 'Payment added. Bill and sales updated.'); }, function (e) { busy(x, false); perr(e); });
        };
        $('#e-radd', ep).onclick = function () {
          var x = this; busy(x, true);
          api('deskRefund', { id: st.id, amount: $('#e-ramt', ep).value.replace(/\D/g, ''), method: segVal(ep, 'erm'), ref: $('#e-rref', ep).value.trim(), reason: $('#e-rwhy', ep).value.trim() })
            .then(function () { return refresh(b, 'Refund recorded. Bill and sales updated.'); }, function (e) { busy(x, false); perr(e); });
        };
      }, function (e) { var er = $('#ed-room', body); if (er) er.textContent = errText(e); });
    }
    function draw(b, msg) {
      var d = billData(b), c = NikadiBill.compute(d), ph = nkPhoneOk(b.phone), st = billStatus(b);
      body.innerHTML = '<div class="note"><b>' + esc(d.guest.company || d.guest.name) + '</b>Room ' + esc(d.room.no) + ' · ' + esc(dShort(d.checkin)) + ' – ' + esc(dShort(d.checkout)) + ' · Tax invoice ' + esc(b.no) + '</div>' +
        '<div class="bill"><div class="bl"><span class="t">Total (incl. GST)</span><span class="a">' + inr(c.total) + '</span></div>' + (c.buy ? '<div class="bl"><span class="t">Purchased for the guest (no GST)</span><span class="a">' + inr(c.buy) + '</span></div><div class="bl sum"><span class="t">Total to pay</span><span class="a">' + inr(c.grand) + '</span></div>' : '') +
        '<div class="bl paid"><span class="t">Paid</span><span class="a">' + inr(c.paid + c.buyPaid - c.refunded) + '</span></div>' +
        '<div class="bl due"><span class="t">' + (Math.abs(c.due) < 0.5 ? 'Fully paid' : c.due > 0 ? 'Still due' : 'To refund') + '</span><span class="a">' + inr(Math.abs(c.due)) + '</span></div></div>' +
        '<div class="bstat k-' + st.k + '">' + ICON.bills + '<span>' + esc(st.t) + '</span></div>' +
        '<p class="ok-note" id="bmsg"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p>' +
        '<p class="small">Message starts: “Dear ' + esc(NikadiBill.greetName(d.guest)) + ',”' + (b.edited ? ' · Last changed ' + esc(b.edited) : '') + '</p>' +
        (A ? '<button class="btn btn-line edit-cta" type="button" id="bedit">✎ Edit this bill: rate, nights, items, payments</button>' : '') +
        '<div class="btn-col"><button class="btn btn-gold" type="button" id="bw">' + ICON_SHARE + ' Send bill on WhatsApp</button><button class="btn btn-gold" type="button" id="bwp">' + ICON_SHARE + ' Send bill PDF</button>' +
        '<div class="btn-row"><button class="btn btn-line" type="button" id="bd">' + ICON_DL + ' Download PDF</button><button class="btn btn-line" type="button" id="bp">🖨 Print bill</button></div>' +
        '<button class="btn btn-quiet" type="button" id="bv">View bill online</button></div>' +
        (A ? '<div class="sec-h"><h2>Email</h2></div><div class="btn-row">' +
            (b.email ? '<button class="btn btn-line" type="button" id="bnow">Email now</button>' : '') +
            (b.status === 'Scheduled' ? '<button class="btn btn-quiet" type="button" id="bstop">Don\'t send automatically</button>' : '') +
            (/^Stopped|^Failed/.test(b.status || '') && b.email ? '<button class="btn btn-quiet" type="button" id="bres">Send automatically again</button>' : '') + '</div>' +
            '<p class="err" id="serr" role="alert"></p>' +
          '<div class="sec-h"><h2>Change the bill</h2><span class="small">manager / owner</span></div>' +
          '<details class="billx" data-sec="room"><summary>Room rate, nights and guests</summary><div id="ed-room" class="loading">Loading…</div></details>' +
          '<details class="billx" data-sec="items"><summary>Items (water, dental kit, mattress…)</summary><div id="ed-items" class="loading">Loading…</div></details>' +
          '<details class="billx" data-sec="pays"><summary>Payments and refunds</summary><div id="ed-pays" class="loading">Loading…</div></details>' +
          '<details class="billx" data-sec="guest"><summary>Guest name, email, company, GSTIN</summary>' +
            '<div class="field"><span>Greet the guest as</span>' + titleSeg('bt', b.title || '') + '</div>' +
            field('Guest name', '<input class="input" id="bn" maxlength="80" value="' + esc(b.name || d.guest.name) + '">') +
            field('Email', '<input class="input" id="be" type="email" inputmode="email" maxlength="80" value="' + esc(b.email || '') + '">') +
            gstBox('bx', b) +
            '<p class="err" id="uerr" role="alert"></p><button class="btn btn-gold" type="button" id="bu">Save changes</button>' +
            '<p class="small">The invoice number and QR code stay the same. ' + (b.status === 'Sent' ? 'The guest already has the earlier bill: use “Email now” to send the new one.' : 'The changed bill is the one that gets emailed.') + ' Room, items and payment changes also update stock, sales, member points and the guest\'s stay history.</p></details>'
          : '<p class="small">Only a manager or the owner can change this bill or its email.</p>') +
        '<p class="small">The QR code on the bill opens it on www.nikadiguesthouse.com. Anyone with the link can see this bill, so share it only with the guest.</p>';
      function note(t) { var n = $('#bmsg', body); n.textContent = t; n.hidden = !t; }
      makePdf(b).catch(function () {}); // ready in the background, so WhatsApp opens straight away
      if (A) { wireTitleSeg(body); editors(b); }
      var be = $('#bedit', body); if (be) be.onclick = function () { var dt = $('details[data-sec="room"]', body); dt.open = true; OPEN.room = true; dt.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      $$('details[data-sec]', body).forEach(function (dt) { if (OPEN[dt.dataset.sec]) dt.open = true; dt.ontoggle = function () { OPEN[dt.dataset.sec] = dt.open; }; });
      $('#bv', body).onclick = function () { showBill(b); };
      $('#bp', body).onclick = function () { printBill(b); };
      $('#bd', body).onclick = function () {
        var x = this; busy(x, true);
        makePdf(b).then(function (r) { busy(x, false); NikadiBillPdf.download(r); }, function (e) { busy(x, false); toast(errText(e)); });
      };
      $('#bwp', body).onclick = function () { pdfStep(this, function () { return pdf; }, function () { return makePdf(b); }, note, b.guest || 'the guest'); };
      $('#bw', body).onclick = function () {
        if (!ph) { toast('No phone number for this guest'); return; }
        var x = this, text = NikadiBill.billWhatsApp(billData(b), { link: true }); var win = waWin();
        busy(x, true); note('');
        makePdf(b).then(function (r) {
          if (demo) throw { message: 'wa_not_connected' };
          return api('deskBillWhatsApp', { id: b.stay, pdf: r.base64(), agreed: x.dataset.agreed === '1' });
        }).then(function (res) {
          if (win) { win.close(); win = null; }
          busy(x, false); x.textContent = 'Sent on WhatsApp ✓';
          note('The PDF bill was sent to ' + nkPhoneShow(res.sentTo) + ' from the guest house WhatsApp number. It also shows in the WhatsApp Business app.');
        }, function (e) {
          busy(x, false);
          var why = (e && e.message) || e;
          if (win && (why === 'wa_no_consent' || ['wa_not_connected', 'wa_template_pending', 'wa_send_failed', 'wa_paused'].indexOf(why) < 0)) { win.close(); win = null; }
          if (why === 'wa_no_consent') { x.dataset.agreed = '1'; x.textContent = 'Guest agreed to WhatsApp? Tap again to send'; note('This guest was not asked about WhatsApp messages at check-in. Ask them; if they agree, tap the button again.'); return; }
          if (['wa_not_connected', 'wa_template_pending', 'wa_send_failed', 'wa_paused'].indexOf(why) < 0) { toast(errText(e)); return; }
          // fallback: share from this phone (the message carries the online bill link too)
          try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {}); } catch (e2) {}
          var pre = why === 'wa_template_pending' ? 'The guest has not written to us in the last 24 hours and the WhatsApp bill message is still waiting for Meta approval, so it could not go automatically. ' : '';
          waChat(win, ph, text); win = null; note(pre + 'WhatsApp is open at ' + nkPhoneShow(ph) + ' with the message ready: tap send.' + pdfNext('the bill'));
        });
      };
      function sched(what, x) {
        busy(x, true); $('#serr', body).textContent = '';
        var p = what === 'now' ? makePdf(b).then(function (r) { return api('deskBillSchedule', { id: b.stay, what: 'now', pdf: r.base64() }); }) : api('deskBillSchedule', { id: b.stay, what: what });
        p.then(function (r) { draw(Object.assign(r.bill, { stay: b.stay }), what === 'now' ? 'Bill emailed with the PDF to ' + r.bill.email + (demo ? ' (demo: no real email is sent)' : '') : what === 'stop' ? 'The bill will not be emailed automatically.' : 'The bill will be emailed automatically.'); },
          function (e) { busy(x, false); $('#serr', body).textContent = errText(e); });
      }
      var bn;
      if ((bn = $('#bnow', body))) bn.onclick = function () { sched('now', this); };
      if ((bn = $('#bstop', body))) bn.onclick = function () { sched('stop', this); };
      if ((bn = $('#bres', body))) bn.onclick = function () { sched('resume', this); };
      if ($('#bx-gst', body)) wireGst('bx', body);
      if ((bn = $('#bu', body))) bn.onclick = function () {
        var x = this, ms = gstMiss(gstVals('bx', body)); $('#uerr', body).textContent = ms; if (ms) return; busy(x, true);
        api('deskBill', { id: b.stay, title: titleVal(body, 'bt'), name: $('#bn', body).value.trim(), email: $('#be', body).value.trim(), address: gstVals('bx', body).address,
          company: gstVals('bx', body).company, gstin: gstVals('bx', body).gstin })
          .then(function () { return refresh(b, 'Guest details saved.'); }, function (e) { busy(x, false); $('#uerr', body).textContent = errText(e); });
      };
    }
    if (!b.data) {
      body.innerHTML = '<div class="loading">Loading bill…</div>';
      api('deskBill', { id: b.stay }).then(function (r) { r.bill.stay = b.stay; draw(r.bill); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
      return;
    }
    if (!b.stay) b.stay = b.data.stay;
    draw(b, o.auto ? 'Saving the PDF…' : '');
    if (o.auto) savePdf(b).then(function (nb) { draw(nb, nb.status === 'Scheduled' ? 'Bill saved. It goes to the guest by email automatically, 12 hours after check-out.' : 'Bill saved.'); },
      function (e) { draw(b, ''); toast(errText(e)); });
  }
  /* ---------- Payment receipts (NOT tax invoices): cumulative money a guest pays towards a room, by UPI (UTR) or cash ---------- */
  function rcptDoc(rec, n) {
    var pays = rec.payments || [], idx = n == null ? pays.length - 1 : Math.max(0, Math.min(n, pays.length - 1));
    return { id: rec.id, no: rec.no + (pays.length > 1 ? '-' + (idx + 1) : ''), date: (pays[idx] && pays[idx].date) || '',
      guest: rec.guest || {}, room: { no: rec.room, type: rec.roomType }, booking: rec.booking || '', checkin: rec.checkin || '', checkout: rec.checkout || '',
      guests: rec.guests || '', agreed: Number(rec.agreed || 0), dueBy: rec.dueBy || '', payments: pays, refunded: Number(rec.refunded || 0), thisPayment: idx, staff: rec.by || '', url: rec.url || '' };
  }
  function openReceipt(opt) {
    opt = opt || {};
    var body = openSheet('Payment receipt'), sel = 0;
    var D = { id: '', no: '', by: '', url: '', stay: opt.stay || '', booking: opt.booking || '', guest: { name: '', phone: '', email: '', title: '' }, room: '', roomType: '', agreed: '', dueBy: '', checkin: '', checkout: '', guests: '', linked: !!opt.stay, payments: [] };
    function paid() { return D.payments.reduce(function (s, p) { return s + (Number(p.amount) || 0); }, 0); }
    function recOf() { return { id: D.id, no: D.no, url: D.url, by: D.by, guest: D.guest, room: D.room, roomType: D.roomType, booking: D.booking, checkin: D.checkin, checkout: D.checkout, guests: D.guests, agreed: Number(D.agreed) || 0, dueBy: D.dueBy, payments: D.payments, refunded: D.refunded }; }
    function fill(rec) {
      D.id = rec.id; D.no = rec.no || ''; D.by = rec.by || ''; D.url = rec.url || ''; D.stay = rec.stay || D.stay; D.booking = rec.booking || '';
      D.guest = rec.guest || { name: '' }; D.room = rec.room || ''; D.roomType = rec.roomType || ''; D.agreed = rec.agreed || ''; D.dueBy = rec.dueBy || '';
      D.checkin = rec.checkin || ''; D.checkout = rec.checkout || ''; D.guests = rec.guests || ''; D.linked = !!rec.linked; D.refunded = Number(rec.refunded || 0);
      D.payments = (rec.payments || []).map(function (p) { return { date: (p.date || '').slice(0, 10), method: p.method, ref: p.ref, amount: p.amount, note: p.note }; });
      sel = Math.max(0, D.payments.length - 1);
    }
    function payload() {
      return { id: D.id || undefined, stay: D.stay || undefined, booking: D.booking || undefined,
        guest: { name: D.guest.name, phone: D.guest.phone, email: D.guest.email, title: D.guest.title }, room: D.room, roomType: D.roomType, guests: D.guests,
        agreed: Number(D.agreed) || 0, dueBy: D.dueBy, checkin: D.checkin, checkout: D.checkout,
        payments: D.linked ? undefined : D.payments.filter(function (p) { return Number(p.amount) > 0; }).map(function (p) { return { date: p.date, method: p.method, ref: p.ref, amount: Number(p.amount) || 0, note: p.note }; }) };
    }
    function reloadLinked(then) { if (!D.stay) { if (then) then(); return; } api('deskReceiptForStay', { id: D.stay }).then(function (r) { fill(r.receipt); RCPT.list = null; draw(); if (then) then(); }, function (e) { toast(errText(e)); }); }
    function addLinkedPay(btn) {
      var er = $('#rp-err', body), amt = ($('#rp-amt', body).value || '').replace(/[^\d]/g, '');
      er.textContent = '';
      if (!(Number(amt) > 0)) { er.textContent = 'Enter the amount received.'; return; }
      busy(btn, true);
      api('deskPay', { id: D.stay, amount: amt, method: segVal(body, 'rpm'), ref: ($('#rp-ref', body) ? $('#rp-ref', body).value : ''), note: ($('#rp-note', body) ? $('#rp-note', body).value : '') })
        .then(function () { busy(btn, false); toast('Payment saved'); reloadLinked(); }, function (e) { busy(btn, false); er.textContent = errText(e); });
    }
    function liveSums() {
      var agreed = Number(D.agreed) || 0, bal = agreed - paid() + (D.refunded || 0), due = $$('.bl.due .a', body);
      if (due[0]) due[0].textContent = inr(paid());
      if (due[1]) { due[1].textContent = inr(Math.abs(bal)); due[1].parentNode.querySelector('.t').textContent = bal <= 0 && agreed ? 'Fully paid' : 'Balance'; }
    }
    function drawPays() {
      var wrap = $('#r-pays', body);
      if (D.linked) { /* payments come from "Take payment" — shown read-only, newest kept in step automatically */
        wrap.innerHTML = D.payments.length ? '<div class="rlist">' + D.payments.map(function (p, i) {
          return '<div class="bl"><span class="t"><b>' + inr(Number(p.amount) || 0) + '</b> · ' + esc(/cash/i.test(p.method || '') ? 'Cash' : (p.method || 'UPI')) + (p.ref ? ' · ' + esc(p.ref) : '') + '</span><span class="d">' + esc(p.date ? dShort(p.date) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</span></div>';
        }).join('') + '</div>' : '<p class="small">No payment recorded yet. Take a payment below (or from the room), and it appears here automatically.</p>';
        return;
      }
      wrap.innerHTML = D.payments.length ? D.payments.map(function (p, i) {
        var upi = !/cash/i.test(p.method || 'Cash');
        return '<div class="rpay" data-i="' + i + '"><div class="frow"><label class="field"><span>Date</span><input class="input rp-date" type="date" value="' + esc((p.date || '').slice(0, 10)) + '"></label>' +
          '<label class="field"><span>Amount ₹</span><input class="input rp-amt" inputmode="numeric" value="' + esc(p.amount) + '"></label></div>' +
          '<div class="seg rp-method">' + S.st.methods.map(function (mth) { return '<button type="button" data-m="' + mth + '" aria-pressed="' + (String(p.method) === mth) + '">' + mth + '</button>'; }).join('') + '</div>' +
          '<label class="field rp-ref-wrap"' + (upi ? '' : ' hidden') + '><span>UTR / Reference no.</span><input class="input rp-ref" maxlength="40" value="' + esc(p.ref) + '"></label>' +
          '<label class="field"><span>Note (optional)</span><input class="input rp-note" maxlength="60" value="' + esc(p.note) + '"></label>' +
          '<button class="btn btn-quiet rp-del" type="button">Remove</button></div>';
      }).join('') : '<p class="small">No payment added yet. Tap “Add a payment”.</p>';
      $$('.rpay', wrap).forEach(function (row) {
        var i = +row.dataset.i;
        $('.rp-date', row).oninput = function () { D.payments[i].date = this.value; };
        $('.rp-amt', row).oninput = function () { D.payments[i].amount = this.value; liveSums(); };
        var rf = $('.rp-ref', row); rf.oninput = function () { D.payments[i].ref = this.value; };
        $('.rp-note', row).oninput = function () { D.payments[i].note = this.value; };
        $$('.rp-method button', row).forEach(function (btn) { btn.onclick = function () { D.payments[i].method = btn.dataset.m; $$('.rp-method button', row).forEach(function (b2) { b2.setAttribute('aria-pressed', String(b2 === btn)); }); $('.rp-ref-wrap', row).hidden = /cash/i.test(btn.dataset.m); }; });
        $('.rp-del', row).onclick = function () { D.payments.splice(i, 1); if (sel >= D.payments.length) sel = Math.max(0, D.payments.length - 1); draw(); };
      });
    }
    function draw() {
      var agreed = Number(D.agreed) || 0, bal = agreed - paid() + (D.refunded || 0);
      body.innerHTML = '<div class="rcpt">' +
        '<p class="small">' + (D.linked ? 'This receipt fills in from <b>Take payment</b> automatically — every payment on this room appears below. Just send, print or view it; add a payment here if you like.' : 'Money a guest pays towards a room — by UPI (with UTR) or cash. The receipt lists every payment so far and the balance still due.') + ' This is not a GST bill.</p>' +
        field('Guest name', '<input class="input" id="r-name" maxlength="80" value="' + esc(D.guest.name) + '">', true) +
        field('Phone', '<input class="input" id="r-phone" inputmode="tel" maxlength="20" value="' + esc(D.guest.phone) + '">') +
        '<div class="frow">' + field('Room', '<input class="input" id="r-room" maxlength="20" value="' + esc(D.room) + '">') +
          field('Agreed total ₹', '<input class="input" id="r-agreed" inputmode="numeric" value="' + esc(D.agreed) + '">') + '</div>' +
        field('Balance due by (optional)', '<input class="input" id="r-due" type="date" value="' + esc(D.dueBy) + '">') +
        '<h3 class="rcpt-h">Payments' + (D.linked ? ' · from Take payment' : '') + '</h3><div id="r-pays"></div>' +
        (D.linked ? (can('money') ? '<details class="rcpt-add"><summary>＋ Take a payment</summary><div class="rcpt-add-in">' +
            '<div class="calc">Balance due: <b>' + inr(Math.max(0, (Number(D.agreed) || 0) - paid() + (D.refunded || 0))) + '</b></div>' +
            field('Amount (₹)', '<input class="input" id="rp-amt" inputmode="numeric">', true) +
            '<div class="field"><span>Paid by</span>' + seg('rpm', S.st.methods, 'Cash') + '</div>' + refField('rp-ref') +
            field('Note (optional)', '<input class="input" id="rp-note" maxlength="120">') +
            '<p class="err" id="rp-err" role="alert"></p><button class="btn btn-gold" type="button" id="rp-save">Save payment</button></div></details>'
          : '') +
          '<p class="small">To change or remove a payment already recorded, tap it in the room’s payment list.</p>'
          : '<button class="btn btn-line" type="button" id="r-addpay">＋ Add a payment</button>') +
        '<div class="bl due"><span class="t">Received so far</span><span class="a">' + inr(paid()) + '</span></div>' +
        '<div class="bl due"><span class="t">' + (bal <= 0 && agreed ? 'Fully paid' : 'Balance') + '</span><span class="a">' + inr(Math.abs(bal)) + '</span></div>' +
        (D.payments.length > 1 ? field('Make the receipt for', '<select class="input" id="r-which">' + D.payments.map(function (p, i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>Payment ' + (i + 1) + ' · ' + inr(Number(p.amount) || 0) + (p.date ? ' · ' + dShort(p.date) : '') + '</option>'; }).join('') + '</select>') : '') +
        '<p class="err" id="r-err" role="alert"></p>' +
        '<button class="btn btn-gold" type="button" id="r-save">' + (D.id ? 'Save changes' : 'Save receipt') + '</button>' +
        (D.id ? '<div class="btns"><button class="btn btn-line" id="r-view" type="button">View</button><button class="btn btn-line" id="r-pdf" type="button">PDF</button><button class="btn btn-line" id="r-wa" type="button">Send receipt on WhatsApp</button><button class="btn btn-line" id="r-wap" type="button">Send receipt PDF</button><button class="btn btn-quiet" id="r-print" type="button">Print</button></div><p class="small" id="r-msg" hidden></p>' : '') +
        '</div>';
      drawPays();
      $('#r-name', body).oninput = function () { D.guest.name = this.value; };
      $('#r-phone', body).oninput = function () { D.guest.phone = this.value; };
      $('#r-room', body).oninput = function () { D.room = this.value; };
      $('#r-agreed', body).oninput = function () { D.agreed = this.value; liveSums(); };
      $('#r-due', body).oninput = function () { D.dueBy = this.value; };
      var wsel = $('#r-which', body); if (wsel) wsel.onchange = function () { sel = +this.value; };
      var addp = $('#r-addpay', body); if (addp) addp.onclick = function () { D.payments.push({ date: S.st ? S.st.today : '', method: 'Cash', ref: '', amount: '', note: '' }); sel = D.payments.length - 1; draw(); };
      if (D.linked) { wireSegs(body); var rps = $('#rp-save', body); if (rps) rps.onclick = function () { addLinkedPay(this); }; }
      $('#r-save', body).onclick = function () { save(this); };
      if (D.id) { $('#r-view', body).onclick = function () { out('view', this); }; $('#r-pdf', body).onclick = function () { out('pdf', this); }; $('#r-wa', body).onclick = function () { out('wa', this); }; $('#r-wap', body).onclick = function () { var x = this; if (!rPdf) return out('wapdf', x); pdfStep(x, function () { return rPdf; }, null, note, D.guest.name || 'the guest'); }; body.addEventListener('input', function () { rPdf = null; }); body.addEventListener('click', function (e) { if (!e.target.closest('#r-wap,#r-wa')) rPdf = null; }); $('#r-print', body).onclick = function () { out('print', this); }; }
    }
    function note(t) { var n = $('#r-msg', body); if (n) { n.textContent = t || ''; n.hidden = !t; } }
    function validate() {
      var er = $('#r-err', body); er.textContent = '';
      if (!D.guest.name.trim()) { er.textContent = 'Please enter the guest name.'; return false; }
      if (D.linked) { if (!D.payments.length) { er.textContent = 'No payment recorded yet — take a payment first.'; return false; } return true; }
      if (!payload().payments.length) { er.textContent = 'Add at least one payment (amount more than 0).'; return false; }
      return true;
    }
    function save(btn, then) {
      var er = $('#r-err', body); er.textContent = '';
      if (!D.guest.name.trim()) { er.textContent = 'Please enter the guest name.'; return; }
      busy(btn, true);
      api('deskReceiptSave', payload()).then(function (r) { busy(btn, false); fill(r.receipt); RCPT.list = null; toast('Receipt saved'); draw(); if (then) then(); },
        function (e) { busy(btn, false); $('#r-err', body).textContent = errText(e); });
    }
    var rPdf = null;
    function out(what, btn) {
      if (!validate()) return;
      busy(btn, true); note('');
      var win = what === 'wa' ? waWin() : null; // opened with the tap, so the phone does not block it
      api('deskReceiptSave', payload()).then(function (r) {
        busy(btn, false); fill(r.receipt); RCPT.list = null;
        var d = rcptDoc(recOf(), sel);
        if (what === 'view') { if (demo) { var w = window.open('', '_blank'); if (w) { w.document.open(); w.document.write(NikadiBill.receiptHTML(d, { toolbar: true, logo: '../img/brand/logo.png' })); w.document.close(); } } else { var w2 = window.open(D.url + '&n=' + sel, '_blank', 'noopener'); if (!w2) toast('Allow pop-ups to view the receipt'); } return; }
        if (what === 'print') { if (demo) { var wp = window.open('', '_blank'); if (wp) { wp.document.open(); wp.document.write(NikadiBill.receiptHTML(d, { logo: '../img/brand/logo.png' })); wp.document.close(); setTimeout(function () { try { wp.focus(); wp.print(); } catch (e) {} }, 700); } } else { var wp2 = window.open(D.url + '&n=' + sel + '&print=1', '_blank'); if (!wp2) toast('Allow pop-ups to print'); } return; }
        if (what === 'pdf') { var x = btn; busy(x, true); NikadiBillPdf.make(d, { base: '', title: 'Payment receipt', name: 'Nikadi-Payment-receipt-' + String(d.no).replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf', html: function (o) { return NikadiBill.receiptHTML(d, o); } }).then(function (rr) { busy(x, false); NikadiBillPdf.download(rr); }, function (e) { busy(x, false); toast(errText(e)); }); return; }
        function rMake() { return NikadiBillPdf.make(d, { base: '', title: 'Payment receipt', name: 'Nikadi-Payment-receipt-' + String(d.no).replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf', html: function (o) { return NikadiBill.receiptHTML(d, o); } }).then(function (rr) { rPdf = rr; }); }
        if (what === 'wapdf') { var x3 = $('#r-wap', body) || btn; pdfStep(x3, function () { return rPdf; }, rMake, note, D.guest.name || 'the guest'); return; }
        if (what === 'wa') {
          rMake().catch(function () {});
          waChat(win, D.guest.phone, NikadiBill.receiptWhatsApp(d, { link: true })); win = null;
          note(D.guest.phone ? 'WhatsApp is open at ' + nkPhoneShow(D.guest.phone) + ' with the message ready: tap send.' + pdfNext('payment receipt') : 'No phone number on this receipt: choose the chat in WhatsApp.');
          return;
        }
      }, function (e) { if (win) win.close(); busy(btn, false); $('#r-err', body).textContent = errText(e); });
    }
    /* load */
    body.innerHTML = '<div class="loading">Loading…</div>';
    if (opt.id) api('deskReceipt', { id: opt.id }).then(function (r) { fill(r.receipt); draw(); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
    else if (opt.stay) api('deskReceiptForStay', { id: opt.stay }).then(function (r) { fill(r.receipt); draw(); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
    else { D.linked = false; D.payments = [{ date: S.st ? S.st.today : '', method: 'UPI', ref: '', amount: '', note: '' }]; draw(); }
  }
  var RCPT = { list: null };
  function receiptsBox() {
    if (!can('bills')) return '';
    if (!RCPT.list) { api('deskReceipts').then(function (r) { RCPT.list = r.receipts; if (S.tab === 'bills') render(); }, function () {}); return '<div class="own-box"><div class="hrow"><div><p class="kicker">Front desk</p><h2>Payment receipts</h2></div></div><div class="loading">Loading…</div></div>'; }
    return '<div class="own-box"><div class="hrow"><div><p class="kicker">Money a guest pays towards a room · UPI or cash</p><h2>Payment receipts</h2></div><button class="btn btn-gold" type="button" id="rcpt-new">＋ New receipt</button></div>' +
      (RCPT.list.length ? '<div class="list">' + RCPT.list.map(function (r, i) { var bal = (r.agreed || 0) - (r.paid || 0) + (r.refunded || 0);
        return '<button type="button" class="bl bl-btn" data-rcpt="' + i + '"><span class="t"><b>' + esc(r.guest || '—') + '</b><small>' + esc(r.no) + (r.room ? ' · Room ' + esc(r.room) : '') + ' · ' + esc(dShort(r.at)) + ' · ' + r.n + ' payment' + (r.n === 1 ? '' : 's') + '</small></span><span class="a">' + inr(r.paid || 0) + (bal > 0 ? ' / ' + inr(r.agreed || 0) : ' ✓') + '</span></button>'; }).join('') + '</div>'
        : '<p class="small">No receipts yet. Tap “New receipt” for a walk-in, or use the “Payment receipt” button on a room.</p>') + '</div>';
  }
  function wireReceiptsBox(v) {
    var b = $('#rcpt-new', v); if (b) b.onclick = function () { openReceipt({}); };
    $$('[data-rcpt]', v).forEach(function (x) { x.onclick = function () { openReceipt({ id: RCPT.list[+x.dataset.rcpt].id }); }; });
  }
  var BILLS = { list: null, q: '', found: null, seq: 0, view: 'bills' };
  function viewBills(v) {
    if (!BILLS.list) {
      v.innerHTML = '<div><p class="kicker">Front desk</p><h1>Bills</h1></div><div class="loading">Loading bills…</div>';
      api('deskBills').then(function (r) { if (r.merged && r.merged.length) toast('One bill made for rooms ' + r.merged.map(function (m) { return m.rooms; }).join(' · ') + '. Open it to check and send.'); BILLS.list = r.bills; if (S.tab === 'bills') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var L = BILLS.list;
    function rows(L) {
      return '<div class="list">' + L.map(function (b, i) {
        var w = b['with'] && b['with'].length ? '<small>Also in the room: ' + b['with'].map(mark).join(', ') + '</small>' : '';
        if (/^Cancelled/.test(b.status || '')) return '<div class="bl" style="opacity:.6"><span class="t"><b>' + mark(b.guest) + '</b><small>' + esc(b.no) + ' · ' + esc(b.status) + '</small>' + w + '</span></div>';
        return '<button type="button" class="bl bl-btn" data-i="' + i + '"><span class="t"><b>' + mark(b.guest) + '</b><small>' + esc(b.no) + (b.rooms ? ' · Rooms ' + esc(b.rooms) : ' · Room ' + esc(b.room)) + ' · ' + esc(dShort(b.at)) + (b.status === 'Scheduled' ? ' · emails ' + whenText(b.sendAt) : b.status === 'Sent' ? ' · emailed' : b.status ? ' · ' + b.status.toLowerCase() : '') + '</small>' + w + '</span><span class="a">' + inr(b.total) + '</span></button>';
      }).join('') + '</div>';
    }
    function mark(t) { // the words searched for, highlighted
      var q = BILLS.q.trim().split(/\s+/).filter(Boolean).sort(function (a, b) { return b.length - a.length; }).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      if (!q.length) return esc(t);
      return String(t || '').split(new RegExp('(' + q.join('|') + ')', 'i')).map(function (p, n) { return n % 2 ? '<mark class="hit">' + esc(p) + '</mark>' : esc(p); }).join('');
    }
    /* Bills or Payment receipts: one at a time; the choice stays at the top while scrolling (owner, 31 Dec 2026) */
    function tabs() { return '<div class="b-tabs" role="tablist">' + [['bills', 'Bills'], ['receipts', 'Payment receipts']].concat(owner() ? [['own', 'My own bills']] : []).map(function (t) { return '<button type="button" role="tab" data-bt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
    function showTab() { $$('[data-bv]', v).forEach(function (x) { x.hidden = x.dataset.bv !== BILLS.view; }); $$('[data-bt]', v).forEach(function (x) { x.setAttribute('aria-selected', x.dataset.bt === BILLS.view); }); }
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Front desk</p><h1>Bills</h1></div><button class="btn btn-quiet" type="button" id="brf">Refresh</button></div>' +
      '<input class="input" type="search" id="bq" autocomplete="off" placeholder="Search any guest’s name, phone, room or bill no." aria-label="Search bills" value="' + esc(BILLS.q) + '" style="margin:0 0 14px">' +
      '<div id="b-found"></div><div id="b-all">' + tabs() + '<div data-bv="receipts">' + receiptsBox() + '</div>' + (owner() ? '<div data-bv="own">' + ownBox() + '</div>' : '') + '<div data-bv="bills">' +
      (L.length ? '<p class="small">Last ' + L.length + ' bills</p>' + rows(L) : '<p class="small">No bills yet. A bill is made automatically when a guest checks out (from 13 Nov 2026 onwards). Open it here to view, send or edit it.</p>') + '</div></div>';
    function wire(box, L) { $$('[data-i]', box).forEach(function (x) { x.onclick = function () { openBill({ stay: L[+x.dataset.i].stay, no: L[+x.dataset.i].no }); }; }); }
    function drawFound() {
      var on = BILLS.q.trim().length > 0, F = $('#b-found', v), A = $('#b-all', v); A.hidden = on; F.hidden = !on; if (!on) { F.innerHTML = ''; return; }
      if (!BILLS.found) { F.innerHTML = '<div class="loading">Searching…</div>'; return; }
      var ql = BILLS.q.trim().toLowerCase(), rc = (RCPT.list || []).map(function (r, i) { return { r: r, i: i }; }).filter(function (o) { return (o.r.guest + ' ' + o.r.no).toLowerCase().indexOf(ql) >= 0; });
      F.innerHTML = (BILLS.found.length ? '<p class="small">' + BILLS.found.length + ' bill' + (BILLS.found.length === 1 ? '' : 's') + ' found</p>' + rows(BILLS.found) : '<p class="note">No bill with this name. A guest who is still staying gets the bill at check-out.</p>') +
        (rc.length ? '<div class="sec-h"><h2>Payment receipts</h2></div><div class="list">' + rc.map(function (o) { return '<button type="button" class="bl bl-btn" data-rcpt="' + o.i + '"><span class="t"><b>' + mark(o.r.guest || '—') + '</b><small>' + esc(o.r.no) + ' · ' + esc(dShort(o.r.at)) + '</small></span><span class="a">' + inr(o.r.paid) + '</span></button>'; }).join('') + '</div>' : '');
      wire(F, BILLS.found); $$('[data-rcpt]', F).forEach(function (x) { x.onclick = function () { openReceipt({ id: RCPT.list[+x.dataset.rcpt].id }); }; });
    }
    $('#bq', v).oninput = function () {
      BILLS.q = this.value; var me = ++BILLS.seq; BILLS.found = null; drawFound(); if (!BILLS.q.trim()) return;
      setTimeout(function () {
        if (me !== BILLS.seq) return;
        api('deskBills', { q: BILLS.q }).then(function (r) { if (me !== BILLS.seq) return; BILLS.found = r.bills; if ($('#b-found', v)) drawFound(); }, function (e) { if (me === BILLS.seq) { BILLS.found = []; drawFound(); toast(errText(e)); } });
      }, 350);
    };
    $('#brf', v).onclick = function () { BILLS.list = null; OWN.list = null; RCPT.list = null; BILLS.q = ''; BILLS.found = null; BILLS.seq++; render(); };
    wireOwnBox(v); wireReceiptsBox(v); wire($('#b-all', v), L); drawFound(); showTab();
    var T = $('.b-tabs', v), bar = $('.bar');
    var top = bar && bar.offsetHeight && /sticky|fixed/.test(getComputedStyle(bar).position) ? bar.offsetHeight : 0; T.style.top = top + 'px';
    $$('[data-bt]', v).forEach(function (b) { b.onclick = function () {
      BILLS.view = b.dataset.bt; showTab(); [document.body, window].forEach(function (sc) { var y = $('#b-all', v).getBoundingClientRect().top - top; if (y < 0) sc.scrollBy({ top: y, behavior: 'instant' }); }); // the new list starts at its first line
    }; });
  }

  /* ---------- Owner's own bills (Owner only): write any bill by hand, nothing is sent from the guest house number ---------- */
  var OWN = { list: null, meta: null };
  function ownBox() {
    if (!owner()) return '';
    if (!OWN.list) {
      api('deskOwnBills').then(function (r) { OWN.list = r.list; OWN.meta = r; if (S.tab === 'bills') render(); }, function (e) { toast(errText(e)); });
      return '<div class="own-box"><div class="hrow"><div><p class="kicker">Owner only · private</p><h2>My own bills</h2></div></div><div class="loading">Loading…</div></div>';
    }
    return '<div class="own-box"><div class="hrow"><div><p class="kicker">Owner only · nobody else sees these</p><h2>My own bills</h2></div><button class="btn btn-gold" type="button" id="own-new">＋ Make a bill</button></div>' +
      (OWN.list.length ? '<div class="list">' + OWN.list.map(function (b, i) {
        return '<button type="button" class="bl bl-btn" data-own="' + i + '"><span class="t"><b>' + esc(b.guest || '—') + '</b><small>' + esc(b.no) + ' · saved ' + esc(tShort(b.at)) + (b.drive ? ' · in Google Drive' : ' · in the app') + '</small></span><span class="a">' + inr(b.total) + '</span></button>';
      }).join('') + '</div>' : '<p class="small">Bills you make here are not in the bill list, not sent from the guest house WhatsApp and not saved unless you choose to.</p>') + '</div>';
  }
  function wireOwnBox(v) {
    var b = $('#own-new', v); if (b) b.onclick = function () { openOwnBill(null); };
    $$('[data-own]', v).forEach(function (x) {
      x.onclick = function () {
        var o = OWN.list[+x.dataset.own]; busy(x, true);
        api('deskOwnBillGet', { id: o.id }).then(function (r) { busy(x, false); openOwnBill({ id: r.id, data: r.data, drive: r.drive }); }, function (e) { busy(x, false); toast(errText(e)); });
      };
    });
  }
  function openOwnBill(saved) {
    var t = S.st.today, H = NikadiBill.HOTEL, meta = OWN.meta || {};
    var d = saved ? saved.data : { no: meta.prefix || '', date: t, url: H.web ? 'https://' + String(H.web).replace(/^https?:\/\//, '') : '', guest: { title: '', name: '', phone: '', email: '', address: '', company: '', gstin: '' },
      room: { no: '', type: (S.st.rooms[0] || {}).type || 'Deluxe Double' }, checkin: t, checkout: addDays(t, 1), nights: 1, guests: 2, booking: '', tariff: 0,
      discounts: [], items: [], payments: [], refunds: [], staff: S.me.name };
    var ownId = saved ? saved.id : '', body = openSheet(saved ? 'My bill · ' + d.no : 'Make a bill (owner only)');
    var types = []; S.st.rooms.forEach(function (r) { if (r.type && types.indexOf(r.type) < 0) types.push(r.type); });
    if (d.room.type && types.indexOf(d.room.type) < 0) types.push(d.room.type);
    var g = d.guest || {};
    function inp(id, val, ph, attr) { return '<input class="input" id="' + id + '" value="' + esc(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (attr || '') + '>'; }
    function rowItem(x) { return '<div class="own-row" data-row="item">' + inp('', x.label, 'What (e.g. Water bottle)').replace('id=""', 'data-f="label"') + inp('', x.qty || 1, 'Qty', ' inputmode="numeric"').replace('id=""', 'data-f="qty"') + inp('', x.rate || '', '₹ each', ' inputmode="decimal"').replace('id=""', 'data-f="rate"') + inp('', x.gst == null ? 5 : x.gst, 'GST %', ' inputmode="numeric"').replace('id=""', 'data-f="gst"') + inp('', x.hsn || '', 'HSN').replace('id=""', 'data-f="hsn"') + '<button type="button" class="own-x" aria-label="Remove">✕</button></div>'; }
    function rowDisc(x) { return '<div class="own-row" data-row="disc">' + inp('', x.label, 'e.g. Member discount').replace('id=""', 'data-f="label"') + inp('', x.amount || '', '₹', ' inputmode="decimal"').replace('id=""', 'data-f="amount"') + '<button type="button" class="own-x" aria-label="Remove">✕</button></div>'; }
    function rowPay(x) { return '<div class="own-row" data-row="pay"><input class="input" type="date" data-f="date" value="' + esc(x.date || t) + '">' + '<select class="input" data-f="method">' + S.st.methods.map(function (m) { return '<option' + (m === x.method ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>' + inp('', x.ref || '', 'Ref. no.').replace('id=""', 'data-f="ref"') + inp('', x.amount || '', '₹', ' inputmode="decimal"').replace('id=""', 'data-f="amount"') + '<button type="button" class="own-x" aria-label="Remove">✕</button></div>'; }
    body.innerHTML = '<div class="note gold"><b>Owner only</b>Every part of this bill can be changed. Nothing is sent from the guest house number. It is saved only if you press Save.</div>' +
      '<h3 class="own-h">Bill</h3><div class="grid2">' + field('Invoice no.', inp('o-no', d.no), true) + field('Invoice date', '<input class="input" type="date" id="o-date" value="' + esc(d.date) + '">') + '</div>' +
      (meta.lastNo ? '<p class="small">Last real bill: ' + esc(meta.lastNo) + '</p>' : '') +
      field('QR code link (what the QR on the bill opens)', inp('o-url', d.url, 'https://… (leave empty for no QR code)', ' inputmode="url"')) +
      '<h3 class="own-h">Billed to</h3>' + '<div class="field"><span>Title</span>' + seg('o-title', ['', 'Mr.', 'Ms.', 'Mrs.', 'Dr.'].map(function (x) { return x || 'None'; }), g.title || 'None') + '</div>' +
      field('Guest name', inp('o-name', g.name), true) + '<div class="grid2">' + field('Mobile', inp('o-phone', g.phone, '', ' inputmode="tel"')) + field('Email', inp('o-email', g.email, '', ' inputmode="email"')) + '</div>' +
      field('Address', inp('o-addr', g.address)) + '<div class="grid2">' + field('Company / billing name', inp('o-co', g.company)) + field('Guest GSTIN', inp('o-gst', g.gstin, '', ' style="text-transform:uppercase"')) + '</div>' +
      '<h3 class="own-h">Stay</h3><div class="grid2">' + field('Room no.', inp('o-room', d.room.no)) + field('Room type', '<select class="input" id="o-type">' + types.map(function (x) { return '<option' + (x === d.room.type ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="grid2">' + field('Check-in', '<input class="input" type="date" id="o-in" value="' + esc(d.checkin) + '">') + field('Check-out', '<input class="input" type="date" id="o-out" value="' + esc(d.checkout) + '">') + '</div>' +
      '<div class="grid2">' + field('Nights', inp('o-n', d.nights, '', ' inputmode="numeric"')) + field('Guests', inp('o-g', d.guests, '', ' inputmode="numeric"')) + '</div>' +
      '<div class="grid2">' + field('Room price per night (₹, incl. GST)', inp('o-rate', d.tariff || '', '', ' inputmode="decimal"'), true) + field('Booking ref.', inp('o-bk', d.booking)) + '</div>' +
      '<h3 class="own-h">Discounts</h3><div id="o-discs">' + (d.discounts || []).map(rowDisc).join('') + '</div><button type="button" class="btn btn-quiet sm" id="o-adddisc">＋ Discount</button>' +
      '<h3 class="own-h">Other items</h3><div id="o-items">' + (d.items || []).map(rowItem).join('') + '</div><button type="button" class="btn btn-quiet sm" id="o-additem">＋ Item</button>' +
      '<h3 class="own-h">Payments received</h3><div id="o-pays">' + (d.payments || []).map(rowPay).join('') + '</div><button type="button" class="btn btn-quiet sm" id="o-addpay">＋ Payment</button>' +
      field('Signed / checked out by (optional)', inp('o-staff', d.staff)) +
      '<div class="calc" id="o-sum"></div>' +
      '<div class="btns"><button class="btn btn-line" type="button" id="o-view">See the bill</button><button class="btn btn-line" type="button" id="o-pdf">PDF</button><button class="btn btn-line" type="button" id="o-msg">Copy bill message</button></div>' +
      '<label class="own-chk"><input type="checkbox" id="o-link"' + (d.url ? '' : ' disabled') + '> Put the QR link in the message (otherwise it says the PDF is attached)</label>' +
      '<div id="o-msgbox"></div>' +
      '<p class="err" id="err" role="alert"></p>' +
      '<div class="btns"><button class="btn btn-gold" type="button" id="o-save">Save in the app</button>' + (meta.canDrive !== false ? '<button class="btn btn-gold" type="button" id="o-drive">Save in app + Google Drive</button>' : '') + '</div>' +
      (saved ? '<p class="small">' + (saved.drive ? 'Saved in Google Drive: <a href="' + esc(saved.drive) + '" target="_blank" rel="noopener">open the PDF</a>. Saving again replaces it.' : 'Saved in the app only.') + ' <button type="button" class="linkbtn danger" id="o-del">Delete this bill</button></p>' : '<p class="small">Don\'t want to keep it? Just close this. Nothing is saved.</p>');
    wireSegs(body);
    function nightsFromDates() { var n = nights($('#o-in', body).value, $('#o-out', body).value); if (n > 0) $('#o-n', body).value = n; }
    $('#o-in', body).addEventListener('change', function () { nightsFromDates(); sum(); }); $('#o-out', body).addEventListener('change', function () { nightsFromDates(); sum(); });
    function addRow(box, html) { var w = document.createElement('div'); w.innerHTML = html; box.appendChild(w.firstChild); sum(); }
    $('#o-adddisc', body).onclick = function () { addRow($('#o-discs', body), rowDisc({})); };
    $('#o-additem', body).onclick = function () { addRow($('#o-items', body), rowItem({})); };
    $('#o-addpay', body).onclick = function () { addRow($('#o-pays', body), rowPay({ method: 'Cash' })); };
    body.addEventListener('click', function (e) { var x = e.target.closest('.own-x'); if (x) { x.parentNode.remove(); sum(); } });
    body.addEventListener('input', function () { sum(); var u = $('#o-url', body).value.trim(), c = $('#o-link', body); c.disabled = !u; if (!u) c.checked = false; });
    function n(v) { v = Number(String(v || '').replace(/[^\d.]/g, '')); return isNaN(v) ? 0 : v; }
    function val(row, f) { var e = $('[data-f="' + f + '"]', row); return e ? e.value.trim() : ''; }
    function collect() {
      var title = segVal(body, 'o-title'); title = title === 'None' ? '' : title;
      return {
        no: $('#o-no', body).value.trim(), date: $('#o-date', body).value || t, url: $('#o-url', body).value.trim(),
        guest: { title: title, name: $('#o-name', body).value.trim(), phone: $('#o-phone', body).value.trim(), email: $('#o-email', body).value.trim(), address: $('#o-addr', body).value.trim(),
          company: $('#o-co', body).value.trim(), gstin: $('#o-gst', body).value.trim().toUpperCase() },
        room: { no: $('#o-room', body).value.trim(), type: $('#o-type', body).value }, checkin: $('#o-in', body).value, checkout: $('#o-out', body).value,
        nights: Math.max(1, Math.round(n($('#o-n', body).value)) || 1), guests: Math.max(1, Math.round(n($('#o-g', body).value)) || 1), booking: $('#o-bk', body).value.trim(), tariff: n($('#o-rate', body).value),
        discounts: $$('[data-row="disc"]', body).map(function (r) { return { label: val(r, 'label') || 'Discount', amount: n(val(r, 'amount')) }; }).filter(function (x) { return x.amount; }),
        items: $$('[data-row="item"]', body).map(function (r) { return { label: val(r, 'label') || 'Item', qty: Math.max(1, n(val(r, 'qty')) || 1), rate: n(val(r, 'rate')), gst: val(r, 'gst') === '' ? 5 : n(val(r, 'gst')), hsn: val(r, 'hsn') }; }).filter(function (x) { return x.label && (x.rate || x.qty); }),
        payments: $$('[data-row="pay"]', body).map(function (r) { return { date: val(r, 'date') || t, label: 'Payment received', method: val(r, 'method'), ref: val(r, 'ref'), amount: n(val(r, 'amount')) }; }).filter(function (x) { return x.amount; }),
        refunds: [], staff: $('#o-staff', body).value.trim()
      };
    }
    function sum() { var c = NikadiBill.compute(collect()); $('#o-sum', body).innerHTML = 'Total <b>' + inr(c.total) + '</b> · received ' + inr(c.paid) + ' · ' + (Math.abs(c.due) < .5 ? 'fully paid' : c.due > 0 ? 'balance ' + inr(c.due) : 'refund ' + inr(-c.due)); }
    function check() { var x = collect(); if (!x.no) return 'Write the invoice number.'; if (!x.guest.name && !x.guest.company) return 'Write the guest name.'; return ''; }
    sum();
    $('#o-view', body).onclick = function () {
      var x = collect(), pv = openSheet('Bill ' + (x.no || ''));
      pv.innerHTML = '<iframe class="own-prev" title="Bill preview"></iframe>';
      var f = $('iframe', pv), doc = f.contentDocument; doc.open(); doc.write(NikadiBill.billHTML(x, { logo: '../img/brand/logo.png' })); doc.close();
    };
    $('#o-pdf', body).onclick = function () {
      var b = this, w = check(); if (w) { $('#err', body).textContent = w; return; } busy(b, true);
      var x = collect();
      NikadiBillPdf.make(x, { base: '' }).then(function (r) {
        busy(b, false);
        return NikadiBillPdf.share(r, NikadiBill.billWhatsApp(x, { link: $('#o-link', body).checked })).then(function (ok) { if (ok !== true && ok !== 'cancel') { NikadiBillPdf.download(r); toast('PDF downloaded'); } });
      }, function (e) { busy(b, false); toast(errText(e)); });
    };
    $('#o-msg', body).onclick = function () {
      var x = collect(), msg = NikadiBill.billWhatsApp(x, { link: $('#o-link', body).checked }), box = $('#o-msgbox', body);
      box.innerHTML = '<textarea class="input own-msg" rows="12" readonly>' + esc(msg) + '</textarea><p class="small">Copied. Paste it in your own WhatsApp with the PDF.</p>';
      var ta = $('textarea', box);
      try { navigator.clipboard.writeText(msg).then(function () { toast('Message copied'); }, function () { ta.select(); document.execCommand('copy'); toast('Message copied'); }); }
      catch (e) { ta.select(); try { document.execCommand('copy'); } catch (e2) {} toast('Select and copy the message'); }
    };
    function save(btn, drive) {
      var w = check(); if (w) { $('#err', body).textContent = w; vibrate(); return; }
      var x = collect(); busy(btn, true); $('#err', body).textContent = '';
      (drive ? NikadiBillPdf.make(x, { base: '' }).then(function (r) { return r.base64(); }) : Promise.resolve(''))
        .then(function (pdf) { return api('deskOwnBillSave', { id: ownId, data: x, drive: !!drive, pdf: pdf || undefined }); })
        .then(function (r) { ownId = r.id; busy(btn, false); OWN.list = null; toast(drive ? 'Saved in the app and in Google Drive' : 'Saved in the app'); closeSheet(); if (S.tab === 'bills') render(); },
          function (e) { busy(btn, false); $('#err', body).textContent = errText(e); vibrate(); });
    }
    $('#o-save', body).onclick = function () { save(this, false); };
    if ($('#o-drive', body)) $('#o-drive', body).onclick = function () { save(this, true); };
    if ($('#o-del', body)) $('#o-del', body).onclick = function () {
      var b = this; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; return; }
      api('deskOwnBillDelete', { id: ownId }).then(function () { OWN.list = null; toast('Bill deleted from the app' + (saved.drive ? ' (the PDF stays in Google Drive)' : '')); closeSheet(); if (S.tab === 'bills') render(); }, function (e) { toast(errText(e)); });
    };
  }

  /* ---------- Change log (owner only, new server): who changed what ---------- */
  var CL = { rows: null, who: '', more: true, people: [] };
  var CL_ACT = { deskCheckIn: 'Check-in', deskCheckOut: 'Check-out', deskUpdateStay: 'Edit stay', deskShift: 'Extend / shift room', deskShiftNow: 'Guest shifted room', deskShiftCancel: 'Room shift cancelled', deskCharge: 'Item added', deskEditCharge: 'Item changed', deskPay: 'Payment', deskRefund: 'Refund', deskVoidPayment: 'Payment cancelled',
    deskPayAmount: 'Payment amount changed', deskPayEdit: 'Payment changed', deskBookingSave: 'Booking', deskBookingConfirm: 'Booking confirmed', deskBookingCancel: 'Booking cancelled', deskBookingCloseEdit: 'Cancellation changed', deskBookingReopen: 'Cancellation reversed', deskBookingUpdate: 'Booking changed', deskRoomStatus: 'Room status', deskServiceDone: 'Housekeeping',
    deskStock: 'Stock', deskExpenseSave: 'Expense', deskCommissionSave: 'Commission', deskCashMove: 'Cash moved', deskOwePay: 'Shop paid', deskOwePayRemove: 'Shop payment removed', deskIdMove: 'ID moved to another room', deskCashCount: 'Cash counted', deskCashRemove: 'Cash entry removed', deskIdSave: 'ID copy', deskItemSave: 'Item / price', deskItemBack: 'Item brought back', deskStaffSave: 'Team', deskApprove: 'Approval', deskKit: 'Free kit', deskBillEdit: 'Bill edited',
    deskOwnBillSave: 'Own bill', timer: 'Automatic (timer)', 'whatsapp-webhook': 'WhatsApp bot', join: 'Member joined (website)', book: 'Booking (website)' };
  function clAct(a) { return CL_ACT[a] || String(a || '').replace(/^desk/, '').replace(/([a-z])([A-Z])/g, '$1 $2') || 'Change'; }
  function clVal(v) { if (v && typeof v === 'object') return v.$d ? String(v.$d).slice(0, 16).replace('T', ' ') : JSON.stringify(v).slice(0, 60); v = String(v == null ? '' : v); return v.length > 60 ? v.slice(0, 60) + '…' : v; }
  var CL_KEYS = ['guest', 'name', 'room', 'item', 'qty', 'amount', 'method', 'total', 'price', 'rate', 'status', 'nights', 'checkin', 'checkout', 'note', 'reason', 'category', 'phone'];
  function clDetail(r) {
    var o = r.after || {}, keys;
    if (r.before && !r.after) return 'Removed' + (r.before.guest ? ': ' + clVal(r.before.guest) : r.before.item ? ': ' + clVal(r.before.item) : '');
    if (o.v) return o.v.filter(function (x) { return x !== '' && x != null; }).slice(0, 5).map(clVal).join(' · ');
    keys = Object.keys(o).filter(function (k) { return !/^(id|at|by|updated|inAt|inBy|outAt|outBy|edited|data|sendAt|_)/.test(k) && o[k] !== '' && o[k] != null; });
    var main = CL_KEYS.filter(function (k) { return keys.indexOf(k) >= 0; }), rest = keys.filter(function (k) { return main.indexOf(k) < 0; });
    return main.concat(rest).slice(0, 7).map(function (k) { return k + ': ' + clVal(o[k]); }).join(' · ');
  }
  function clTime(at) { var d = new Date(at), i = new Date(d.getTime() + 330 * 60000); return i.toISOString().slice(0, 10) + ' ' + i.toISOString().slice(11, 16); }
  function viewChangeLog(v) {
    if (!owner()) { v.innerHTML = '<p class="small">Only the owner can see this.</p>'; return; }
    if (!CL.rows) {
      v.innerHTML = '<div><p class="kicker">Owner only</p><h1>Change log</h1></div><div class="loading">Loading…</div>';
      api('deskChangeLog', { who: CL.who }).then(function (r) { CL.rows = r.rows; CL.people = r.people || []; CL.more = r.rows.length >= 80; if (S.tab === 'changelog') render(); },
        function (e) { v.innerHTML = '<div><p class="kicker">Owner only</p><h1>Change log</h1></div><p class="small">' + (e === 'changelog_unavailable' ? 'The change log starts when the app moves to the new fast server.' : esc(errText(e))) + '</p>'; });
      return;
    }
    var byDay = {}; CL.rows.forEach(function (r) { var d = clTime(r.at).slice(0, 10); (byDay[d] = byDay[d] || []).push(r); });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Owner only · every change, with who did it</p><h1>Change log</h1></div><button class="btn btn-quiet" type="button" id="clrf">Refresh</button></div>' +
      '<div class="att-filters"><select class="input" id="clwho"><option value="">Everyone</option>' + CL.people.map(function (p) { return '<option' + (p === CL.who ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></div>' +
      (CL.rows.length ? Object.keys(byDay).map(function (d) {
        return '<div class="panel"><div class="sec-h"><h2>' + esc(d === S.st.today ? 'Today' : dShort(d)) + '</h2></div><div class="list">' + byDay[d].map(function (r) {
          return '<div class="bl cl-row"><span class="t"><b>' + esc(clAct(r.action)) + ' · ' + esc(r.tab) + '</b><small>' + esc(clDetail(r)) + '</small></span><span class="a"><span class="cl-who">' + esc(r.who || '—') + '</span><time>' + esc(clTime(r.at).slice(11)) + '</time></span></div>';
        }).join('') + '</div></div>';
      }).join('') : '<p class="small">No changes yet.</p>') +
      (CL.more && CL.rows.length ? '<button class="btn btn-line" type="button" id="clmore">Show older</button>' : '');
    $('#clrf', v).onclick = function () { CL.rows = null; render(); };
    $('#clwho', v).onchange = function () { CL.who = this.value; CL.rows = null; render(); };
    var m = $('#clmore', v); if (m) m.onclick = function () {
      busy(m, true);
      api('deskChangeLog', { who: CL.who, before: CL.rows[CL.rows.length - 1].id }).then(function (r) { CL.rows = CL.rows.concat(r.rows); CL.more = r.rows.length >= 80; render(); }, function (e) { busy(m, false); toast(errText(e)); });
    };
  }

  /* ---------- Help: a short guide for each job ---------- */
  var GUIDE = [
    ['Everyone', [
      ['Log in', 'Type your PIN. The app stays logged in on your phone; press Log out when you hand the phone to someone else.'],
      ['Room colours', 'Green = ready · Blue = guest staying · Purple = leaves today · Gold = booked, arriving today · Red = needs cleaning. Tap a room to see or do everything for it.'],
      ['Slow internet?', 'The app keeps working: wait for "Saved" before closing. If something says "Try again", tap the button again; nothing is saved twice.'],
      ['Mistakes', 'Money mistakes (payments, refunds, rates) are corrected, never deleted: tap the payment or item and choose the correction. The owner sees every change.']]],
    ['Housekeeping', [
      ['Guest staying on', 'Housekeeping → the room → Checklist: tick water, towels, dental kit, morning kit, bathroom, both dustbins, floor, bedding. "Housekeeping done" works only when all is ticked.'],
      ['After check-out (red room)', 'Tap the red room → Open cleaning checklist → tick everything fresh → "Room is ready". The room turns green.'],
      ['Extend or shift a guest', 'Open the room → Extend / shift room. Extend in the same room, extend in another room, or shift from a chosen night, at the same price or a different one. When the guest really moves, tap “Shift now” in their room. The bill shows each room with its own nights.'],
      ['Giving items', 'Add item → choose the room and the item (water, dental kit, mattress…). Free items are shown as free; stock goes down by itself.'],
      ['Stock', 'Stock shows what is in storage and what to buy (red). Tell reception when something runs out.']]],
    ['Reception', [
      ['Check-in', 'Tap a green room → Check in a guest: name, phone, guests (+ other names), dates, rate, advance paid, free kit (Morning / Dental). Free stays: Stay = Free stay → whose guest + reference.'],
      ['ID copies', 'Room → ID copies → photo of each ID (front / back). They are cropped and saved to the stay; print 3 people per A4.'],
      ['Payments', 'Room → Take payment (cash / UPI / card / bank). For UPI or bank write the transaction number.'],
      ['Check-out', 'Room → Check out: nights, bill details (email, company, GSTIN) → the bill is made. It goes to the guest by email and WhatsApp 12 hours later, or press "Send bill on WhatsApp" now.'],
      ['Hold a room', 'Rooms (tap a free room), Calendar or Bookings → Hold. Write a rough name, the dates and the rooms. They close on the website too. When the guest comes: open the hold → Guest has arrived → the real name, number and price. Not coming: Release.'],
      ['Show guest', 'Calendar → Show guest: a page you can turn to the guest. It shows which room types are free and the real number of rooms left, without names or money.'],
      ['Bookings', 'Bookings → new / pending / confirmed. Confirm only after the advance is paid; on the day the booking shows on the room in gold.'],
      ['Registration cards', 'Send the guest the “Registration form” message. When they fill it on the website, the card appears in More → Registration cards (gold “New”), linked to their booking. They send their ID photo on WhatsApp. Open it, check it, and tap Mark as checked.'],
      ['Done (check-out folder)', 'In Ready messages → Check-out, bill & review, each guest has a Done button. Send the messages you want, tap Done, then Confirm: the guest leaves the list and the waiting number goes down. Cancel keeps them. Mark all as done clears the whole folder (also with Confirm).'],
      ['Photos of GH', 'More → Photos of GH: the website photos in folders (Deluxe Double, Deluxe Twin, Reception, Common spaces, Building & views). On a phone: tap photos to select, tap Share and choose WhatsApp. On a computer: tap a photo → Copy → paste it in WhatsApp Web, or select several and Download. The same photos are also in Google Drive → Photos of GH.'],
      ['Dummy bookings', 'Rooms screen → the small Dummy switch next to To clean (front desk only). Green = on: tap any free room and it shows as Booked in pink; tap it again to free it. No details to fill. Only the screen changes; real bookings, the website and prices are not affected. Turn the switch off to show the real rooms again.'],
      ['Ready WhatsApp messages', 'WhatsApp → Ready messages (or the gold bar). Folder 1 “Welcome & check-in”: booking confirmed, how to reach us, welcome, anything you need, membership. Folder 2 “Check-out, bill & review”: check-out reminder, bill + review, bill only, thank you + Google review, come again. Tap a message: WhatsApp opens with it written, press send. Edit changes the words first. A tick shows who sent it and when.'],
      ['Cancelled by mistake, or for another reason', 'Open the cancelled booking. “Change the cancellation”: guest cancelled, guest did not come, or we cancelled; the date and the reason. “Reverse the cancellation”: the booking is open again with its advance and rooms. The invoice and the WhatsApp message always follow the latest version.'],
      ['WhatsApp next to the staff app', 'On a computer: Open WhatsApp in the left menu. The first time, follow the steps to connect our number (scan the code with the main guest house phone). After that it stays connected, and every message you tap in this app opens in that window. On a phone: More → WhatsApp → Open WhatsApp.'],
      ['WhatsApp', 'WhatsApp → lists: New enquiry, Advance paid (check the screenshot, then Confirm booking), Checked in, Member. Reply from the app inside 24 hours of the guest\'s last message.'],
      ['Cash: Reception and Office', 'More → Cash shows how much is in Reception and how much in the Office. Cash from guests goes into Reception by itself. When it goes to the office, a manager taps “Collect cash for the office” and chooses the manager who gives it; reception staff cannot give or collect it. For every cash expense choose Reception cash or Office cash.'],
      ['Expenses & commission', 'More → Expenses (with bill photo) and Commission (drivers / brokers with phone number).'],
      ['Needs approval', 'Changing a rate, refunds and payment corrections go to the manager / owner: write the reason and wait for "Approved".']]],
    ['Owner', [
      ['Every day', 'Today: arrivals, money in, balance due. Sales: month and year. Attendance: who was at work, live PC status, change a wrong exit time.'],
      ['Checking', 'Change log: every change with who did it and the before / after. Approvals: money changes from reception.'],
      ['Settings', 'Team and PINs, item prices and stock warnings, the policy text. My own bills: under Bills (only you see them).'],
      ['Safety', 'Every night the data is copied into the Google Sheet and every Sunday a backup copy goes to Drive (Nikadi Guest House Records → Backups). Problems are emailed to the guest house Gmail.']]],
    ['Laundry', [
      ['Taking things', '+ Laundry list: write how many of each item you take. Reception counts and approves; then you can take them.'],
      ['Bringing back', 'Open the list → Bring back: write what you brought. Reception counts and approves. Anything not brought yet shows as "still out".'],
      ['Guest and personal laundry', 'Three folders at the top of the page. Open Guest laundry or Personal laundry: every list has a tag (G1, P1) and one button for the next step. “I am taking these” when you collect, “I brought these back” when you return. The numbers are filled in; change one only if it is different. You can also write a guest list yourself: tap the room, then + for each piece under Wash or Dry wash.'],
      ['Your bill', 'Pieces brought back × the price per piece. You see the month total and what is not paid yet.']]]
  ];
  function viewHelp(v) {
    var role = S.me.role, order = role === 'Laundry' ? [GUIDE.length - 1] : role === 'Owner' ? [3, 2, 1, 0] : role === 'Staff' ? [1, 0] : [2, 1, 0];
    v.innerHTML = '<div><p class="kicker">' + esc(S.me.name) + ' · ' + esc(role) + '</p><h1>Help</h1></div><p class="small">A short guide. Ask the owner if anything is not clear.</p>' +
      order.map(function (i, n) {
        var g = GUIDE[i];
        return '<details class="panel guide"' + (n === 0 ? ' open' : '') + '><summary><h2>' + esc(g[0]) + '</h2></summary><div class="list">' + g[1].map(function (x) {
          return '<div class="bl"><span class="t"><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></span></div>';
        }).join('') + '</div></details>';
      }).join('');
  }

  /* ---------- Attendance (owner only): first and last app opening on the guest house Wi-Fi each day ---------- */
  var ATT = { data: null, range: 'week', name: '' };
  function attRange(k) {
    var t = S.st ? S.st.today : new Date().toISOString().slice(0, 10), y = +t.slice(0, 4), m = +t.slice(5, 7);
    function add(d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
    if (k === 'today') return [t, t];
    if (k === 'week') return [add(t, -6), t];
    if (k === 'month') return [t.slice(0, 8) + '01', t];
    if (k === 'year') return [t.slice(0, 5) + '01-01', t];
    var pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y, last = new Date(Date.UTC(py, pm, 0)).getUTCDate();
    return [py + '-' + String(pm).padStart(2, '0') + '-01', py + '-' + String(pm).padStart(2, '0') + '-' + last];
  }
  function hm(a, b) {
    function t(x) { var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(x || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000 : null; }
    var x = t(a), y = t(b); return x != null && y != null && y >= x ? y - x : null;
  }
  function dur(min) { if (min == null) return '—'; var h = Math.floor(min / 60), m = min % 60; return h + 'h ' + String(m).padStart(2, '0') + 'm'; }
  function clock(st) { var m = /(\d\d):(\d\d)/.exec(String(st || '').slice(11)); if (!m) return '—'; var h = +m[1]; return ((h % 12) || 12) + ':' + m[2] + (h < 12 ? ' AM' : ' PM'); }
  /* a call button next to a name (owner, 9 Dec 2026): tapping it calls the person on the owner's phone */
  function callBtn(phone) { phone = String(phone || '').replace(/\D/g, ''); if (!phone) return ''; var nice = phone.length === 10 ? '+91 ' + phone : '+' + phone;
    return '<a class="callb" href="tel:' + (phone.length === 10 ? '+91' : '+') + phone + '" title="Call ' + nice + '" aria-label="Call ' + nice + '" onclick="event.stopPropagation()"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg></a>'; }
  function visitLine(vs) { if (!vs || vs.length < 2) return ''; return '<small class="visits">' + vs.length + ' visits · ' + vs.map(function (x) { return clock(x.in) + '–' + (x.last && x.mins < 15 ? 'now' : clock(x.out)); }).join(' · ') + '</small>'; }
  var LIVE_T = null;
  function ago(sec) { return sec < 60 ? sec + ' s ago' : Math.round(sec / 60) + ' min ago'; }
  function liveLoad(v) {
    clearTimeout(LIVE_T);
    var box = $('#livebody', v); if (!box) return;
    api('deskLive').then(function (r) {
      if (!box.isConnected) return;
      box.classList.remove('loading');
      box.innerHTML = r.pc.length ? '<div class="list">' + r.pc.map(function (x) {
        return '<div class="bl"><span class="t"><b><span class="live-dot"></span>Open now · ' + esc(x.name) + '</b><small>' + esc(x.role) + ' is logged in · ' + esc(x.dev) + ' · ' + (x.shown ? 'on screen' : 'in the background') + ' · signal ' + ago(x.ago) + '</small></span><span class="a"><span class="ptag k-ok">Live</span></span></div>';
      }).join('') + '</div>'
        : '<div class="bl"><span class="t"><b><span class="live-dot off"></span>The app is not open on the guest house PC</b><small>' + (r.last ? 'Last open: ' + esc(r.last.name) + ' · ' + esc(tShort(r.last.at)) + ' · ' + esc(r.last.dev) : 'No signal from the PC yet. The PC sends one every minute while the app is open (from app version 43).') + '</small></span></div>';
      if (r.others && r.others.length) box.innerHTML += '<p class="small">Also open elsewhere: ' + r.others.map(function (x) { return esc(x.name) + ' (' + esc(x.dev) + (x.wifi ? ', guest house Wi-Fi' : '') + ')'; }).join(' · ') + '</p>';
    }, function () { if (box.isConnected) box.innerHTML = '<p class="small">Could not check right now.</p>'; })
      .then(function () { LIVE_T = setTimeout(function () { if (S.tab === 'attendance' && !document.hidden && $('#livebody')) liveLoad(document); }, 30000); });
  }
  /* the entry and exit list can be folded away; the app remembers the choice on this device */
  function attOpen() { try { return localStorage.getItem('nk-att-fold') !== 'closed'; } catch (e) { return true; } }
  function viewAttendance(v) {
    if (!owner()) { v.innerHTML = '<p class="small">Only the owner can see this.</p>'; return; }
    if (!ATT.data) {
      v.innerHTML = '<div><p class="kicker">Owner only</p><h1>Attendance</h1></div><div class="loading">Loading…</div>';
      var r0 = attRange(ATT.range);
      api('deskAttendance', { from: r0[0], to: r0[1], name: ATT.name }).then(function (r) { ATT.data = r; if (S.tab === 'attendance') render(); }, function (e) { toast(errText(e)); });
      return;
    }
    var d = ATT.data, rows = d.rows, now = rows.filter(function (r) { return r.now; }), today = S.st ? S.st.today : '';
    var tot = {}; rows.forEach(function (r) { var t = tot[r.name] || (tot[r.name] = { days: 0, min: 0, role: r.role }); t.days++; t.min += hm(r.first, r.last) || 0; });
    var byDay = {}; rows.forEach(function (r) { (byDay[r.date] = byDay[r.date] || []).push(r); });
    v.innerHTML = '<div class="hrow"><div><p class="kicker">Owner only · first and last app opening on the guest house Wi-Fi</p><h1>Attendance</h1></div><button class="btn btn-quiet" type="button" id="arf">Refresh</button></div>' +
      (d.wifi.length ? '' : '<div class="bstat k-warn">' + ICON.attendance + '<span><b>Set up first:</b> connect this phone or PC to the guest house Wi-Fi and tap “This device is on the guest house Wi-Fi” at the bottom of this page.</span></div>') +
      '<div class="panel live-pc" id="livepc"><div class="sec-h"><h2>Guest house PC · live</h2><span class="small">updates every 30 seconds</span></div><div id="livebody" class="loading">Checking…</div></div>' +
      '<div class="panel"><div class="sec-h"><h2>At the guest house now</h2><span class="small">app opened on the Wi-Fi in the last 15 min</span></div>' + (now.length ? '<div class="list">' + now.map(function (r) {
        return '<div class="bl"><span class="t"><b>' + esc(r.name) + '</b><small>' + esc(r.role) + ' · came in ' + esc(clock(r.first)) + ' · ' + esc(r.lastDevice || r.device || '') + '</small></span><span class="a">' + callBtn(r.phone) + '<span class="ptag k-ok">On Wi-Fi</span></span></div>';
      }).join('') + '</div>' : '<p class="small">Nobody right now.</p>') + '</div>' +
      (d.noPhone && d.noPhone.length ? '<p class="small" style="margin:2px 2px 10px">No phone saved for the call button: ' + d.noPhone.map(esc).join(', ') + '. Add it in Settings → Team &amp; PINs.</p>' : '') +
      '<div class="att-filters">' + seg('arange', ['Day', 'Week', 'Month', 'Year'], { today: 'Day', week: 'Week', month: 'Month', year: 'Year' }[ATT.range] || 'Week') +
      '<select class="input" id="aname"><option value="">Everyone</option>' + d.people.map(function (p) { return '<option' + (p.name === ATT.name ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      (Object.keys(tot).length ? '<div class="kpis">' + Object.keys(tot).map(function (n) { var t = tot[n]; return '<div class="kpi"><span>' + esc(n) + '</span><b>' + dur(t.min) + '</b><small>' + esc(t.role) + ' · ' + t.days + ' day' + (t.days > 1 ? 's' : '') + ' at work</small></div>'; }).join('') + '</div>' : '') +
      '<details class="panel att-fold" id="attlog"' + (attOpen() ? ' open' : '') + '><summary class="sec-h"><h2>Entry and exit</h2><span class="small">' + esc(dShort(d.from)) + ' – ' + esc(dShort(d.to)) + ' · ' + rows.length + ' entr' + (rows.length === 1 ? 'y' : 'ies') + '</span><span class="att-ch" aria-hidden="true"></span></summary>' +
      (rows.length ? '<div class="tbl-wrap"><table class="tbl att"><thead><tr><th>Person</th><th>Entry</th><th>Exit</th><th class="r">Time</th><th class="r hide-s">Opens</th></tr></thead><tbody>' +
        Object.keys(byDay).map(function (day) {
          return '<tr class="day"><td colspan="5">' + esc(day === today ? 'Today' : dShort(day)) + '</td></tr>' + byDay[day].map(function (r) {
            return '<tr><td><b>' + esc(r.name) + '</b>' + callBtn(r.phone) + '<small>' + esc(r.role) + '</small>' + visitLine(r.visits) + '</td><td>' + esc(clock(r.first)) + '<small class="dev">' + esc(r.device || '') + '</small></td>' +
              '<td><button type="button" class="att-ex" data-ex="' + esc(day + '|' + r.name) + '">' + (r.now ? '<span class="ptag k-ok">Still here</span><small class="dev">last ' + esc(clock(r.last)) + '</small>' : esc(clock(r.last)) + (r.exitSet ? '<small class="dev set">✓ chosen by owner</small>' : r.lastDevice && r.lastDevice !== r.device ? '<small class="dev">' + esc(r.lastDevice) + '</small>' : '')) + '<small class="dev edit">Change exit ›</small></button></td>' +
              '<td class="r">' + dur(hm(r.first, r.last)) + '</td><td class="r hide-s">' + r.opens + '</td></tr>';
          }).join('');
        }).join('') + '</tbody></table></div>' : '<p class="small">No one opened the app on the guest house Wi-Fi in this period.</p>') +
      '<p class="small">Entry = first time the person opened the staff app on the guest house Wi-Fi that day. Exit = the last time (the app also checks in every 10 minutes while it is open on screen). Staff need to be logged in on their phone and open the app when they arrive and before they leave.</p></details>' +
      '<div class="panel"><div class="sec-h"><h2>Guest house Wi-Fi</h2></div>' +
      (d.wifi.length ? '<div class="list">' + d.wifi.map(function (ip) { return '<div class="bl"><span class="t"><b>Saved network</b><small>Internet address ' + esc(ip) + '</small></span><span class="a"><button class="btn btn-quiet sm danger" type="button" data-rm="' + esc(ip) + '">Remove</button></span></div>'; }).join('') + '</div>' : '<p class="small">No Wi-Fi saved yet.</p>') +
      '<button class="btn btn-line" type="button" id="awifi">This device is on the guest house Wi-Fi now: save it</button>' +
      '<p class="small" style="margin:10px 0 6px">Guest house spot (for "At the guest house now", 50 m around it): ' + (d.spot ? 'saved.' : 'not saved yet.') + '</p>' +
      '<button class="btn btn-line" type="button" id="aspot">I am at the guest house: save this phone\'s spot</button><p class="err" id="aerr" role="alert"></p>' +
      (d.others.length ? '<div class="sec-h"><h3>Other networks staff opened the app on</h3></div><p class="small">If your internet provider changes the guest house address (for example after the router restarts), staff on the Wi-Fi show up here. Add it if you know they were at the guest house.</p><div class="list">' +
        d.others.map(function (o) { return '<div class="bl"><span class="t"><b>' + esc(o.name) + '</b><small>' + esc(tShort(o.at)) + ' · ' + esc(o.ip) + '</small></span><span class="a"><button class="btn btn-quiet sm" type="button" data-add="' + esc(o.ip) + '">Add as guest house Wi-Fi</button></span></div>'; }).join('') + '</div>' : '') +
      '</div>';
    wireSegs(v, function () { ATT.range = { 'Day': 'today', 'Week': 'week', 'Month': 'month', 'Year': 'year' }[segVal(v, 'arange')] || 'week'; ATT.data = null; render(); });
    var fold = $('#attlog', v); if (fold) fold.addEventListener('toggle', function () { try { localStorage.setItem('nk-att-fold', fold.open ? 'open' : 'closed'); } catch (e) {} });
    $('#aname', v).onchange = function () { ATT.name = this.value; ATT.data = null; render(); };
    $('#arf', v).onclick = function () { ATT.data = null; render(); };
    liveLoad(v);
    function save(ip, remove, x) {
      busy(x, true); $('#aerr', v).textContent = '';
      api('deskAttendanceWifi', { ip: ip, remove: !!remove }).then(function () { toast(remove ? 'Network removed' : 'Guest house Wi-Fi saved'); ATT.data = null; render(); }, function (e) { busy(x, false); $('#aerr', v).textContent = errText(e); });
    }
    $('#aspot', v).onclick = function () {
      var x = this; busy(x, true); $('#aerr', v).textContent = '';
      getLoc(15000).then(function (g) {
        if (!g.loc) { busy(x, false); $('#aerr', v).textContent = g.locErr === 'denied' ? 'Location is blocked for this app. Allow location and try again.' : 'Could not get the location. Try again outside or near a window.'; return; }
        api('deskAttendancePlace', { loc: g.loc }).then(function () { toast('Guest house spot saved'); ATT.data = null; render(); }, function (e) { busy(x, false); $('#aerr', v).textContent = errText(e); });
      });
    };
    $('#awifi', v).onclick = function () {
      var x = this; busy(x, true);
      publicIp().then(function (ip) { save(ip, false, x); }, function () { busy(x, false); $('#aerr', v).textContent = 'Could not check the network. Check the internet and try again.'; });
    };
    $$('[data-ex]', v).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.ex.split('|'), r = rows.filter(function (x) { return x.date === k[0] && x.name === k[1]; })[0]; if (!r) return;
        var sb = openSheet('Exit · ' + r.name + ' · ' + dShort(r.date)), cur = r.exitSet || '';
        function exList(title, list, none) {
          return '<h3 class="own-h">' + esc(title) + '</h3>' + (list && list.length ? '<div class="list">' + list.map(function (c) {
            return '<button type="button" class="bl bl-btn ex-pick' + (cur === c.at ? ' on' : '') + '" data-at="' + esc(c.at) + '"><span class="t"><b>' + esc(clock(c.at)) + '</b><small>' + esc(c.dev || '') + ' · worked ' + dur(hm(r.first, c.at)) + '</small></span><span class="a">' + (cur === c.at ? '✓ chosen' : 'Use this') + '</span></button>';
          }).join('') + '</div>' : '<p class="small">' + esc(none) + '</p>');
        }
        sb.innerHTML = '<p class="small">Came in at <b>' + esc(clock(r.first)) + '</b>. Pick the real exit time.</p>' +
          exList('Last 3 log-outs on the guest house PC', r.outs, 'No log-out recorded that day.') +
          exList('Last 3 log-ins on the guest house PC', r.ins, 'No log-in recorded that day.') +
          exList('Other records that day (app opens, work entered)', r.choices, 'Nothing else recorded.') +
          (cur ? '<button type="button" class="btn btn-quiet" id="ex-auto">Go back to automatic (last app open ' + esc(clock(r.autoLast)) + ')</button>' : '') +
          '<p class="err" id="exerr" role="alert"></p>';
        function setExit(at, x) {
          busy(x, true);
          var r0 = attRange(ATT.range);
          api('deskAttendanceExit', { date: r.date, name: r.name, at: at, from: r0[0], to: r0[1], name2: ATT.name }).then(function () { toast(at ? 'Exit set to ' + clock(at) : 'Exit is automatic again'); closeSheet(); ATT.data = null; render(); },
            function (e) { busy(x, false); $('#exerr', sb).textContent = errText(e); });
        }
        $$('.ex-pick', sb).forEach(function (x) { x.onclick = function () { setExit(x.dataset.at, x); }; });
        if ($('#ex-auto', sb)) $('#ex-auto', sb).onclick = function () { setExit('', this); };
      };
    });
    $$('[data-rm]', v).forEach(function (b) { b.onclick = function () { save(b.dataset.rm, true, b); }; });
    $$('[data-add]', v).forEach(function (b) { b.onclick = function () { save(b.dataset.add, false, b); }; });
  }

  /* ---------- Employees (owner only): staff/employees.js ---------- */
  function viewEmployees(v) {
    if (!owner()) { v.innerHTML = '<p class="small">Only the owner can see this.</p>'; return; }
    if (!window.NikadiEmp) { v.innerHTML = '<p class="err">Please reload the app.</p>'; return; }
    NikadiEmp.mount(v, { api: api, esc: esc, toast: toast, errText: errText, openSheet: openSheet, closeSheet: closeSheet, field: field, busy: busy, shrinkPhoto: shrinkPhoto,
      today: function () { return S.st ? S.st.today : new Date().toISOString().slice(0, 10); }, render: render, alive: function () { return S.tab === 'employees'; } });
  }
  /* ---------- More (phones) ---------- */
  function viewMore(v) {
    var list = [['whatsapp', 'WhatsApp', 'Guest chats: new enquiries, advance paid, checked in, members'], ['regs', 'Registration cards', 'Guest registration forms filled on the website'], ['photos', 'Photos of GH', 'Room and guest house photos to share on WhatsApp'], ['housekeeping', 'Housekeeping', 'Daily free water and room service checklist'], ['idcopy', 'ID copies', 'Guest ID / passport copies for each room, print on A4'], ['cash', 'Cash', 'Cash in Reception and in the Office, who collected it'], ['expenses', 'Expenses', 'Electricity, supplies, cleaning… with bill photos'], ['commission', 'Commission', 'Drivers and brokers paid, with phone numbers'], ['bills', 'Bills', 'GST invoices: view, print, WhatsApp, email'], ['approvals', approver() ? 'Approvals' : 'My requests', approver() ? 'Money changes from reception' : 'Refunds and corrections you asked for'], ['add', 'Add item', 'Water, dental kit, mattress, late checkout'],
      ['stock', 'Stock', 'What is in storage and what to buy'], ['laundry', 'Laundry', 'Bedding and towels: lists to the laundry, returns, linen count and the laundry bill']].concat(owner() ? [['reports', 'Sales', 'Monthly and yearly sales (owner only)'], ['attendance', 'Attendance', 'Staff entry and exit on the guest house Wi-Fi (owner only)'], ['employees', 'Employees', 'Profiles, documents, bank details and ID cards (owner only)'], ['changelog', 'Change log', 'Who changed what, with before and after (owner only)'], ['settings', 'Settings', 'Team, PINs, prices, policy']] : []).concat([['help', 'Help', 'How to use the app: a short guide for your job']]);
    list = list.filter(function (m) { return m[0] === 'help' || m[0] === 'settings' ? true : m[0] === 'approvals' ? can('approve') || can('money') : m[0] === 'cash' ? can('money') : (S.me.perm ? can(m[0]) : true); });
    v.innerHTML = '<div><p class="kicker">' + esc(S.me.name) + ' · ' + esc(S.me.role) + '</p><h1>More</h1></div><div class="menu">' + list.map(function (m) {
      return '<button type="button" class="menu-item" data-go="' + m[0] + '">' + ICON[m[0]] + '<span><b>' + m[1] + '</b><small>' + m[2] + '</small></span>' + badge(m[0]) + '<i aria-hidden="true">›</i></button>';
    }).join('') + (mgr() ? '<button type="button" class="menu-item" data-owe="1">' + ICON.cash + '<span><b>Shops we owe</b><small>Prasadam and other things bought for guests, not paid to the shop yet</small></span><i aria-hidden="true">›</i></button>' : '') + (approver() ? '<button type="button" class="menu-item" id="m-cpp">' + ICON.cash + '<span><b>Prasadam prices</b><small>Thali, coupon and delivery prices; the website changes too</small></span><i aria-hidden="true">›</i></button>' : '') + '</div><div data-install></div>' + (can('admin') ? '<a class="btn btn-line" href="/admin/" target="_blank" rel="noopener">Website admin: visitors and members</a>' : '') + '<button class="btn btn-quiet" type="button" id="lo">Log out</button><p class="small" style="text-align:center">App version 79</p>';
    installUi($('[data-install]', v));
    $$('[data-go]', v).forEach(function (b) { b.onclick = function () { go(b.dataset.go); }; });
    $$('[data-owe]', v).forEach(function (b) { b.onclick = openOwes; });
    if ($('#m-cpp', v)) $('#m-cpp', v).onclick = function () { var b = this; b.disabled = true; api('deskCoupons', {}).then(function (r) { b.disabled = false; openCouponPrices(r.list); }, function (e) { b.disabled = false; toast(errText(e)); }); };
    $('#lo', v).onclick = function () { logout(false); };
  }

  /* Settings → Who can see what (owner only): the pages and details each role gets. */
  function openPerms() {
    var body = openSheet('Who can see what'), D = null, role = 'Director';
    var G = [['Rooms', [['rooms', 'Rooms board', 'Which rooms are occupied, free or to clean'], ['guest', 'Guest name', 'Who is staying in each room', 1], ['guestphone', 'Guest phone and ID', 'Phone number, email and ID copies', 1],
        ['inroom', 'What\'s in the room', 'Items, water, kits and bedding given to the room', 1], ['checkin', 'Check guests in and out', '', 1]]],
      ['Front desk', [['today', 'Today', 'Arrivals, departures and the day at a glance'], ['calendar', 'Calendar', 'Who stays when'], ['bookings', 'Bookings', 'Take and confirm bookings'], ['bills', 'Bills', 'Make, see and send bills'],
        ['whatsapp', 'WhatsApp', 'Guest chats'], ['regs', 'Registrations', 'Registration cards from the website'], ['photos', 'Photos', 'Room and guest house photos'], ['idcopy', 'ID copies', 'Guests\' ID copies']]],
      ['Money', [['money', 'See prices and money', 'Item prices, room rates, payments, totals'], ['approve', 'Approve money changes', 'Refunds and corrections asked by reception'], ['expenses', 'Expenses', 'Purchase bills and spending'],
        ['commission', 'Commission', 'Agent commission'], ['reports', 'Sales', 'Monthly and yearly sales']]],
      ['Housekeeping', [['housekeeping', 'Housekeeping', 'Cleaning rounds'], ['add', 'Add item', 'Water, kits, mattress to a room (no prices shown when money is off)'], ['stock', 'Stock', 'Storage and what to buy'], ['laundry', 'Laundry', 'Bedding and towels']]],
      ['Office', [['attendance', 'Staff attendance', 'Who came to work'], ['employees', 'Employees', 'Staff details, salaries, ID cards'], ['changelog', 'Change log', 'Every change made in the app'], ['admin', 'Website admin', 'Visitors and members']]]];
    var LBL = { Director: 'Director', Manager: 'Manager', Receptionist: 'Reception', Staff: 'Staff', Laundry: 'Laundry' };
    function draw() {
      var on = D.roles[role].on;
      body.innerHTML = '<div style="display:grid;gap:16px"><div class="seg" id="pr">' + Object.keys(LBL).map(function (k) { return '<button type="button" data-r="' + k + '" aria-pressed="' + (k === role) + '">' + LBL[k] + '</button>'; }).join('') + '</div>' +
        '<p class="small" style="margin:0">Choose what <b>' + esc(role === 'Staff' ? 'Staff (housekeeping)' : role) + '</b> can open in the staff app. Switch something off and it disappears for them; the server also refuses it. You, the Owner, always see everything, and only you can open Settings. Someone with two roles works as one at a time and switches in the app.</p>' +
        G.map(function (g) { return '<div style="display:grid;gap:8px"><span class="label" style="text-transform:uppercase;letter-spacing:.14em">' + g[0] + '</span>' + g[1].map(function (a) {
          return '<label class="toggle"' + (a[3] ? ' style="margin-left:22px"' : '') + '><span><b style="font-weight:500">' + (a[3] ? '↳ ' : '') + esc(a[1]) + '</b>' + (a[2] ? '<br><span class="small">' + esc(a[2]) + '</span>' : '') + '</span><input type="checkbox" data-a="' + a[0] + '"' + (on.indexOf(a[0]) >= 0 ? ' checked' : '') + '></label>';
        }).join('') + '</div>'; }).join('') +
        '<p class="err" id="err" role="alert"></p><div class="btns"><button class="btn btn-line" type="button" id="usual">Back to usual for ' + LBL[role] + '</button><button class="btn btn-gold" type="button" id="save">Save</button></div></div>';
      $('#pr', body).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; role = b.dataset.r; draw(); };
      $('#save', body).onclick = function () {
        var list = $$('[data-a]', body).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.a; });
        submit(this, $('#err', body), 'deskPermSave', { role: role, on: list }, function (r) { D = r; draw(); toast('Saved for ' + LBL[role] + '. They see it at their next refresh.'); });
      };
      $('#usual', body).onclick = function () { submit(this, $('#err', body), 'deskPermSave', { role: role, usual: true }, function (r) { D = r; draw(); toast(LBL[role] + ' is back to the usual pages.'); }); };
    }
    body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskPermGet').then(function (r) { D = r; draw(); }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  function openTeam() {
    var body = openSheet('Team & PINs');
    body.innerHTML = '<div class="loading">Loading…</div>';
    function draw(team) {
      body.innerHTML = '<div class="roles"><p><b>Owner</b> Everything, plus team, PINs and prices.</p><p><b>Director</b> What you choose in Settings → Who can see what.</p><p><b>Manager</b> Everything at the desk, and approves reception\'s money changes.</p>' +
        '<p><b>Receptionist</b> Check-ins, bookings, payments and bills. Cannot change money once recorded: refunds, removing paid items and corrections need a manager\'s approval.</p><p><b>Staff</b> Rooms, add items, cleaning and stock. No money.</p><p><b>Laundry</b> Only the Laundry screen: lists what they take and bring back. Reception counts and approves each time.</p></div>' +
        '<div class="list">' + team.map(function (p, i) {
          return '<div class="bl tap" data-i="' + i + '"><span class="t">' + esc(p.name) + (p.active ? '' : ' · <span class="small">inactive</span>') + '</span><span class="d">' + esc(p.role + (p.role2 ? ' & ' + p.role2 : '')) + ' · PIN ' + esc(p.pin) + (p.phone ? ' · 📞' : '') + '</span><span class="a">Edit</span></div>';
        }).join('') + '</div><button class="btn btn-gold" type="button" id="add">Add a person</button>';
      $$('[data-i]', body).forEach(function (b) { b.onclick = function () { editPerson(team[Number(b.dataset.i)]); }; });
      $('#add', body).onclick = function () { editPerson(null); };
    }
    function editPerson(p) {
      var b2 = openSheet(p ? 'Edit ' + p.name : 'Add a person');
      b2.innerHTML = field('Name', '<input class="input" id="t-name" maxlength="40" value="' + esc(p ? p.name : '') + '">', true) +
        field('PIN (6 digits for Owner and Manager, 4 to 6 for others)', '<input class="input" id="t-pin" inputmode="numeric" maxlength="6" value="' + esc(p ? p.pin : '') + '">', true) +
        field('Phone (for the call button)', '<input class="input" id="t-phone" inputmode="numeric" maxlength="15" placeholder="10-digit mobile" value="' + esc(p && p.phone ? p.phone : '') + '">') +
        '<div class="field"><span>Role</span>' + seg('role', ['Owner', 'Director', 'Manager', 'Receptionist', 'Staff', 'Laundry'], p ? p.role : 'Staff') + '</div>' +
          '<div class="field"><span>Second role (optional)</span>' + seg('role2', ['None', 'Owner', 'Director', 'Manager', 'Receptionist', 'Staff', 'Laundry'], p && p.role2 ? p.role2 : 'None') + '<span class="small">For someone who is two things, e.g. Owner and Director. They switch between the two in the app (tap the role under their name).</span></div>' +
        '<label class="toggle"><span>Active (can log in)</span><input type="checkbox" id="t-act"' + (!p || p.active ? ' checked' : '') + '></label>' +
        '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save</button>';
      wireSegs(b2);
      $('#go', b2).onclick = function () {
        submit(this, $('#err', b2), 'deskTeamSave', { original: p ? p.name : '', name: $('#t-name', b2).value, pin: $('#t-pin', b2).value, role: segVal(b2, 'role'), role2: segVal(b2, 'role2') === 'None' ? '' : segVal(b2, 'role2'), active: $('#t-act', b2).checked, phone: $('#t-phone', b2).value },
          function (r) { toast('Saved'); closeSheet(); draw(r.team); });
      };
    }
    api('deskTeam').then(function (r) { draw(r.team); }, function (e) { body.innerHTML = '<div class="note">' + esc(errText(e)) + '</div>'; });
  }

  function openPrices() {
    var body = openSheet('Items & prices');
    function draw() {
      body.innerHTML = '<div class="list">' + S.st.items.map(function (i, k) {
        return '<div class="bl tap" data-k="' + k + '"><span class="t">' + esc(i.item) + '</span><span class="d">' + (i.group ? esc(i.group) + ' · ' : '') + (i.sell ? 'Can be added to rooms' : 'Supply, not added to rooms') + ' · ' + (i.track ? 'stock counted, warn below ' + i.low : 'not counted') + '</span><span class="a">' + (i.sell ? (Number(i.price) ? inr(i.price) : 'Free') : '—') + '</span></div>';
      }).join('') + '</div><button class="btn btn-gold" type="button" id="add">+ New item</button><div id="i-off"></div>';
      $$('[data-k]', body).forEach(function (b) { b.onclick = function () { editItem(S.st.items[Number(b.dataset.k)], '', draw); }; });
      $('#add', body).onclick = function () { editItem(null, '', draw); };
      hiddenItems($('#i-off', body), draw);
    }
    draw();
  }
  /* items switched off: tap one to bring it back */
  function hiddenItems(box, done) {
    if (!box || !owner()) return;
    api('deskLists').then(function (r) {
      var l = r.lists.itemsOff; if (!box.isConnected || !l.length) return;
      box.innerHTML = '<p class="small">Removed items (tap to bring back): ' + l.map(function (n) { return '<button class="linkbtn" type="button" data-off="' + esc(n) + '">' + esc(n) + '</button>'; }).join(' · ') + '</p>';
      $$('[data-off]', box).forEach(function (b) { b.onclick = function () { busy(b, true); api('deskItemBack', { item: b.dataset.off }).then(function () { toast(b.dataset.off + ' is back'); refresh().then(done); }, function (e) { busy(b, false); toast(errText(e)); }); }; });
    }, function () {});
  }
  /* new item, or change one: used from Stock, Add item and Settings */
  function editItem(it, group, done) {
    var b2 = openSheet(it ? it.item : 'New item'), g = it ? it.group || '' : group || '';
    b2.innerHTML = field('Item name', '<input class="input" id="i-name" maxlength="40" value="' + esc(it ? it.item : '') + '"' + (it ? '' : ' placeholder="e.g. Paper bowl"') + '>', true) +
      '<div class="field"><span>Folder in Stock</span>' + seg('i-g', ['Supplies', 'Others'], g === 'Others' ? 'Others' : 'Supplies') + '<small class="small">Others: use-and-throw things like plates and spoons, chosen several together in Add item.</small></div>' +
      field('Price for the guest (₹, 0 = free)', '<input class="input" id="i-price" inputmode="numeric" value="' + (it ? it.price : 0) + '">', true) +
      '<label class="toggle"><span>Can be added to a room</span><input type="checkbox" id="i-sell"' + (!it || it.sell ? ' checked' : '') + '></label>' +
      '<label class="toggle"><span>Count this item in stock</span><input type="checkbox" id="i-track"' + (!it || it.track ? ' checked' : '') + '></label>' +
      (it ? '' : field('How many do you have now', '<input class="input" id="i-st" inputmode="numeric" placeholder="0">')) +
      field('Warn when stock is below', '<input class="input" id="i-low" inputmode="numeric" value="' + (it ? it.low : 0) + '">') +
      field('Free every day for each staying room (housekeeping gives it from the 2nd day; 0 = none)', '<input class="input" id="i-daily" inputmode="numeric" value="' + (it ? it.daily || 0 : 0) + '">') +
      '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" id="go" type="button">Save</button>' +
      (it ? '<button class="btn btn-quiet sm danger" type="button" id="i-del">Remove this item</button><p class="small">Old bills and records keep it. You can bring it back any time.</p>' : '');
    wireSegs(b2);
    function send(btn, active) {
      submit(btn, $('#err', b2), 'deskItemSave', { original: it ? it.item : '', item: active ? $('#i-name', b2).value : it.item, price: $('#i-price', b2).value.replace(/\D/g, '') || '0', group: segVal(b2, 'i-g'),
        track: $('#i-track', b2).checked, sell: $('#i-sell', b2).checked, low: $('#i-low', b2).value.replace(/\D/g, ''), daily: $('#i-daily', b2).value.replace(/\D/g, '') || '0', active: active, stock: it ? 0 : Number($('#i-st', b2).value.replace(/\D/g, '')) || 0 },
        function () { toast(active ? 'Saved' : it.item + ' removed'); closeSheet(); refresh().then(function () { if (done) done(); }); });
    }
    $('#go', b2).onclick = function () { send(this, true); };
    if ($('#i-del', b2)) $('#i-del', b2).onclick = function () { if (this.dataset.sure !== '1') { this.dataset.sure = '1'; this.textContent = 'Sure? Tap again to remove'; return; } send(this, false); };
  }

  /* ---------- Lists the owner edits (kept on the server; everyone's app gets them at once) ---------- */
  var LISTS = {
    cats: ['Expense types', 'The kinds of expense in “Add expense”.'], types: ['Commission: who is it', 'The choices when you add a commission.'],
    stay: ['Housekeeping ticks: guest staying', 'Lines staff must tick for a room where the guest stays on.'], out: ['Housekeeping ticks: after check-out', 'Lines staff must tick when a room is cleaned after check-out.'],
    hosts: ['Free stay: whose guest', 'The names to choose from for a free stay.']
  };
  function editList(key, done) {
    var body = openSheet(LISTS[key][0]); body.innerHTML = '<div class="loading">Loading…</div>';
    api('deskLists').then(function (r) {
      var v = r.lists[key], groups = key === 'cats' ? Object.keys(v) : [''];
      function row(n) { return '<div class="le-row"><input class="input" maxlength="60" value="' + esc(n) + '"><button type="button" class="btn btn-quiet" data-del aria-label="Remove">✕</button></div>'; }
      body.innerHTML = '<p class="small">' + LISTS[key][1] + ' Change a name, tap ✕ to take one out, or add your own. Old entries stay as they are.' + (key === 'stay' || key === 'out' ? ' Water, towels, bedding and kits also count stock, so they always stay in the checklist.' : '') + '</p>' +
        groups.map(function (g, k) { return '<div class="le" data-g="' + k + '">' + (g ? '<h3>' + esc(g) + '</h3>' : '') + '<div class="le-in">' + (g ? v[g] : v).map(row).join('') + '</div><button type="button" class="linkbtn" data-add>+ Add</button></div>'; }).join('') +
        '<p class="err" id="err" role="alert"></p><button class="btn btn-gold big-cta" type="button" id="go">Save</button>';
      body.onclick = function (e) {
        if (e.target.closest('[data-del]')) e.target.closest('.le-row').remove();
        if (e.target.closest('[data-add]')) { var box = $('.le-in', e.target.closest('.le')); box.insertAdjacentHTML('beforeend', row('')); $('input', box.lastElementChild).focus(); }
      };
      $('#go', body).onclick = function () {
        var get = function (k) { return $$('.le[data-g="' + k + '"] input', body).map(function (i) { return i.value.trim(); }).filter(Boolean); }, val = key === 'cats' ? {} : get(0);
        if (key === 'cats') groups.forEach(function (g, k) { val[g] = get(k); });
        submit(this, $('#err', body), 'deskLists', { key: key, value: val }, function () { toast('Saved for everyone'); closeSheet(); EXP.data = null; COM.data = null; refresh().then(function () { if (done) done(); }); });
      };
    }, function (e) { body.innerHTML = '<p class="err">' + esc(errText(e)) + '</p>'; });
  }
  function listLink(key, label) { return owner() ? '<p class="small"><button class="linkbtn" type="button" data-list="' + key + '">' + label + '</button></p>' : ''; }
  function wireLists(v) { $$('[data-list]', v).forEach(function (b) { b.onclick = function () { editList(b.dataset.list, function () { if (S.tab !== 'settings') render(); }); }; }); }

  /* ---------- boot ---------- */
  if (S.token && S.me) start(); else renderLogin();
})();
