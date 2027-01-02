/* Runs the Nikadi server code against an in-memory copy of the database (same rules as the SQL functions). */
process.env.SUPABASE_URL = 'https://test.local'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'x';
const DB = { records: [], next: 1, versions: {}, kv: {}, archive: [] };
let calls = { sync: 0, commit: 0, bridge: [] , fetch: [] };
globalThis.NK_TEST_RPC = async (fn, a) => {
  if (fn === 'nk_sync') { calls.sync++; const rows = {}; for (const t of Object.keys(DB.versions)) { if ((a.skip || []).includes(t)) continue; if (a.have[t] == null || a.have[t] !== DB.versions[t]) rows[t] = DB.records.filter(r => r.tbl === t).map(r => [r.rid, JSON.parse(JSON.stringify(r.data))]); } return { versions: { ...DB.versions }, kv: { ...DB.kv }, rows }; }
  if (fn === 'nk_load') { const rows = {}; for (const t of a.tbls) rows[t] = DB.records.filter(r => r.tbl === t).map(r => [r.rid, JSON.parse(JSON.stringify(r.data))]); return { versions: { ...DB.versions }, rows }; }
  if (fn === 'nk_find_old') { const r = DB.archive.filter(r => r.tbl === a.t && String(r.data[a.field]) === a.val).pop(); return r ? [r.rid, r.data] : null; }
  if (fn === 'nk_changelog') return [{ id: 5, at: new Date().toISOString(), who: 'Owner', action: 'deskCheckIn', tbl: 'stays', after: { guest: 'X', room: 1 } }];
  if (fn === 'nk_reset') { DB.records = []; DB.versions = {}; return null; }
  if (fn === 'nk_commit') {
    calls.commit++;
    const bad = Object.keys(a.expect || {}).filter(t => (DB.versions[t] || 0) !== a.expect[t]);
    if (bad.length) return { conflict: bad };
    const ids = [], touched = new Set();
    for (const o of a.ops) {
      if (o.op === 'kv') { if (o.v == null) delete DB.kv[o.k]; else DB.kv[o.k] = o.v; continue; }
      touched.add(o.t);
      if (o.op === 'add') { const rid = DB.next++; DB.records.push({ rid, tbl: o.t, data: JSON.parse(JSON.stringify(o.data)) }); ids.push(rid); }
      else { const i = DB.records.findIndex(r => r.rid === o.rid); if (i < 0) continue;
        if (o.op === 'set') Object.assign(DB.records[i].data, JSON.parse(JSON.stringify(o.patch)));
        else if (o.op === 'put') DB.records[i].data = JSON.parse(JSON.stringify(o.data));
        else { if (o.op === 'arch') DB.archive.push(DB.records[i]); DB.records.splice(i, 1); } }
    }
    const versions = {}; for (const t of touched) { DB.versions[t] = (DB.versions[t] || 0) + 1; versions[t] = DB.versions[t]; }
    return { ids, versions };
  }
  throw new Error('rpc ' + fn);
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const body = init && typeof init.body === 'string' ? JSON.parse(init.body) : null;
  if (body && body.action === 'nkBridge') { calls.bridge.push(body.fn); const res = body.fn === 'deskGetPhoto_' ? 'data:image/jpeg;base64,AAA' : body.fn === 'deskSavePhoto_' ? 'DRIVEFILE1' : body.fn === 'deskStayFolder_' ? 'FOLDER1' : true;
    return new Response(JSON.stringify({ ok: true, result: res }), { headers: { 'content-type': 'application/json' } }); }
  if (String(url).includes('/storage/v1/object/files/claims/')) { const k = String(url).split('/claims/')[1]; calls.claims = calls.claims || {}; if (calls.claims[k]) return new Response('{"statusCode":"409","error":"Duplicate","message":"The resource already exists"}', { status: 400 }); calls.claims[k] = 1; return new Response('{}'); }
  calls.fetch.push(url);
  if (String(url).includes('gstinapi.in')) { calls.gst = (calls.gst || 0) + 1; const g = String(url).split('/').pop(); if (init.headers['x-api-key'] !== 'gak_test_key_1234') return new Response('{"success":false}', { status: 401 });
    if (g.startsWith('19AAACI1681G1Z')) return new Response(JSON.stringify({ success: true, credits_remaining: 74, data: { legal_name: 'TEST COMPANY LIMITED', trade_name: 'TEST SHOP', status: 'Active', address: '1, Park Street, Kolkata', pincode: '700016' } }), { headers: { 'content-type': 'application/json' } });
    return new Response('{"success":false,"error":"not found"}', { status: 404, headers: { 'content-type': 'application/json' } }); }
  return new Response(JSON.stringify({ id: 'wamid.TEST' }), { headers: { 'content-type': 'application/json' } });
};
const M = await import('/home/claude/nikadi-website/supabase/functions/api/index.js');
// seed: like a fresh Sheet (defaults) + membership tabs with headings
const seed = [];
const g = await import('/home/claude/nikadi-website/supabase/functions/api/index.js');
// use the code's own defaults via a tiny run: DESK_DEFAULTS is a global inside the module, so seed through a migrate-like commit
const defaults = JSON.parse(JSON.stringify((await (async () => { const s = await M.nkServe(new Request('https://x/?__get=1', { method: 'GET' })); return {}; })())));
async function call(action, data = {}, q = '') {
  const r = await M.nkServe(new Request('https://test.local/functions/v1/api' + q, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data)) }));
  return r.json();
}
// put defaults: rooms / items / staff / config straight into the DB
const ops = [];
const rooms = Array.from({ length: 11 }, (_, i) => ({ room: i + 1, type: i % 2 ? 'Deluxe Double' : 'Deluxe Twin', beds: '2 beds', rate: 3000, status: 'Ready', stay: '', updated: '', by: '' }));
rooms.forEach(o => ops.push({ op: 'add', t: 'rooms', data: o }));
[{ item: 'Water bottle', price: 20, track: 'Yes', stock: 100, low: 20, active: 'Yes', sell: 'Yes' }, { item: 'Dental kit', price: 30, track: 'Yes', stock: 20, low: 5, active: 'Yes', sell: 'Yes' }].forEach(o => ops.push({ op: 'add', t: 'items', data: o }));
[{ name: 'Owner', pin: '1111', role: 'Owner', active: 'Yes' }, { name: 'Reception', pin: '2222', role: 'Manager', active: 'Yes' }].forEach(o => ops.push({ op: 'add', t: 'staff', data: o }));
for (const t of ['stays', 'bookings', 'charges', 'payments', 'requests', 'bills', 'stocklog', 'sessions']) ops.push({ op: 'add', t, data: {} });
ops.push({ op: 'add', t: 'sheet:Members', data: { v: ['Phone', 'Name', 'Email', 'City', 'Date of birth', 'Joined', 'Points', 'Lifetime points', 'Status', 'Note', 'Password (hashed)', 'Tier', 'Platinum Plus until', 'Nights (last 2 years)', 'Nights (all time)'] } });
ops.push({ op: 'add', t: 'sheet:Transactions', data: { v: ['Date', 'Phone', 'Name', 'Type', 'Amount (₹)', 'Points', 'Balance', 'Note', 'By'] } });
ops.push({ op: 'add', t: 'sheet:Otps', data: { v: ['Phone', 'Hash', 'Purpose', 'Expires', 'Attempts', 'Payload'] } });
ops.push({ op: 'add', t: 'sheet:Sessions', data: { v: ['Token', 'Phone', 'Role', 'Expires'] } });
ops.push({ op: 'add', t: 'sheet:Settings', data: { v: ['Key', 'Value', 'What it means'] } });
await globalThis.NK_TEST_RPC('nk_commit', { ops, expect: {} });
// remove the empty placeholder rows
DB.records = DB.records.filter(r => Object.keys(r.data).length);
DB.kv['p:NK_TEST_MODE'] = '1';
const t0 = Date.now();
const login = await call('deskLogin', { pin: '1111' });
console.log('login', login.ok, login.me);
const tok = login.token;
const st = await call('deskState', { token: tok });
console.log('state', st.ok, st.rooms && st.rooms.length, 'rooms; error:', st.error);
const ci = await call('deskCheckIn', { token: tok, room: 1, guest: 'Test Guest', phone: '9876543210', guests: 2, checkin: st.today, checkout: st.today.slice(0, 8) + String(+st.today.slice(8) + 1).padStart(2, '0'), rate: 2500, advance: 1000, method: 'Cash', kit: 'Dental kit' });
console.log('checkin', ci.ok, ci.error || (ci.stay && ci.stay.balance));
const ch = await call('deskCharge', { token: tok, room: 1, item: 'Water bottle', qty: 2 });
console.log('charge', ch.ok, ch.error || '');
const st2 = await call('deskState', { token: tok });
console.log('room1', st2.rooms[0].status, st2.rooms[0].stay && st2.rooms[0].stay.guest, 'items', st2.items.map(i => i.item + ':' + i.stock).join(','));
const join = await call('join', { name: 'Ravi Kumar', phone: '9123456780', city: 'Kolkata', email: '' });
console.log('website join', JSON.stringify(join).slice(0, 160));
const cfg = await call('config', {});
console.log('website config', cfg.ok, Object.keys(cfg).slice(0, 6).join(','));
const out = await call('deskCheckOut', { token: tok, id: ci.stay.id, nights: 1 });
console.log('checkout', out.ok, out.error || (out.bill && out.bill.no));
console.log('calls', JSON.stringify({ sync: calls.sync, commit: calls.commit, bridge: calls.bridge, fetch: calls.fetch.length }), 'ms', Date.now() - t0);
console.log('db rows', DB.records.length, 'versions', JSON.stringify(DB.versions));

// change log (owner)
const cl = await call('deskChangeLog', { token: tok });
console.log('changelog', cl.ok, cl.error || cl.rows.length, cl.rows && cl.rows[0].tab);
// timer
DB.kv['p:NK_CRON_KEY'] = 'k1';
const cr = await call('nkCron', { key: 'k1', force: true, opts: { archive: false } });
console.log('cron', JSON.stringify(cr).slice(0, 200));
// WhatsApp webhook: a guest says hi
Object.assign(DB.kv, { 'p:YC_HOOK_KEY': 'hook1', 'p:YC_API_KEY': 'ycKEY', 'p:YC_FROM': '+917501101137' });
const ev = { id: 'ev1', type: 'whatsapp.inbound_message.received', whatsappInboundMessage: { id: 'm1', from: '+919812345678', customerProfile: { name: 'Asha' }, type: 'text', text: { body: 'Hi' } } };
const before = calls.fetch.length;
const wh = await M.nkServe(new Request('https://test.local/functions/v1/api?yc=hook1', { method: 'POST', body: JSON.stringify(ev) })).then(r => r.json());
console.log('webhook', JSON.stringify(wh), 'ycloud calls', calls.fetch.length - before, calls.fetch.slice(before).map(u => String(u).replace('https://api.ycloud.com/v2/', '')).join(','));
const chats = await call('deskWaChats', { token: tok });
console.log('chats', chats.ok, chats.error || JSON.stringify(chats).slice(0, 160));

// same inbound message delivered twice at the same moment, assistant ON: only one reply
DB.records.push({ rid: DB.next++, tbl: 'config', data: { key: 'waBot', value: 'on' } }); DB.versions.config = (DB.versions.config || 0) + 1;
const ev2 = { id: 'ev2', type: 'whatsapp.inbound_message.received', whatsappInboundMessage: { id: 'm2', wamid: 'wamid.DUP1', from: '+919812345679', customerProfile: { name: 'Bina' }, type: 'text', text: { body: 'Hi' } } };
delete DB.kv['p:NK_TEST_MODE'];
const b2 = calls.fetch.length;
await Promise.all([1, 2].map(() => M.nkServe(new Request('https://test.local/functions/v1/api?yc=hook1', { method: 'POST', body: JSON.stringify(ev2) })).then(r => r.json())));
console.log('double webhook → ycloud sends', calls.fetch.length - b2, '(want 1 set of replies, not 2)', calls.fetch.slice(b2).map(u => String(u).replace('https://api.ycloud.com/v2/', '')).join(','));
console.log('claims', Object.keys(calls.claims || {}).join(','));
DB.kv['p:NK_TEST_MODE'] = '1';
// a waiting welcome message, two timer runs at the same moment, automatic messages ON: sent once
delete DB.kv['p:NK_TEST_MODE'];
DB.records.push({ rid: DB.next++, tbl: 'config', data: { key: 'waAuto', value: 'on' } }); DB.versions.config++;
const nowS = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
DB.records.push({ rid: DB.next++, tbl: 'wa', data: { id: 'W-dup', at: nowS, sendAt: nowS, to: '9812345670', name: 'Chandan', kind: 'welcome', ref: ci.stay.id, status: 'Waiting', info: '' } }); DB.versions.wa = (DB.versions.wa || 0) + 1;
const b3 = calls.fetch.length;
const r3 = await Promise.all([1, 2].map(() => call('nkCron', { key: 'k1', force: true, opts: { archive: false } })));
console.log('double timer → ycloud sends', calls.fetch.length - b3, '(want 1)', JSON.stringify(r3.map(r => r.out && r.out.due && r.out.due.sent)), JSON.stringify(DB.records.find(r => r.data.id === 'W-dup').data));
DB.kv['p:NK_TEST_MODE'] = '1';
// automatic sending off: messages wait for the owner / a manager to send by hand
DB.records.filter(r => r.tbl === 'config' && r.data.key === 'waAuto').forEach(r => r.data.value = 'off'); DB.versions.config++;
const st3 = await call('deskState', { token: tok });
const ci3 = await call('deskCheckIn', { token: tok, room: 5, guest: 'Hand Send', phone: '9876500011', guests: 1, checkin: st3.today, checkout: st3.today.slice(0, 8) + String(+st3.today.slice(8) + 1).padStart(2, '0'), rate: 3000, advance: 0, method: 'Cash', waOk: 'Yes', waOffers: 'Yes' });
const ts = await call('deskWaToSend', { token: tok });
console.log('to send', ci3.ok || ci3.error, ts.ok, (ts.list || []).map(m => m.kind + ':' + m.phone).join(','), 'state count', (await call('deskState', { token: tok })).waToSend);
console.log('text', JSON.stringify((ts.list || [])[0] && ts.list[0].text).slice(0, 120));
const hd = await call('deskWaHandDone', { token: tok, id: ts.list[0].id, type: ts.list[0].type });
console.log('after done', hd.ok, hd.list.length);
const rec = await call('deskLogin', { pin: '2222' });
console.log('manager login role', rec.me && rec.me.role);
const kit = await call('deskWaKit', { token: tok });
console.log('kit', kit.ok, 'in', kit.in.length, kit.in.map(g => g.name + ':' + g.msgs.map(m => m.kind).join('/')).join(' | '), 'out', kit.out.length, kit.out.map(g => g.name + ':' + g.msgs.map(m => m.kind).join('/')).join(' | '));
const ks = await call('deskWaKitSent', { token: tok, ref: kit.in[0].key, kind: 'welcome', phone: kit.in[0].phone, name: kit.in[0].name });
console.log('kit sent', ks.ok, ks.in[0].msgs.find(m => m.kind === 'welcome').sent);
const st4 = await call('deskState', { token: tok });
const eq = await call('deskWaEnquiry', { token: tok, phone: '9812300000', name: 'Gopal Das', checkin: st4.today, checkout: '', nights: 2, rooms: 1, type: 'Deluxe Twin' });
console.log('enquiry', eq.ok, eq.phone, eq.msgs.map(m => m.kind).join('/'));
console.log(eq.msgs.find(m => m.kind === 'rooms').text);
console.log(eq.msgs.find(m => m.kind === 'advance').text.slice(0, 160));
const k2 = await call('deskWaKit', { token: tok }); console.log('enq folder', k2.enq.length);
const rg = await call('deskGuestRegister', { name: 'Gopal Das', phone: '9876500011', email: 'g@x.in', checkin: st4.today, checkout: st4.today, fields: [['Full name', 'Gopal Das'], ['Address', 'Kolkata'], ['ID type', 'Aadhaar']], people: ['Radha | Age: 30 | wife | ID: -'] });
const rl = await call('deskRegistrations', { token: tok });
console.log('reg', rg.ok, rl.ok, rl.list.length, rl.list[0].fields.length, rl.list[0].status, (await call('deskState', { token: tok })).regNew);
const bk = await call('deskBookingRequest', { guest: 'Mr Anil Kumar Saha', phone: '9800011122', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: st4.today.slice(0, 8) + '28', checkout: st4.today.slice(0, 8) + '30', waOk: true });
const k3 = await call('deskWaKit', { token: tok });
console.log('advpending', bk.ok, k3.enq.length, '\n' + (k3.enq[0] && k3.enq[0].msgs[0].text));
const dm1 = await call('deskDummy', { token: tok, on: true });
const dm2 = await call('deskDummy', { token: tok, rooms: [1, 5, 6, 99] });
console.log('dummy', JSON.stringify(dm1), JSON.stringify(dm2), JSON.stringify((await call('deskState', { token: tok })).dummy));
const k5 = await call('deskWaKit', { token: tok }); const og = k5.out[0];
const c1 = (await call('deskState', { token: tok })).waToSend;
const dn = await call('deskWaKitDone', { token: tok, folder: 'out', refs: [og.key] });
console.log('done', dn.ok, 'still listed', !!dn.out.find(g => g.key === og.key), 'count', c1, '->', (await call('deskState', { token: tok })).waToSend);
const k6 = await call('deskWaKit', { token: tok }); console.log('gen', k6.gen.length, '\n' + k6.gen.find(m => m.kind === 'grooms').text);
const bkc = await call('deskBookingRequest', { guest: 'Sita Ram Ghosh', phone: '9800022233', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Twin', checkin: st4.today.slice(0, 8) + '27', checkout: st4.today.slice(0, 8) + '28', waOk: true });
const cc = await call('deskBookingCancel', { token: tok, id: bkc.id || (bkc.booking && bkc.booking.id), reason: 'test' });
const k7 = await call('deskWaKit', { token: tok }); const cg = k7.enq.find(g => g.cancelled);
console.log('cancel', cc.ok || cc.error, !!cg, cg && cg.msgs.map(m => m.kind).join('/'), '\n' + (cg && cg.msgs[0].text));
const sav = await call('deskSiteAvailability', { days: 30 });
console.log('siteAvailability', sav.ok || sav.error, sav.days && sav.days.length, sav.types, sav.days && JSON.stringify(sav.days.filter(x => Object.values(x.t).some(v => v !== 'free')).slice(0, 3)));
if (!sav.ok || sav.days.length !== 30) throw new Error('siteAvailability broken');
const dShow = sav.days[5].d, tShow = sav.types[0];
const ss1 = await call('deskSiteShow', { token: tok, day: dShow, type: '*', show: 'full' });
const sav2 = await call('deskSiteAvailability', { days: 30 });
const ss2 = await call('deskSiteShow', { token: tok, day: dShow, type: tShow, show: 'fill' });
const sav3 = await call('deskSiteAvailability', { days: 30 });
const calS = await call('deskCalendar', { token: tok, from: dShow, days: 3 });
const ss3 = await call('deskSiteShow', { token: tok, day: dShow, type: '*', show: 'auto' });
const sav4 = await call('deskSiteAvailability', { days: 30 });
const ssBad = await call('deskSiteShow', { day: dShow, type: '*', show: 'full' });
console.log('siteShow', ss1.ok || ss1.error, JSON.stringify(sav2.days[5].t), JSON.stringify(sav3.days[5].t), JSON.stringify(calS.site), JSON.stringify(sav4.days[5].t), 'noLogin:', ssBad.error);
if (!Object.values(sav2.days[5].t).every(v => v === 'full') || sav3.days[5].t[tShow] !== 'fill' || !calS.site[dShow] || Object.values(sav4.days[5].t).some(v => v !== 'free') || ssBad.ok) throw new Error('siteShow broken');
// ---- housekeeping: water count and extra bedding/towels ----
{
  const st0 = await call('deskState', { token: tok });
  const hkLine = st0.hk.stay.find(l => l[0] === 'water');
  const lx0 = await call('deskLinenExtra', { token: tok });
  console.log('hk water line', JSON.stringify(hkLine), 'linenExtra', lx0.ok || lx0.error, 'rooms', (lx0.rooms || []).length, 'items', (lx0.items || []).length);
  if (!hkLine[2] || hkLine[2][0] !== 'No water needed' || !lx0.ok) throw new Error('hk water / linenExtra broken');
  if (lx0.rooms.length) {
    const rn = lx0.rooms[0].room, t0 = lx0.items.find(i => i.item === 'Towel').store;
    const g = await call('deskLinenExtra', { token: tok, room: rn, items: { 'Towel': 2, 'Hand towel': 1 } });
    const given = g.rooms.find(r => r.room === rn).given;
    const back = await call('deskLinenExtra', { token: tok, back: given[0].id, unused: true });
    console.log('extra given', JSON.stringify(given.map(x => x.qty + 'x' + x.item)), 'store towel', t0, '->', g.items.find(i => i.item === 'Towel').store, 'after back', back.rooms.find(r => r.room === rn).given.length);
    if (given.length !== 2 || back.rooms.find(r => r.room === rn).given.length !== 1) throw new Error('linenExtra give/back broken');
  }
}
// ---- tonight's late price ----
{
  const s1 = await call('deskSiteAvailability', { days: 7 });
  const hourIst = new Date(Date.now() + 330 * 60000).getUTCHours();
  console.log('tonight deal at IST hour', hourIst, JSON.stringify(s1.deal));
  if (hourIst < 18 && s1.deal) throw new Error('deal before 6 pm');
}
// ---- reverse check-in ----
{
  const st = await call('deskState', { token: tok });
  const ready = st.rooms.filter(r => r.status === 'Ready').map(r => r.room);
  console.log('ready rooms for undo test', ready.length);
  if (ready.length >= 3) {
    const t0 = st.today, t2 = new Date(Date.parse(t0) + 2 * 864e5).toISOString().slice(0, 10);
    // walk-in, reversed from the room
    const ci = await call('deskCheckIn', { token: tok, room: ready[0], guest: 'Undo Walkin', guests: 2, checkin: t0, checkout: t2, rate: 3000 });
    const sid = ci.stay && ci.stay.id;
    const u1 = await call('deskUndoCheckin', { token: tok, id: sid, reason: 'test mistake' });
    const st1 = await call('deskState', { token: tok });
    console.log('walk-in undo', ci.ok || ci.error, 'undoIn flag', ci.stay && ci.stay.undoIn, '->', u1.ok || u1.error, 'room now', st1.rooms.find(r => r.room === ready[0]).status);
    if (!u1.ok || st1.rooms.find(r => r.room === ready[0]).status !== 'Ready') throw new Error('undo walk-in check-in broken');
    // booking with two rooms, reversed from the booking
    const bc = await call('deskBookingCreate', { token: tok, waOk: true, guest: 'Undo Group', phone: '9876500011', guests: 4, roomsNeeded: 2, roomType: st.rooms.find(r => r.room === ready[1]).type, checkin: t0, checkout: t2, rate: 3000, rooms: [ready[1], ready[2]] });
    const bid = bc.booking && bc.booking.id;
    const cf = await call('deskBookingConfirm', { token: tok, id: bid, amount: 1000, method: 'Cash', rooms: [ready[1], ready[2]] });
    const bi = await call('deskBookingCheckIn', { token: tok, id: bid });
    const bv = await call('deskBooking', { token: tok, id: bid });
    const u2 = await call('deskUndoCheckin', { token: tok, booking: bid, reason: 'guest not arrived yet' });
    const st2 = await call('deskState', { token: tok });
    console.log('booking undo', bc.ok || bc.error, cf.ok || cf.error, bi.ok || bi.error, 'flag', bv.booking && bv.booking.undoIn, JSON.stringify(bv.booking && bv.booking.undoInRooms), '->', u2.ok || u2.error, u2.booking && u2.booking.status, 'advance kept', u2.booking && u2.booking.advancePaid,
      'rooms', [ready[1], ready[2]].map(n => st2.rooms.find(r => r.room === n).status).join('/'));
    if (bi.ok && (!u2.ok || u2.booking.status !== 'Confirmed' || u2.booking.advancePaid !== 1000 || [ready[1], ready[2]].some(n => st2.rooms.find(r => r.room === n).status !== 'Ready'))) throw new Error('undo booking check-in broken');
    // can check in again afterwards
    const bi2 = bi.ok ? await call('deskBookingCheckIn', { token: tok, id: bid }) : { ok: false };
    // a stay with money cannot be reversed
    const ci3 = await call('deskCheckIn', { token: tok, room: ready[0], guest: 'Paid Walkin', guests: 1, checkin: t0, checkout: t2, rate: 3000, advance: 500, method: 'Cash' });
    const u3 = await call('deskUndoCheckin', { token: tok, id: ci3.stay && ci3.stay.id, reason: 'x' });
    console.log('check in again', bi2.ok || bi2.error, '| paid stay undo refused:', u3.error);
    if (u3.ok || (bi.ok && !bi2.ok)) throw new Error('undo check-in guards broken');
  }
}
// ---- no-show: message with the statement link, public statement ----
{
  const st = await call('deskState', { token: tok });
  const ready = st.rooms.filter(r => r.status === 'Ready').map(r => r.room);
  if (ready.length) {
    const t0 = st.today, t2 = new Date(Date.parse(t0) + 2 * 864e5).toISOString().slice(0, 10);
    const bc = await call('deskBookingCreate', { token: tok, waOk: true, guest: 'Noshow Test', phone: '9876500022', guests: 2, roomsNeeded: 1, roomType: st.rooms.find(r => r.room === ready[0]).type, checkin: t0, checkout: t2, rate: 12000, rooms: [ready[0]] });
    const bid = bc.booking.id;
    await call('deskBookingConfirm', { token: tok, id: bid, amount: 10000, method: 'UPI', ref: 'UTR123', rooms: [ready[0]] });
    const ns = await call('deskBookingNoShow', { token: tok, id: bid });
    const url = ns.booking && ns.booking.stmtUrl, key = url && url.split('?s=')[1];
    const pub = await call('deskStatementView', { id: key });
    const bad = await call('deskStatementView', { id: 'AAAAAAAAAAAAAAAAAAAAAA' });
    const kit = await call('deskWaKit', { token: tok });
    const g = (kit.enq || []).find(x => x.booking === bid), msg = g && g.msgs.find(m => m.kind === 'noshow');
    console.log('no-show', ns.ok || ns.error, 'url', url, '| public', pub.ok || pub.error, pub.statement && [pub.statement.total, pub.statement.paid, pub.statement.payments.length].join('/'), '| bad key', bad.error, '| msg has link', !!(msg && msg.text.includes(url)), '\n' + (msg ? msg.text : ''));
    if (!pub.ok || pub.statement.total !== 24000 || pub.statement.paid !== 10000 || bad.ok || !msg || !msg.text.includes(url)) throw new Error('no-show statement broken');
  }
}
{ // website visitors + admin figures
  const a = { sid: 'aaaaaaaaaaaa', vid: 'vvvvvvvvvvv1', path: '/index.html', ref: 'www.google.com', dev: 'mobile', tz: 'Asia/Kolkata', lang: 'en-IN', first: true };
  await call('deskSiteHit', a);
  await call('deskSiteHit', { sid: a.sid, vid: a.vid, path: '/temple.html?x=1', page: true, secs: 40 });
  await call('deskSiteHit', { sid: a.sid, vid: a.vid, path: '/temple', secs: 95, ev: 'wa' });
  await call('deskSiteHit', { sid: 'bbbbbbbbbbbb', vid: 'vvvvvvvvvvv2', path: '/membership.html', dev: 'desktop', tz: 'Europe/London', secs: 10 });
  await call('deskSiteHit', { sid: '<script>', vid: 'x', path: '/' }); // junk is ignored
  const no = await call('deskSiteStats', {}), mgr = await call('deskSiteStats', { token: tok });
  console.log('site stats', no.error, '|', mgr.ok || mgr.error, JSON.stringify(mgr.day), 'live', mgr.live, 'pages', JSON.stringify(mgr.pages), 'refs', JSON.stringify(mgr.refs), 'zones', JSON.stringify(mgr.zones), 'members', mgr.members && mgr.members.list.length, 'bookings', JSON.stringify(mgr.bookings));
  if (no.ok || !mgr.ok || mgr.day.visits !== 2 || mgr.day.visitors !== 2 || mgr.day.pages !== 3 || mgr.day.secs !== 105 || mgr.day.taps.wa !== 1 || mgr.live !== 2 || mgr.days.length !== 90 || !mgr.members) throw new Error('site stats broken');
}
{ // one-off: existing names to capitals
  const no = await call('deskNamesUpper', {}), up = await call('deskNamesUpper', { token: tok });
  console.log('names upper', no.error, JSON.stringify(up.changed));
  if (no.ok || !up.ok || !(up.changed.stays >= 0) || typeof up.changed.members !== 'number') throw new Error('names upper broken');
}
{ // Who can see what + Director + two roles
  const d = await call('deskTeamSave', { token: tok, name: 'Dir Test', role: 'Director', pin: '583921', active: true });
  const h = await call('deskTeamSave', { token: tok, name: 'Hk Test', role: 'Staff', role2: 'Laundry', pin: '7395', active: true });
  const dl = await call('deskLogin', { pin: '583921' }), hl = await call('deskLogin', { pin: '7395' });
  const ds = await call('deskState', { token: dl.token }), hs = await call('deskState', { token: hl.token });
  const emp = await call('deskEmployees', { token: dl.token }), rep = await call('deskReport', { token: dl.token, year: 2026 });
  const cal1 = await call('deskCalendar', { token: hl.token, days: 3 });
  const pg = await call('deskPermGet', { token: tok }), bad = await call('deskPermGet', { token: dl.token });
  const ps = await call('deskPermSave', { token: tok, role: 'Staff', on: ['rooms', 'housekeeping', 'add'] });
  const cal2 = await call('deskCalendar', { token: hl.token, days: 3 }), hs2 = await call('deskState', { token: hl.token });
  const room = hs2.rooms.find(r => r.stay), back = await call('deskPermSave', { token: tok, role: 'Staff', usual: true });
  const sw = await call('deskRoleSwitch', { token: hl.token, to: 'Laundry' }), swBad = await call('deskRoleSwitch', { token: hl.token, to: 'Owner' }), hs3 = await call('deskState', { token: hl.token });
  const swd = await call('deskRoleSwitch', { token: dl.token, to: 'Staff' });
  console.log('role switch', sw.role, swBad.error, hs3.me.role, hs3.me.perm.join(','), swd.error);
  if (sw.role !== 'Laundry' || swBad.error !== 'bad_role' || hs3.me.role !== 'Laundry' || hs3.me.perm.join() !== 'laundry' || swd.error !== 'not_allowed') throw new Error('role switch broken');
  console.log('perms', d.ok || d.error, h.ok || h.error, ds.me.role, ds.me.perm.length, hs.me.role, hs.me.perm.join(','), emp.error, rep.ok || rep.error, cal1.ok, pg.ok, bad.error, ps.ok, cal2.error, room && room.stay.guest, back.ok);
  if (!d.ok || !h.ok || ds.me.role !== 'Director' || ds.me.perm.includes('employees') || hs.me.role !== 'Staff' || hs.me.two.join() !== 'Staff,Laundry' || hs.me.perm.includes('money')
    || emp.error !== 'not_allowed' || !rep.ok || !cal1.ok || !pg.ok || bad.error !== 'not_allowed' || !ps.ok || cal2.error !== 'not_allowed' || (room && room.stay.guest !== '') || !back.ok) throw new Error('perms broken');
}
{ // expenses: owner sees all, others only their own
  const rcp = await call('deskLogin', { pin: '2222' });
  const mine = await call('deskExpenseSave', { token: rcp.token, pot: 'Reception cash', category: 'Phenyl', amount: 55, method: 'Cash', item: 'Phenyl test' });
  const own = await call('deskExpenseSave', { token: tok, pot: 'Reception cash', category: 'Phenyl', amount: 77, method: 'Cash', item: 'Owner test' });
  const lr = await call('deskExpenses', { token: rcp.token }), lo = await call('deskExpenses', { token: tok });
  const peek = await call('deskExpensePhoto', { token: rcp.token, id: own.expense && own.expense.id });
  const sh = await call('deskExpenseSave', { token: tok, pot: 'Reception cash', id: own.expense.id, category: 'Phenyl', amount: 77, method: 'Cash', item: 'Owner test', shared: true });
  const lr2 = await call('deskExpenses', { token: rcp.token }), ed = await call('deskExpenseSave', { token: rcp.token, pot: 'Reception cash', id: own.expense.id, category: 'Phenyl', amount: 1, method: 'Cash' });
  console.log('owner shares', sh.ok, lr2.list.some(e => e.item === 'Owner test'), ed.error);
  if (!sh.ok || !lr2.list.some(e => e.item === 'Owner test') || ed.error !== 'not_allowed') throw new Error('expense share broken');
  console.log('expenses split', mine.ok || mine.error, own.ok || own.error, lr.list.map(e => e.item).join('|'), lo.list.length, peek.error);
  if (!mine.ok || !own.ok || lr.list.some(e => e.item === 'Owner test') || !lr.list.some(e => e.item === 'Phenyl test') || !lo.list.some(e => e.item === 'Phenyl test') || !lo.list.some(e => e.item === 'Owner test') || peek.error !== 'not_found') throw new Error('expense split broken');
}
{ // attendance: visits split by a 1-hour gap + phone + call
  const ph = await call('deskTeamSave', { token: tok, name: 'Att Tester', role: 'Receptionist', pin: '4466', active: true, phone: '98001 23456' });
  const pl = await call('deskLogin', { pin: '4466' });
  await call('deskAttendanceWifi', { token: tok, ip: '103.175.62.201' });
  await call('deskPresence', { token: pl.token, ip: '103.175.62.201', device: 'Android phone · Chrome' });
  const att = await call('deskAttendance', { token: tok, name: 'Att Tester' });
  const row = att.rows.find(r => r.date === att.to);
  console.log('att phone/visits', ph.ok, row && row.phone, row && row.visits && row.visits.length, (att.noPhone||[]).length);
  if (!ph.ok || !row || row.phone !== '9800123456' || !(row.visits && row.visits.length >= 1)) throw new Error('attendance phone/visits broken');
}
{ // At the guest house now: Wi-Fi or within 50 m of the spot
  const hl2 = await call('deskLogin', { pin: '2222' });
  const h0 = await call('deskHere', { token: tok });
  await call('deskBeat', { token: hl2.token, device: 'Android · Chrome', wifi: true, shown: true });
  const h1 = await call('deskHere', { token: tok }), hr = await call('deskHere', { token: hl2.token });
  console.log('here', h0.ok, h0.spot, JSON.stringify(h1.people), hr.error);
  if (!h1.ok || !h1.people.some(p => p.how === 'wifi') || !h1.people[0].since) throw new Error('here broken');
  const hLast = await call('deskHere', { token: tok });
  const recHere = await call('deskLogin', { pin: '2222' });
  const hOwner = await call('deskHere', { token: tok }), hRec = await call('deskHere', { token: recHere.token });
  console.log('here roles', JSON.stringify(hOwner).slice(0,80), 'REC:', JSON.stringify(hRec).slice(0,120), 'tok:', !!recHere.token, recHere.error);
  if (!hOwner.ok || !hRec.ok || ('last' in hRec && hRec.last)) throw new Error('here role visibility broken'); console.log('here last', hLast.last && hLast.last.name);
}
{ // admin page login
  const h0 = await call('deskAdminHasLogin', {});
  const bad = await call('deskAdminSetLogin', { user: 'boss', pass: 'Test#Pass99' });
  const set = await call('deskAdminSetLogin', { token: tok, user: 'boss', pass: 'Test#Pass99' });
  const h1 = await call('deskAdminHasLogin', {});
  const wrong = await call('deskAdminLogin', { user: 'boss', pass: 'nope-nope' });
  const good = await call('deskAdminLogin', { user: 'BOSS', pass: 'Test#Pass99' });
  const st = good.token ? await call('deskSiteStats', { token: good.token }) : {};
  console.log('admin login', h0.set, bad.error, set.ok || set.error, h1.set, wrong.error, !!good.token, st.ok || st.error);
  if (h0.set || bad.ok || !set.ok || !h1.set || wrong.ok || !good.token || !st.ok) throw new Error('admin login broken');
}
{ // admin history screens
  const days = await call('deskSiteHistory', { token: tok, what: 'days' }), no = await call('deskSiteHistory', { what: 'days' });
  const day = await call('deskSiteHistory', { token: tok, what: 'day', day: days.days[0].d });
  const rng = await call('deskSiteHistory', { token: tok, what: 'range', days: 30 });
  const bk = await call('deskSiteHistory', { token: tok, what: 'bookings' });
  const mem = await call('deskSiteHistory', { token: tok, what: 'member', phone: '0000000000' });
  console.log('history', no.error, days.days.length, JSON.stringify(days.days[0]), '| day', day.visits.length, JSON.stringify(day.visits[day.visits.length - 1].paths), JSON.stringify(day.sum.pages_), '| range', rng.visits, JSON.stringify(rng.refs), JSON.stringify(rng.zones), '| bookings', bk.month, bk.list.length, JSON.stringify(bk.months), '| member', mem.error);
  if (no.ok || !days.ok || days.days[0].visits !== 2 || day.visits.length !== 2 || rng.visits !== 2 || !bk.ok || mem.ok) throw new Error('admin history broken');
}
{ // a signed-in member's visits are kept per member; join records when and from where
  const j = await call('join', { name: 'Visit Tester', phone: '9123400077', city: 'Puri', email: 'v@t.in', password: 'secret123', dob: '1992-03-04', jdev: 'Phone · Android · Chrome<b>' });
  await call('deskSiteHit', { sid: 'mmmmmmmmmmmm', vid: 'vvvvvvvvvvv3', path: '/index.html', dev: 'mobile', dn: 'Android · Chrome', first: true, member: true, mt: j.token });
  await call('deskSiteHit', { sid: 'mmmmmmmmmmmm', vid: 'vvvvvvvvvvv3', path: '/temple', page: true, secs: 70, member: true, mt: j.token });
  await call('deskSiteHit', { sid: 'nnnnnnnnnnnn', vid: 'vvvvvvvvvvv3', path: '/app/', dev: 'mobile', member: true, mt: j.token, secs: 20 });
  await call('deskSiteHit', { sid: 'oooooooooooo', vid: 'vvvvvvvvvvv4', path: '/', dev: 'desktop', member: true, mt: 'fakefakefakefakefakefake' });
  const st = await call('deskSiteStats', { token: tok }), me = st.members.list.find(x => x.phone === '9123400077');
  const h = await call('deskSiteHistory', { token: tok, what: 'member', phone: '9123400077' });
  console.log('member visits', me && [me.visits, me.lastVisit, me.emailAddr, me.joinedAt, me.joinedFrom].join(' | '), '| history', JSON.stringify(h.visits));
  if (!me || me.visits !== 2 || me.emailAddr !== 'v@t.in' || !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(me.joinedAt) || me.joinedFrom !== 'Website · Phone · Android · Chromeb' || h.visits.length !== 2
    || h.visits.find(v => v.where === 'Website').pages !== 2 || h.visits.find(v => v.where === 'Website').secs !== 70 || !h.visits.find(v => v.where === 'Member app')) throw new Error('member visits broken');
}
{ // walk-ins show with the bookings in admin
  const bk = await call('deskSiteHistory', { token: tok, what: 'bookings' }), st = await call('deskSiteStats', { token: tok });
  const w = bk.list.filter(x => x.walkin);
  console.log('walk-ins', bk.list.length, 'of which walk-in', w.length, JSON.stringify(w[0] || null), JSON.stringify(st.bookings));
}
{ // accounts report for the CA
  const t = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), y = +t.slice(0, 4), fy = +t.slice(5, 7) >= 4 ? y : y - 1;
  const r = await call('deskCaReport', { token: tok, from: fy + '-04-01', to: (fy + 1) + '-03-31' }), no = await call('deskCaReport', { from: t, to: t }), bad = await call('deskCaReport', { token: tok, from: t, to: '2020-01-01' });
  console.log('ca report', r.ok || r.error, no.error, bad.error, 'bills', r.bills && r.bills.length, r.bills && r.bills[0] && Object.keys(r.bills[0].d || {}).slice(0, 8).join(','), 'payments', r.payments && r.payments.length, 'expenses', r.expenses && r.expenses.length, 'commissions', r.commissions && r.commissions.length, 'kept', r.kept && r.kept.length, 'laundry', r.laundry && r.laundry.length);
  if (!r.ok || no.ok || bad.ok) throw new Error('ca report broken');
}
{ // GST details on a purchase
  const t = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const sv = await call('deskExpenseSave', { token: tok, date: t, category: 'Electricity bill', item: 'Test bill', amount: 1180, method: 'UPI', ref: 'INV-9', shop: 'Test Supplier' });
  const id0 = sv.expense && sv.expense.id;
  const bad = await call('deskExpenseGst', { token: tok, id: id0, gstin: 'NOTAGSTIN', cgst: 90, sgst: 90 }), big = await call('deskExpenseGst', { token: tok, id: id0, cgst: 900, sgst: 900 });
  const ok = await call('deskExpenseGst', { token: tok, id: id0, gstin: '19abcde1234f1z5', billNo: 'INV-9', taxable: 1000, cgst: 90, sgst: 90, igst: 0 });
  const r = await call('deskCaReport', { token: tok, from: t, to: t }), x = (r.expenses || []).filter(e => e.id === id0)[0];
  console.log('expense gst', sv.ok || sv.error, bad.error, big.error, ok.ok || ok.error, JSON.stringify(x && { gstin: x.gstin, taxable: x.taxable, cgst: x.cgst, sgst: x.sgst, gstBy: x.gstBy.slice(0, 16) }));
  if (!ok.ok || bad.ok || big.ok || !x || x.cgst !== 90 || x.gstin !== '19ABCDE1234F1Z5') throw new Error('expense gst broken');
}
{ // PIN rules, PIN warnings and the full backup
  const st = await call('deskState', { token: tok });
  const easy = await call('deskTeamSave', { token: tok, name: 'Pin Test', role: 'Staff', pin: '1234', active: true });
  const short = await call('deskTeamSave', { token: tok, name: 'Pin Test', role: 'Manager', pin: '8351', active: true });
  const hk = await call('deskTeamSave', { token: tok, name: 'Pin Test', role: 'Staff', pin: '8351', active: true });
  const mg = await call('deskTeamSave', { token: tok, name: 'Pin Test2', role: 'Manager', pin: '835197', active: true });
  const b = await call('deskBackupAll', { token: tok }), no = await call('deskBackupAll', {});
  const txt = JSON.stringify(b);
  console.log('pins', JSON.stringify(st.pinWarn), easy.error, short.error, hk.ok || hk.error, mg.ok || mg.error, '| backup', b.ok || b.error, no.error, b.tables && Object.keys(b.tables).length, b.tables && b.tables.staff.rows.length, txt.length);
  if (!st.pinWarn.length || easy.error !== 'pin_easy' || short.error !== 'pin_short' || !hk.ok || !mg.ok || !b.ok || no.ok || txt.indexOf('835197') >= 0 || b.tables.sessions || /adminLogin/.test(txt)) throw new Error('pin or backup broken');
}
{ // stamp and signature for the CA files
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const a = await call('deskCaSignSave', { token: tok, which: 'stamp', data: png }), bad = await call('deskCaSignSave', { token: tok, which: 'sign', data: 'javascript:1' }), no = await call('deskCaSignGet', {});
  const g = await call('deskCaSignGet', { token: tok }), b = await call('deskBackupAll', { token: tok });
  console.log('ca sign', a.ok || a.error, bad.error, no.error, g.stamp === png, g.sign === '');
  if (!a.ok || bad.ok || no.ok || g.stamp !== png || JSON.stringify(b).indexOf('iVBORw0KGgo') >= 0) throw new Error('ca sign broken');
}
{ // CIN and the combined stamp picture
  const bad = await call('deskCaSignSave', { token: tok, which: 'cin', data: 'hello' }), ok = await call('deskCaSignSave', { token: tok, which: 'cin', data: 'u55101wb2020ptc123456' });
  const b = await call('deskCaSignSave', { token: tok, which: 'both', data: 'data:image/png;base64,AAAA' }), g = await call('deskCaSignGet', { token: tok });
  console.log('cin', bad.error, ok.cin, b.ok, g.cin, g.both.length);
  if (bad.ok || ok.cin !== 'U55101WB2020PTC123456' || !b.ok || g.cin !== ok.cin || !g.both) throw new Error('cin broken');
}
{ // employee profiles
  const a = await call('deskEmployeeSave', { token: tok, name: 'Test Director', job: 'Director', director: true, salary: 50000, salaryNote: 'Variable, 50,000 or above', joined: '2021-09-01' });
  const b = await call('deskEmployeeSave', { token: tok, name: 'Test Staff', job: 'Housekeeping', salary: 12500, aadhaar: '1234 5678 9012', pan: 'abcde1234f', accNo: '123456789012', ifsc: 'sbin0001234', phone: '9876543210' });
  const bad = await call('deskEmployeeSave', { token: tok, name: 'X', pan: 'BAD' });
  const list = await call('deskEmployees', { token: tok }), one = await call('deskEmployee', { token: tok, id: b.employee.id });
  const doc = await call('deskEmpDocSave', { token: tok, emp: b.employee.id, kind: 'photo', data: 'AAAA' });
  const doc2 = await call('deskEmpDocSave', { token: tok, emp: b.employee.id, kind: 'photo', data: 'BBBB' });
  const ren = await call('deskEmployeeSave', Object.assign({}, one.employee, { token: tok, original: b.employee.id, id: 'NPPL-NGH-050', salary: 13000 }));
  const rm = await call('deskEmployeeRemove', { token: tok, id: a.employee.id }), list2 = await call('deskEmployees', { token: tok }), no = await call('deskEmployees', {});
  const lb = list.list.find(x => x.id === b.employee.id);
  console.log('employees', a.employee.id, b.employee.id, bad.error, lb.aadhaar, lb.accNo, one.employee.aadhaar, doc2.docs.length, ren.employee && ren.employee.id, ren.employee && ren.employee.docs.length, list2.list.length, list2.next, no.error);
  if (a.employee.id !== 'NPPL-NGH-001' || b.employee.id !== 'NPPL-NGH-002' || bad.error !== 'bad_pan' || lb.aadhaar !== '•••• 9012' || one.employee.aadhaar !== '123456789012' || doc2.docs.length !== 1 ||
      !ren.employee || ren.employee.id !== 'NPPL-NGH-050' || ren.employee.docs.length !== 1 || list2.list.length !== 1 || list2.next !== 'NPPL-NGH-051' || no.ok) throw new Error('employees broken');
}
{ // salaries and payslips
  const m = await call('deskPayrollMonth', { token: tok, month: '2026-11' });
  const r = m.rows.find(x => x.emp === 'NPPL-NGH-050');
  const s1 = await call('deskPayrollSave', { token: tok, month: '2026-11', rows: [Object.assign({}, r, { lop: 3, extra: 500, extraNote: 'Overtime', adv: 1000 })] });
  const r1 = s1.rows.find(x => x.emp === 'NPPL-NGH-050');
  const f = await call('deskPayrollSave', { token: tok, month: '2026-11', rows: s1.rows, finalise: true });
  const r2 = f.rows.find(x => x.emp === 'NPPL-NGH-050');
  const again = await call('deskPayrollSave', { token: tok, month: '2026-11', rows: [Object.assign({}, r2, { extra: 9999 })] });
  const slip = await call('deskPayslipData', { token: tok, month: '2026-11', emp: 'NPPL-NGH-050' }), no = await call('deskPayrollMonth', { month: '2026-11' });
  console.log('payroll', m.rows.length, r.rate, r1.basic, r1.gross, r1.pt, r1.net, r2.status, r2.slipNo, again.rows.find(x => x.emp === 'NPPL-NGH-050').extra, slip.slips[0].accNo, no.error);
  // rate 13000, 30 days, 3 lop => basic 11700; +500 = 12200 gross; Nov 2026 slab => PT 0; adv 1000 => net 11200
  if (r1.basic !== 11700 || r1.gross !== 12200 || r1.pt !== 0 || r1.net !== 11200 || r2.status !== 'Final' || r2.slipNo !== 'NPPL/SAL/2026-11/001' || again.rows.find(x => x.emp === 'NPPL-NGH-050').extra !== 500 || slip.slips[0].accNo !== 'XXXX9012' || !no.error) throw new Error('payroll broken');
  const sep = await call('deskPayrollMonth', { token: tok, month: '2026-09' }), rs = sep.rows.find(x => x.emp === 'NPPL-NGH-050');
  if (rs && rs.pt !== 110) throw new Error('old PT slab wrong: ' + rs.pt);
}
{ // signed paper payslip: replaces the older upload; shows in the person's pay record
  const a = await call('deskPayslipSign', { token: tok, month: '2026-11', emp: 'NPPL-NGH-050', kind: 'paper', data: 'AAAA' });
  const b = await call('deskPayslipSign', { token: tok, month: '2026-11', emp: 'NPPL-NGH-050', kind: 'paper', data: 'BBBB' });
  const h = await call('deskEmpPay', { token: tok, id: 'NPPL-NGH-050' }), one = await call('deskEmployee', { token: tok, id: 'NPPL-NGH-050' }), no = await call('deskEmpPay', { id: 'NPPL-NGH-050' });
  const slips = one.employee.docs.filter(d => d.kind === 'payslip');
  console.log('signed slip', !!a.copyDoc, a.copyDoc !== b.copyDoc, slips.length, h.rows.length, h.rows[0].copyDoc === b.copyDoc, h.rows[0].net, no.error);
  if (!a.copyDoc || a.copyDoc === b.copyDoc || slips.length !== 1 || h.rows[0].copyDoc !== b.copyDoc || h.rows[0].net !== 11200 || no.ok) throw new Error('signed payslip broken');
}
{ // extra mattress set: from the clean store or from reuse; taking back to wash / reuse; pillows always back to the store
  const L0 = await call('deskLinenExtra', { token: tok });
  const rm = (L0.rooms || [])[0]; if (!rm) throw new Error('no occupied room for the linen test');
  const it = n => (L0.items || []).find(i => i.item === n);
  const set = { 'Extra mattress (single)': 1, 'Pillow': 1, 'Pillow cover': 1, 'Bedsheet (single)': 1, 'Blanket cover (single)': 1, 'Blanket (single)': 1 };
  const g = await call('deskLinenExtra', { token: tok, room: rm.room, items: set, from: {} });
  const given = g.rooms.find(r => r.room === rm.room).given;
  const sheet = given.find(x => x.item === 'Bedsheet (single)'), pil = given.find(x => x.item === 'Pillow');
  const b1 = await call('deskLinenExtra', { token: tok, back: sheet.id, to: 'reuse' });
  const b2 = await call('deskLinenExtra', { token: tok, back: pil.id, to: 'reuse' });
  const iv = (r, n) => r.items.find(i => i.item === n);
  const room1 = (await call('deskLinenExtra', { token: tok })).rooms.find(r => r.room === rm.room);
  const tooMany = await call('deskLinenExtra', { token: tok, room: rm.room, items: { 'Bedsheet (single)': 2 }, from: { 'Bedsheet (single)': 'reuse' } });
  const pillowReuse = await call('deskLinenExtra', { token: tok, room: rm.room, items: { 'Pillow': 1 }, from: { 'Pillow': 'reuse' } });
  const ok = await call('deskLinenExtra', { token: tok, room: rm.room, items: { 'Bedsheet (single)': 1 }, from: { 'Bedsheet (single)': 'reuse' } });
  const roomMat = await call('deskLinenExtra', { token: tok, room: rm.room, items: { 'Mattress (single)': 1 } });
  const all = await call('deskLinenExtra', { token: tok, backAll: rm.room, to: 'wash' });
  const kept = await call('deskLinenExtra', { token: tok, reuse: 'keep', item: 'Pillow cover', qty: 1 });
  const pilKeep = await call('deskLinenExtra', { token: tok, reuse: 'keep', item: 'Pillow', qty: 1 });
  console.log('mattress set', given.length, 'sheet reuse', iv(b1, 'Bedsheet (single)').reuse - it('Bedsheet (single)').reuse, 'pillow store', iv(b2, 'Pillow').store - it('Pillow').store, 'pillow reuse', iv(b2, 'Pillow').reuse,
    'tooMany', tooMany.error, 'pillowReuse', pillowReuse.error, 'fromReuse', ok.ok && iv(ok, 'Bedsheet (single)').reuse, 'roomMattress', roomMat.error, 'left', all.rooms.find(r => r.room === rm.room).given.length,
    'kept', iv(kept, 'Pillow cover').reuse, 'pilKeep', pilKeep.error, 'warn', room1.mattressCharged);
  if (given.length !== 6 || iv(b1, 'Bedsheet (single)').reuse !== it('Bedsheet (single)').reuse + 1 || iv(b2, 'Pillow').reuse !== 0 || iv(b2, 'Pillow').store !== it('Pillow').store + 1 ||
      tooMany.error !== 'not_enough_reuse' || pillowReuse.error !== 'not_enough_reuse' || !ok.ok || iv(ok, 'Bedsheet (single)').reuse !== it('Bedsheet (single)').reuse || roomMat.error !== 'bad_qty' ||
      all.rooms.find(r => r.room === rm.room).given.length !== 0 || iv(kept, 'Pillow cover').reuse < 1 || pilKeep.error !== 'bad_item') throw new Error('extra mattress / reuse broken');
}
{ // no booking without the guest's WhatsApp agreement
  const st9 = await call('deskState', { token: tok });
  const ci9 = st9.today, co9 = st9.today.slice(0, 8) + String(+st9.today.slice(8) + 1).padStart(2, '0');
  const no = await call('deskBookingCreate', { token: tok, guest: 'No Consent', phone: '9876500033', guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: ci9, checkout: co9, waOk: false });
  const yes = await call('deskBookingCreate', { token: tok, guest: 'Yes Consent', phone: '9876500034', guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: ci9, checkout: co9, waOk: true });
  console.log('wa consent booking', no.error, yes.ok || yes.error);
  if (no.error !== 'wa_consent_needed' || !yes.ok) throw new Error('booking consent rule broken');
}
{ // owner corrects membership points (a wrong birthday bonus etc.) and the date of birth
  const j9 = await call('join', { name: 'Bday Tester', phone: '9123456789', city: 'Kolkata', email: '', password: 'secret123', dob: '1990-01-01' });
  if (!j9.ok) throw new Error('join for member edit failed ' + j9.error);
  const h0 = await call('deskSiteHistory', { token: tok, what: 'member', phone: '9123456789' });
  const first = h0.tx.filter(t => t.points > 0 && t.type !== 'Correction').pop();
  const bal0 = h0.member.points;
  const e1 = await call('deskMemberEdit', { token: tok, phone: '9123456789', kind: 'tx', row: first.row, points: 0, reason: 'wrong birthday' });
  const e2 = await call('deskMemberEdit', { token: tok, phone: '9123456789', kind: 'tx', row: first.row, points: 30, reason: 'half back' });
  const e3 = await call('deskMemberEdit', { token: tok, phone: '9123456789', kind: 'tx', row: first.row, points: 30, reason: 'same' });
  const e4 = await call('deskMemberEdit', { token: tok, phone: '9123456789', kind: 'add', points: -10 });
  const e5 = await call('deskMemberEdit', { token: tok, phone: '9123456789', kind: 'dob', dob: '2001-03-09' });
  const h1 = await call('deskSiteHistory', { token: tok, what: 'member', phone: '9123456789' });
  const corr = h1.tx.filter(t => t.type === 'Correction');
  console.log('member edit', first.type, first.points, bal0, '→', h1.member.points, e1.ok, e2.ok, e3.error, e4.error, e5.ok, h1.member.dob, corr.length, corr[0] && corr[0].note);
  if (!e1.ok || !e2.ok || e3.error !== 'no_change' || e4.error !== 'note_required' || !e5.ok || h1.member.points !== bal0 - first.points + 30 || h1.member.dob !== '2001-03-09' || corr.length !== 2) throw new Error('member edit broken');
}
{ // the member sees the Manager's changes once after logging in
  const lg = await call('login', { phone: '9123456789', password: 'secret123' });
  const me = await call('me', { token: lg.token });
  const seen = await call('reviewSeen', { token: lg.token });
  const me2 = await call('me', { token: lg.token });
  console.log('member review', lg.ok || lg.error, (me.member.review || []).map(x => x.text).join(' | '), seen.ok, (me2.member.review || []).length);
  if (!lg.ok || (me.member.review || []).length !== 3 || !seen.ok || (me2.member.review || []).length !== 0) throw new Error('member review notice broken');
}
{ // bedding & towels per room: put in, take out (wash / reuse), count; checklist with fewer used ones out
  const R = 3;
  const put = await call('deskRoomLinen', { token: tok, room: R, put: { 'Towel': 2, 'Bed runner': 1 }, from: {} });
  const inRoom = n => (n.rooms.find(r => r.room === R).linen || {});
  const out = await call('deskRoomLinen', { token: tok, room: R, out: { 'Towel': { wash: 1, reuse: 0 }, 'Bed runner': { wash: 0, reuse: 1 } } });
  const tooMany = await call('deskRoomLinen', { token: tok, room: R, out: { 'Towel': { wash: 5 } } });
  const fromReuse = await call('deskRoomLinen', { token: tok, room: R, put: { 'Bed runner': 1 }, from: { 'Bed runner': 'reuse' } });
  const cnt = await call('deskRoomLinen', { token: tok, room: R, set: { 'Towel': 3 } });
  const item = (n, k) => n.items.find(i => i.item === k);
  console.log('room linen', JSON.stringify(inRoom(put)), JSON.stringify(inRoom(out)), tooMany.error, JSON.stringify(inRoom(fromReuse)), item(fromReuse, 'Bed runner').reuse, JSON.stringify(inRoom(cnt)));
  if (inRoom(put)['Towel'] < 2 || inRoom(out)['Towel'] !== inRoom(put)['Towel'] - 1 || tooMany.error !== 'more_than_in_room' || inRoom(cnt)['Towel'] !== 3 || !fromReuse.ok) throw new Error('room linen broken');
}
{ // toilet paper is in Add item
  const st = await call('deskState', { token: tok });
  const tp = (st.items || []).find(i => i.item === 'Toilet roll');
  console.log('toilet roll', tp && tp.sell);
  if (!tp || !tp.sell) throw new Error('toilet roll not in Add item');
}
{ // use-and-throw plates, glasses, spoons, forks: several at once, stock, which room
  const o0 = await call('deskState', { token: tok }), four = o0.items.filter(i => i.group === 'Others').map(i => i.item);
  if (four.join() !== 'Paper plates,Paper glass,Wooden spoon,Wooden fork') throw new Error('others ' + four);
  for (const i of four) await call('deskStock', { token: tok, item: i, mode: 'add', qty: 100 });
  const rm = o0.rooms.find(r => r.status === 'Occupied' && r.stay), before = (await call('deskStay', { token: tok, id: rm.stay.id })).stay;
  const g = await call('deskCharge', { token: tok, room: rm.room, items: { 'Paper plates': 2, 'Wooden spoon': 2, 'Paper glass': 3, 'Wooden fork': 0 } });
  const none = await call('deskCharge', { token: tok, room: rm.room, items: { 'Paper plates': 0 } }), wrong = await call('deskCharge', { token: tok, room: rm.room, items: { 'Water bottle': 2 } });
  await call('deskStock', { token: tok, item: 'Paper plates', mode: 'take', qty: 5 });
  const o1 = await call('deskState', { token: tok }), left = k => o1.items.find(i => i.item === k).stock, af = (await call('deskStay', { token: tok, id: rm.stay.id })).stay, mine = o1.others.rooms.find(r => r.room === rm.room);
  console.log('others', JSON.stringify(g.given), left('Paper plates'), JSON.stringify(o1.others.gone), JSON.stringify(mine), none.error, wrong.error);
  if (!g.ok || left('Paper plates') !== 93 || left('Paper glass') !== 97 || left('Wooden fork') !== 100 || o1.others.gone['Paper plates'].month !== 7 || mine.items['Paper plates'] !== 2 || mine.items['Wooden fork'] || none.error !== 'nothing_chosen' || wrong.error !== 'no_item' || af.balance !== before.balance) throw new Error('others broken');
  const ch = af.charges.find(c => c.item === 'Paper plates'); const rmv = await call('deskEditCharge', { token: tok, id: ch.id, remove: true, reason: 'test' });
  const o2 = await call('deskState', { token: tok }); console.log('removed', rmv.ok || rmv.error, o2.others.gone['Paper plates'].month, o2.items.find(i => i.item === 'Paper plates').stock);
  if (rmv.ok && o2.others.gone['Paper plates'].month !== 5) throw new Error('others not given back');
}
{ // lists and items the owner edits in the app
  const L0 = (await call('deskLists', { token: tok })).lists, bad = await call('deskLists', { token: tok, key: 'hosts', value: [] });
  const c2 = JSON.parse(JSON.stringify(L0.cats)); c2['Cleaning'] = ['Phenyl', 'Room freshener refill'];
  const a = await call('deskLists', { token: tok, key: 'cats', value: c2 }), ex = await call('deskExpenseSave', { token: tok, date: (await call('deskState', { token: tok })).today, category: 'Room freshener refill', amount: 120, method: 'Cash', pot: 'Reception cash' });
  const gone = await call('deskExpenseSave', { token: tok, date: (await call('deskState', { token: tok })).today, category: 'Broom', amount: 10, method: 'Cash' });
  await call('deskLists', { token: tok, key: 'stay', value: [...L0.stay.slice(1), 'Balcony cleaned'] }); await call('deskLists', { token: tok, key: 'hosts', value: [...L0.hosts, 'New Host'] });
  const s1 = await call('deskState', { token: tok }), hs = s1.hk.stay.map(l => l[1]);
  console.log('lists', bad.error, a.ok, ex.ok || ex.error, gone.error, hs.includes('Balcony cleaned'), !hs.includes(L0.stay[0]), hs.includes('Water bottles'), s1.compHosts.includes('New Host'));
  if (bad.error !== 'list_empty' || !ex.ok || gone.error !== 'category_required' || !hs.includes('Balcony cleaned') || hs.includes(L0.stay[0]) || !hs.includes('Water bottles') || !s1.compHosts.includes('New Host')) throw new Error('lists broken');
  await call('deskLists', { token: tok, key: 'cats', value: L0.cats }); await call('deskLists', { token: tok, key: 'stay', value: L0.stay }); await call('deskLists', { token: tok, key: 'hosts', value: L0.hosts });
  const n1 = await call('deskItemSave', { token: tok, item: 'Paper bowl', price: 0, group: 'Others', track: true, sell: true, low: 5, stock: 30 }), rn = await call('deskItemSave', { token: tok, original: 'Paper bowl', item: 'Leaf bowl', price: 0, group: 'Others', track: true, sell: true, low: 5 });
  const lock = await call('deskItemSave', { token: tok, original: 'Water bottle', item: 'Bisleri', price: 20, track: true, sell: true }), it1 = (await call('deskState', { token: tok })).items.find(i => i.item === 'Leaf bowl');
  await call('deskItemSave', { token: tok, original: 'Leaf bowl', item: 'Leaf bowl', price: 0, group: 'Others', track: true, sell: true, low: 5, active: false }); const off = (await call('deskLists', { token: tok })).lists.itemsOff; await call('deskItemBack', { token: tok, item: 'Leaf bowl' });
  const bk = (await call('deskState', { token: tok })).items.find(i => i.item === 'Leaf bowl');
  console.log('items', n1.ok, rn.ok, lock.error, JSON.stringify(it1), off.join(), !!bk);
  if (!n1.ok || !rn.ok || lock.error !== 'name_locked' || it1.stock !== 30 || it1.group !== 'Others' || !off.includes('Leaf bowl') || !bk) throw new Error('item edit broken');
}
{ // GST number: check digit, lookup, kept, saved on a guest who is staying, on the bill
  const chk = g14 => { const c = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let t = 0; for (let i = 0; i < 14; i++) { const n = c.indexOf(g14[i]) * (i % 2 ? 2 : 1); t += Math.floor(n / 36) + n % 36; } return g14 + c[(36 - t % 36) % 36]; };
  if (chk('19AAHCN7789F1Z') !== '19AAHCN7789F1ZR') throw new Error('check digit method wrong');
  const G = chk('19AAACI1681G1Z'), look = g => call('deskGstLookup', { token: tok, gstin: g });
  const off = await look(G), typo = await look(G.slice(0, 14) + (G[14] === 'A' ? 'B' : 'A')), key = await call('deskGstKey', { token: tok, gstApiKey: 'gak_test_key_1234' });
  const f1 = await look(G), n1 = calls.gst, f2 = await look(G), nf = await look(chk('27AAACI1681G1Z')), st = (await call('deskState', { token: tok })).rooms.find(r => r.status === 'Occupied' && r.stay && !r.stay.comp);
  const up = await call('deskUpdateStay', { token: tok, id: st.stay.id, gstin: G, company: f1.found && f1.found.name, address: f1.found && f1.found.address });
  console.log('gst', G, off.why, off.state, typo.error, key.hasKey, JSON.stringify(f1.found), n1, calls.gst, nf.why, up.ok, up.stay && up.stay.gstin, up.stay && up.stay.address, JSON.stringify(key).includes('gak_'));
  if (off.why !== 'gst_no_key' || typo.error !== 'gst_typo' || !f1.found || f1.found.name !== 'TEST COMPANY LIMITED' || f2.found.name !== f1.found.name || calls.gst !== n1 + 1 || nf.why !== 'gst_not_found' || up.stay.gstin !== G || up.stay.company !== 'TEST COMPANY LIMITED' || !/700016/.test(up.stay.address) || JSON.stringify(key).includes('gak_')) throw new Error('gst broken');
}
{ // website "Our team": owner switches staff on; directors and other jobs refused; public list has no private details
  const ph = 'data:image/jpeg;base64,' + 'A'.repeat(400);
  const d = await call('deskEmployeeSave', { token: tok, name: 'Web Director', job: 'Director', director: true });
  const r = await call('deskEmployeeSave', { token: tok, name: 'Web Reception', job: 'Receptionist', phone: '9811111111', aadhaar: '111122223333' });
  const c = await call('deskEmployeeSave', { token: tok, name: 'Web Cook', job: 'Cook' });
  const s1 = await call('deskEmpWebSet', { token: tok, id: d.employee.id, on: true, photo: ph });
  const s2 = await call('deskEmpWebSet', { token: tok, id: c.employee.id, on: true, photo: ph });
  const s3 = await call('deskEmpWebSet', { token: tok, id: r.employee.id, on: true, photo: 'data:image/png;base64,AAAA' });
  const s4 = await call('deskEmpWebSet', { token: tok, id: r.employee.id, on: true, photo: ph });
  const pub = await call('deskSiteTeam', {});
  const mine = (pub.team || []).find(t => t.id === r.employee.id);
  const leak = JSON.stringify(pub).includes('9811111111') || JSON.stringify(pub).includes('111122223333');
  const left = await call('deskEmployeeSave', Object.assign({}, (await call('deskEmployee', { token: tok, id: r.employee.id })).employee, { token: tok, original: r.employee.id, status: 'Left' }));
  const pub2 = await call('deskSiteTeam', {});
  console.log('web team', s1.error, s2.error, s3.error, s4.ok, mine && mine.job, leak, left.ok, (pub2.team || []).some(t => t.id === r.employee.id));
  if (s1.error !== 'director_not_shown' || s2.error !== 'job_not_shown' || s3.error !== 'bad_photo' || !s4.ok || !mine || mine.job !== 'Receptionist' || leak || !left.ok || (pub2.team || []).some(t => t.id === r.employee.id)) throw new Error('website team broken');
}
{ // website team order: managers, reception, housekeeping; Debarun, Sujith, Khokon, Sourav first
  const ph = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  const mk = async (name, job) => { const e = await call('deskEmployeeSave', { token: tok, name, job }); await call('deskEmpWebSet', { token: tok, id: e.employee.id, on: true, photo: ph }); return e.employee.id; };
  await mk('Zara Hk', 'Housekeeping'); await mk('Sourav Das', 'Housekeeping'); await mk('Anil Rec', 'Front office / Receptionist'); await mk('Khokon Ghosh', 'Front office / Receptionist');
  await mk('Sujith Roy', 'Manager'); await mk('Debarun Saha', 'Manager'); await mk('Bina Senior', 'Senior Manager');
  const pub = await call('deskSiteTeam', {});
  const names = pub.team.map(t => t.name).filter(n => /Hk|Sourav|Anil|Khokon|Sujith|Debarun|Bina/.test(n));
  console.log('web team order', names.join(', '));
  if (names.join(',') !== 'Bina Senior,Debarun Saha,Sujith Roy,Khokon Ghosh,Anil Rec,Sourav Das,Zara Hk') throw new Error('website team order broken');
}
{ // late check-out step chosen in Add item keeps a clean note
  await call('deskItemSave', { token: tok, item: 'Late checkout', price: 1500, sell: true });
  const s = await call('deskState', { token: tok });
  const free = s.rooms.find(r => r.status === 'Ready');
  let lateOk = true;
  if (free) {
    const c = await call('deskCheckIn', { token: tok, room: free.room, guest: 'Late Guest', phone: '9876500000', guests: 1, checkin: s.today, checkout: s.today.slice(0, 8) + String(+s.today.slice(8) + 1).padStart(2, '0'), rate: 2200, advance: 0, method: 'Cash', wa: false });
    const l = await call('deskCharge', { token: tok, room: free.room, item: 'Late checkout', qty: 1, price: '2200', note: 'After 12 noon · full room price' });
    const s2 = await call('deskState', { token: tok }); const r = s2.rooms.find(x => x.room === free.room);
    console.log('late full', c.ok, l.ok, l.error || '', l.added && l.added.total);
    const ln = r && r.stay ? JSON.stringify(s2) : '';
    lateOk = l.ok && l.added.total === 2200 && !/Price changed from ₹1500/.test(ln);
  }
  if (!free || !lateOk) throw new Error('late check-out step broken');
}
{ // room-type limits, mixed bookings and the automatic member price
  const s = await call('deskState', { token: tok });
  const add = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  let ci = add(s.today, 200); while (new Date(ci + 'T00:00:00Z').getUTCDay() !== 1) ci = add(ci, 1); // a Monday: no weekend price inside
  const co = add(ci, 2);
  const q = await call('deskQuote', { token: tok, roomType: 'Deluxe Twin', roomsNeeded: 8, checkin: ci, checkout: co, phone: '' }); // the test guest house has 6 twin + 5 double rooms
  const q1 = await call('deskQuote', { token: tok, roomType: 'Deluxe Twin', roomsNeeded: 1, checkin: ci, checkout: co });
  const q2 = await call('deskQuote', { token: tok, roomType: 'Deluxe Double (King)', roomsNeeded: 1, checkin: ci, checkout: co });
  console.log('quote mix', q.mix, q.moved, q.std, q1.std, q2.std, JSON.stringify(q.caps));
  if (q.mix !== '6 Deluxe Twin + 2 Deluxe Double' || !q.moved || q.std !== Math.round((6 * q1.std + 2 * q2.std) / 8) || q.caps['Deluxe Twin'] !== 6 || q.caps['Deluxe Double'] !== 5) throw new Error('room mix quote broken');
  // online booking by a member (9123456789 joined above: Silver, 5% off), asking for 5 twin rooms
  const r1 = await call('deskBookingRequest', { guest: 'Member Online', phone: '9123456789', guests: 16, roomsNeeded: 8, roomType: 'Deluxe Twin', checkin: ci, checkout: co, waOk: true });
  const b1 = (await call('deskBooking', { token: tok, id: r1.id })).booking;
  console.log('member online', b1.roomType, b1.rate, b1.rateNote, b1.total);
  if (b1.roomType !== '6 Deluxe Twin + 2 Deluxe Double' || !/Silver member rate \(5% off\)/.test(b1.rateNote) || b1.total !== 2 * (6 * Math.round(q1.std * 0.95) + 2 * Math.round(q2.std * 0.95)) || !b1.split || b1.split.length !== 2) throw new Error('member online booking price broken');
  // a guest books online first, joins the membership afterwards: the open booking moves to the member price
  const r2 = await call('deskBookingRequest', { guest: 'Joins Later', phone: '9123400001', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Double (King bed)', checkin: ci, checkout: co, waOk: true });
  const before = (await call('deskBooking', { token: tok, id: r2.id })).booking;
  const j = await call('join', { name: 'Joins Later', phone: '9123400001', city: 'Kolkata', email: '', password: 'secret123', dob: '1991-02-02' });
  const list = await call('deskBookings', { token: tok }); const after = list.open.find(b => b.id === r2.id);
  console.log('joins later', before.rate, '→', after.rate, after.rateNote, j.ok);
  if (before.rate !== q2.std || before.rateNote || after.rate !== Math.round(q2.std * 0.95) || !/member rate/.test(after.rateNote)) throw new Error('booking did not move to the member price');
  // a negotiated rate is never touched
  const c3 = await call('deskBookingCreate', { token: tok, guest: 'Deal Member', phone: '9123456789', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Twin', checkin: add(ci, 7), checkout: add(ci, 9), rate: '2222', waOk: true, source: 'Phone' });
  const l3 = (await call('deskBookings', { token: tok })).open.find(b => b.id === c3.booking.id);
  console.log('negotiated', c3.booking.rate, l3.rate, JSON.stringify(l3.rateNote));
  if (l3.rate !== 2222 || l3.rateNote) throw new Error('negotiated rate was changed');
  // confirm the mixed booking on real rooms, check in: each room is billed at its own type's member price
  const cq = await call('deskQuote', { token: tok, id: r1.id, rooms: [1, 3, 5, 7, 9, 11, 2, 4] });
  if (cq.rate !== b1.rate) throw new Error('confirm quote changed for the same room types: ' + cq.rate);
  const cq2 = await call('deskQuote', { token: tok, id: r1.id, rooms: [1, 3, 5, 7, 2, 4, 6, 8] });
  console.log('confirm quote', cq.rate, '4 twin + 4 double →', cq2.rate);
  if (cq2.rate !== Math.round(b1.rate * Math.round((4 * q1.std + 4 * q2.std) / 8) / q.std)) throw new Error('confirm quote for other rooms broken');
  // walk-in: member's number on the usual price → member price by itself
  const free = s.rooms.find(r => r.status === 'Ready' && !r.booked);
  if (free) {
    const wq = await call('deskQuote', { token: tok, rooms: [free.room], checkin: s.today, checkout: add(s.today, 1), phone: '9123456789' });
    const w = await call('deskCheckIn', { token: tok, room: free.room, guest: 'Walk Member', phone: '9123456789', guests: 1, checkin: s.today, checkout: add(s.today, 1), rate: String(wq.std), advance: 0, method: 'Cash', waOk: false });
    const st = w.ok ? (await call('deskStay', { token: tok, id: w.stay.id })).stay : {};
    console.log('walk-in member', wq.std, wq.rate, wq.note, w.ok || w.error, st.rate, st.rateNote);
    if (!w.ok || wq.rate !== Math.round(wq.std * 0.95) || st.rate !== wq.rate || !/Silver member rate/.test(st.rateNote)) throw new Error('walk-in member price broken');
  } else console.log('walk-in member: no ready room, skipped');
}
{ // festival months (24 Dec to 31 Mar): the advance is not refundable; other dates keep the 3-day rule
  const s = await call('deskState', { token: tok });
  const y = +s.today.slice(0, 4) + (s.today.slice(5) > '12-20' ? 2 : 1);
  const mk = async (ci, co, room) => {
    const c = await call('deskBookingCreate', { token: tok, guest: 'Fest Test', phone: '9876511' + String(room).padStart(3, '0'), guests: 2, roomsNeeded: 1, roomType: 'Deluxe Twin', checkin: ci, checkout: co, rate: '3000', waOk: true, source: 'Phone' });
    if (!c.ok) throw new Error('fest booking create ' + c.error);
    const f = await call('deskBookingConfirm', { token: tok, id: c.booking.id, amount: 1500, method: 'Cash', rooms: [room] });
    if (!f.ok) throw new Error('fest booking confirm ' + f.error);
    return (await call('deskBooking', { token: tok, id: c.booking.id })).booking;
  };
  const fest = await mk(y + '-01-10', y + '-01-12', 9), edge = await mk((y - 1) + '-12-23', (y - 1) + '-12-25', 7), normal = await mk(y + '-06-10', y + '-06-12', 9);
  console.log('festival refund', fest.fest, fest.refundable, '| 23→25 Dec', edge.fest, edge.refundable, '| June', normal.fest, normal.refundable, '|', /NON-REFUNDABLE ADVANCE/.test(s.policy.text));
  if (!fest.fest || fest.refundable !== 0 || !fest.festNoRefund || !edge.fest || edge.refundable !== 0 || normal.fest || normal.refundable !== 1500 || !/NON-REFUNDABLE ADVANCE/.test(s.policy.text)) throw new Error('festival no-refund rule broken');
  const x = await call('deskBookingCancel', { token: tok, id: fest.id, reason: 'test' });
  const after = (await call('deskBooking', { token: tok, id: fest.id })).booking;
  console.log('festival cancel', x.ok || x.error, after.status, after.refunded, after.advancePaid);
  if (!x.ok || after.status !== 'Cancelled' || Number(after.refunded || 0) !== 0) throw new Error('festival cancel refunded money');
  { // cancellation invoice: festival (kept), normal dates (refunded), and a refund given later shows on it
    const view = async u => (await call('deskStatementView', { id: String(u).split('?s=')[1] })).statement;
    const d1 = after.stmtUrl ? await view(after.stmtUrl) : null;
    const x2 = await call('deskBookingCancel', { token: tok, id: normal.id, reason: 'test', method: 'UPI', ref: 'RF123' });
    const a2 = (await call('deskBooking', { token: tok, id: normal.id })).booking, d2 = a2.stmtUrl ? await view(a2.stmtUrl) : null;
    console.log('cancel invoice fest', !!d1, d1 && d1.status, d1 && d1.fest, d1 && d1.paid, d1 && d1.refunded, '| normal', x2.ok || x2.error, d2 && d2.refunded, d2 && d2.daysBefore, d2 && d2.payments.length);
    if (!d1 || d1.status !== 'Cancelled' || !d1.fest || d1.paid !== 1500 || d1.refunded !== 0 || !d2 || d2.refunded !== 1500 || d2.fest || d2.payments.length !== 2 || !(d2.daysBefore >= 3)) throw new Error('cancellation invoice data broken');
    const rf = await call('deskBookingRefund', { token: tok, id: fest.id, amount: 500, method: 'UPI', ref: 'RF500', reason: 'goodwill' });
    const d3 = await view(after.stmtUrl);
    console.log('cancel invoice later refund', rf.ok || rf.error, d3.refunded, d3.payments.length);
    if (!rf.ok || d3.refunded !== 500 || d3.payments.length !== 2) throw new Error('later refund not on the cancellation invoice');
    const kit = await call('deskWaKit', { token: tok });
    const row = kit.ok && JSON.stringify(kit).match(/cancellation invoice with the advance receipt[^"]{0,120}/g);
    console.log('cancel invoice in ready messages', kit.ok || kit.error, row && row.length, row && row[0].slice(0, 110));
    if (!kit.ok || !row || !/\?s=[A-Z0-9]{20}/.test(row.join(' '))) throw new Error('cancellation message has no invoice link');
  }
}
{ // one bill for a guest with several rooms
  const s = await call('deskState', { token: tok });
  const add = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const ready = s.rooms.filter(r => r.status === 'Ready' && !r.booked).slice(0, 3);
  console.log('one bill: ready rooms', ready.map(r => r.room).join());
  if (ready.length >= 2) {
    const ins = [];
    for (const r of ready.slice(0, 2)) {
      const w = await call('deskCheckIn', { token: tok, room: r.room, guest: 'Group Payer', phone: '9811100001', guests: 2, checkin: s.today, checkout: add(s.today, 2), rate: '3000', rateNote: 'Agreed', advance: 0, method: 'Cash', waOk: false });
      if (!w.ok) throw new Error('group check-in ' + w.error); ins.push(w.stay);
    }
    await call('deskItemSave', { token: tok, item: 'Extra mattress', price: 1000, sell: true });
    const ch = await call('deskCharge', { token: tok, room: ins[1].room, item: 'Extra mattress', qty: 1 });
    const v = (await call('deskStay', { token: tok, id: ins[0].id })).stay;
    const o1 = await call('deskCheckOut', { token: tok, id: ins[0].id, nights: 2 });
    const o2 = await call('deskCheckOut', { token: tok, id: ins[1].id, nights: 2 });
    if (!o1.ok || !o2.ok) throw new Error('group check-out ' + (o1.error || o2.error));
    const d = o2.bill.data, it = d.items.find(x => /mattress/i.test(x.label));
    console.log('one bill:', o1.bill.no, o2.bill.no, '| rooms', d.room.no, '| billWith', JSON.stringify(v.billWith), '| item', it && it.where, '| extra ok', ch.ok || ch.error);
    const exp = 3000 * 2 * 2 + 1000;
    const lst = (await call('deskBills', { token: tok })).bills || [];
    const row = lst.find(b => b.no === o2.bill.no) || {};
    console.log('one bill total', row.total, 'expected', exp, '| rooms col', row.rooms);
    if (o1.bill.no !== o2.bill.no || !d.rooms || d.rooms.length !== 2 || d.room.no !== ins.map(x => x.room).sort((a, b) => a - b).join(', ') || !it || it.where !== 'In Room ' + ins[1].room || Number(row.total) !== exp || v.billWith.join() !== String(ins[1].room)) throw new Error('combined bill broken');
    // reverse the second room's check-out: the bill keeps the first room only; checking out again puts it back
    const u = await call('deskUndoCheckout', { token: tok, id: ins[1].id, reason: 'test: still staying' });
    const b1 = (await call('deskBill', { token: tok, id: ins[0].id })).bill;
    console.log('one bill after undo:', u.ok || u.error, b1.no, b1.data.rooms ? b1.data.rooms.length : 1, b1.data.room.no);
    if (u.ok) {
      if (b1.no !== o1.bill.no || (b1.data.rooms && b1.data.rooms.length > 1)) throw new Error('bill after undo broken');
      const o3 = await call('deskCheckOut', { token: tok, id: ins[1].id, nights: 2 });
      if (!o3.ok || o3.bill.no !== o1.bill.no || o3.bill.data.rooms.length !== 2) throw new Error('re-check-out did not rejoin the bill');
    }
  }
}
{ // old separate bills of one guest are put on one bill
  const s = await call('deskState', { token: tok });
  const add = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const ready = s.rooms.filter(r => r.status === 'Ready' && !r.booked).slice(0, 2);
  console.log('merge bills: ready rooms', ready.map(r => r.room).join());
  if (ready.length >= 2) {
    const ins = [];
    for (const r of ready) {
      const w = await call('deskCheckIn', { token: tok, room: r.room, guest: 'Old Twobills', phone: '9811100077', guests: 2, checkin: s.today, checkout: add(s.today, 1), rate: '2500', rateNote: 'Agreed', advance: 0, method: 'Cash', waOk: false });
      if (!w.ok) throw new Error('merge check-in ' + w.error); ins.push(w.stay);
      const so = await call('deskBillSolo', { token: tok, id: w.stay.id, solo: true }); if (!so.ok) throw new Error('solo ' + so.error);
    }
    const o1 = await call('deskCheckOut', { token: tok, id: ins[0].id, nights: 1 });
    const o2 = await call('deskCheckOut', { token: tok, id: ins[1].id, nights: 1 });
    if (!o1.ok || !o2.ok || o1.bill.no === o2.bill.no) throw new Error('separate bills not made ' + (o1.error || o2.error || 'same no'));
    // as it was before the one-bill update: nobody asked for separate bills
    DB.records.filter(r => r.tbl === 'stays' && (r.data.id === ins[0].id || r.data.id === ins[1].id)).forEach(r => { r.data.billSolo = ''; });
    DB.versions.stays = (DB.versions.stays || 0) + 1;
    const r1 = await call('deskBills', { token: tok });
    const m = (r1.merged || [])[0] || {}, rows = r1.bills || [];
    const keep = rows.find(b => b.no === o1.bill.no) || {}, gone = rows.find(b => b.no === o2.bill.no) || {};
    console.log('merge bills:', JSON.stringify(r1.merged), '| kept', keep.no, keep.rooms, keep.total, keep.status, '| other', gone.status);
    const exp = 2500 * 2;
    if (!r1.ok || m.no !== o1.bill.no || (m.cancelled || []).join() !== o2.bill.no || Number(keep.total) !== exp || !/^Cancelled/.test(gone.status || '') || keep.rooms !== ins.map(x => x.room).sort((a, b) => a - b).join(', ')) throw new Error('merge of old bills broken');
    const v = await call('deskBillView', { id: o2.bill.id });
    console.log('merge bills: old link opens', v.ok ? v.bill && v.bill.no || JSON.stringify(Object.keys(v)) : v.error);
    const r2 = await call('deskBills', { token: tok });
    if ((r2.merged || []).length) throw new Error('merge ran twice');
    const b2 = await call('deskBill', { token: tok, id: ins[1].id });
    if (!b2.ok || b2.bill.no !== o1.bill.no) throw new Error('second room does not open the one bill');
  }
}

{ // a rate for each room type in one booking
  const s = await call('deskState', { token: tok });
  const add = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const y = +s.today.slice(0, 4) + 1, ci = y + '-07-07', co = y + '-07-09'; // Tue→Thu, no weekend price
  const q = await call('deskQuote', { token: tok, checkin: ci, checkout: co, roomType: '1 Deluxe Twin + 2 Deluxe Double', roomsNeeded: 3, phone: '9811100088' });
  if (!q.ok || !q.byType || !(q.byType['Deluxe Twin'] > 0)) throw new Error('quote has no price per type ' + JSON.stringify(q).slice(0, 200));
  // 1) usual prices: the total is counted per type, not from a rounded average
  const a = await call('deskBookingCreate', { token: tok, guest: 'Mix Usual', phone: '9811100088', guests: 6, roomsNeeded: 3, roomType: '1 Deluxe Twin + 2 Deluxe Double', checkin: ci, checkout: co, waOk: true, source: 'Phone' });
  if (!a.ok) throw new Error('mix create ' + a.error);
  const expA = 2 * (q.byType['Deluxe Twin'] + 2 * q.byType['Deluxe Double']);
  console.log('per-type usual:', JSON.stringify(a.booking.split), a.booking.total, 'expected', expA, 'auto', a.booking.rateAuto);
  if (a.booking.total !== expA || !a.booking.split || a.booking.split.length !== 2 || !a.booking.rateAuto) throw new Error('usual per-type total wrong');
  // 2) rates typed by the desk for each type
  const b = await call('deskBookingCreate', { token: tok, guest: 'Mix Typed', phone: '9811100089', guests: 5, roomsNeeded: 3, roomType: '2 Deluxe Twin + 1 Deluxe Double', checkin: ci, checkout: co, rate: '', rates: { 'Deluxe Twin': 2800, 'Deluxe Double': 3300 }, waOk: true, source: 'Phone' });
  if (!b.ok) throw new Error('mix typed create ' + b.error);
  const expB = 2 * (2 * 2800 + 3300);
  console.log('per-type typed:', JSON.stringify(b.booking.split), b.booking.total, 'expected', expB, 'advance', b.booking.advanceDue, 'rate', b.booking.rate, 'auto', b.booking.rateAuto);
  if (b.booking.total !== expB || b.booking.advanceDue !== expB / 2 || b.booking.rateAuto) throw new Error('typed per-type total wrong');
  // the advance message carries the breakdown
  const kit = await call('deskWaKit', { token: tok });
  const txt = JSON.stringify(kit).match(/1 × Deluxe Double[^"]{0,300}/);
  console.log('per-type message:', txt && txt[0].replace(/\\n/g, ' | ').slice(0, 220));
  if (!txt || !/2,800/.test(txt[0]) || !/3,300/.test(txt[0])) throw new Error('advance message has no breakdown');
  // 3) edit: change one type's rate, keep the other
  const e = await call('deskBookingUpdate', { token: tok, id: b.booking.id, rates: { 'Deluxe Twin': 2800, 'Deluxe Double': 3500 }, rate: '' });
  if (!e.ok || e.booking.total !== 2 * (2 * 2800 + 3500)) throw new Error('per-type edit wrong ' + (e.error || e.booking.total));
  // an edit that sends nothing about rates keeps them
  const e2 = await call('deskBookingUpdate', { token: tok, id: b.booking.id, notes: 'late arrival' });
  if (!e2.ok || e2.booking.total !== 2 * (2 * 2800 + 3500)) throw new Error('rates lost on a plain edit ' + (e2.error || e2.booking.total));
  // 4) confirm with real rooms, then check in: each room gets its type's rate
  const rooms = s.rooms.map(r => ({ no: r.room, k: /large/i.test(r.type) ? 'Large Twin' : /twin/i.test(r.type) ? 'Deluxe Twin' : 'Deluxe Double' }));
  const tw = rooms.filter(r => r.k === 'Deluxe Twin').slice(0, 2).map(r => r.no), dbl = rooms.filter(r => r.k === 'Deluxe Double').slice(0, 1).map(r => r.no);
  const c = await call('deskBookingConfirm', { token: tok, id: b.booking.id, rooms: tw.concat(dbl), rate: '', amount: e.booking.advanceDue, method: 'Cash' });
  console.log('per-type confirm:', c.ok || c.error, c.ok && c.booking.total, c.ok && JSON.stringify(c.booking.split));
  if (!c.ok || c.booking.total !== 2 * (2 * 2800 + 3500)) throw new Error('per-type confirm wrong');
  // 5) one rate typed for all rooms still works and clears the per-type rates
  const f = await call('deskBookingUpdate', { token: tok, id: a.booking.id, rate: 3000 });
  console.log('flat rate on a mix:', f.ok || f.error, f.ok && f.booking.total, f.ok && f.booking.split);
  if (!f.ok || f.booking.total !== 2 * 3 * 3000 || f.booking.split) throw new Error('flat rate on a mix wrong');
}
{ // advance messages for a booking use the agreed price, not the price list
  const s = await call('deskState', { token: tok });
  const y = +s.today.slice(0, 4) + 1, ci = y + '-08-03', co = y + '-08-08'; // 5 nights
  const a = await call('deskBookingCreate', { token: tok, guest: 'Agreed Price', phone: '9811100090', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Double (King)', checkin: ci, checkout: co, rate: 4300, waOk: true, source: 'Phone' });
  if (!a.ok || a.booking.total !== 21500 || a.booking.advanceDue !== 10750) throw new Error('agreed price booking ' + (a.error || a.booking.total));
  const kit = await call('deskWaKit', { token: tok });
  const row = kit.enq.filter(x => x.booking === a.booking.id)[0];
  if (!row) throw new Error('no ready messages for the booking: ' + Object.keys(kit).join());
  const kinds = row.msgs.map(m => m.kind).join();
  const adv = row.msgs.filter(m => m.kind === 'advance')[0], pend = row.msgs.filter(m => m.kind === 'advpending')[0], paid = row.msgs.filter(m => m.kind === 'paid')[0];
  console.log('agreed price kinds:', kinds);
  console.log('agreed price advance:', adv.text.replace(/\n/g, ' | ').slice(0, 330));
  const all = row.msgs.map(m => m.text).join('\n');
  if (/rooms/.test(',' + kinds + ',') && row.msgs.some(m => m.kind === 'rooms')) throw new Error('price list message still shown for a booking');
  if (!/21,500/.test(adv.text) || !/10,750/.test(adv.text) || !/4,300/.test(adv.text) || !/21,500/.test(pend.text) || !/10,750/.test(pend.text) || !/4,300/.test(pend.text) || !/10,750/.test(paid.text)) throw new Error('advance messages do not use the agreed price');
  const usual = (await call('deskQuote', { token: tok, checkin: ci, checkout: co, roomType: 'Deluxe Double (King)', roomsNeeded: 1 })).std;
  if (usual !== 4300 && new RegExp(String(usual * 5).replace(/(\d)(?=(\d{3})+$)/, '$1,')).test(all)) throw new Error('usual price total leaked into the messages');
  // an agreed smaller advance is used as it is
  const ad = await call('deskBookingAdvance', { token: tok, id: a.booking.id, amount: 5000 });
  const kit2 = await call('deskWaKit', { token: tok });
  const row2 = kit2.enq.filter(x => x.booking === a.booking.id)[0], adv2 = row2.msgs.filter(m => m.kind === 'advance')[0];
  console.log('agreed advance 5000:', ad.ok || ad.error, /Advance to pay now: ₹5,000/.test(adv2.text), /Balance at check-in: ₹16,500/.test(adv2.text));
  if (!ad.ok || !/Advance to pay now: ₹5,000/.test(adv2.text) || !/Balance at check-in: ₹16,500/.test(adv2.text)) throw new Error('agreed advance not used');
}

{ // one room type sent the new way (rates for one type): negotiated rate, then back to the usual price
  const s = await call('deskState', { token: tok });
  const y = +s.today.slice(0, 4) + 1, ci = y + '-09-07', co = y + '-09-09';
  const a = await call('deskBookingCreate', { token: tok, guest: 'One Type', phone: '9811100091', guests: 4, roomsNeeded: 2, roomType: 'Deluxe Twin', checkin: ci, checkout: co, rate: '', rates: { 'Deluxe Twin': 2600 }, waOk: true, source: 'Phone' });
  if (!a.ok || a.booking.total !== 2 * 2 * 2600 || a.booking.rate !== 2600 || a.booking.rateAuto) throw new Error('one-type rates wrong ' + (a.error || a.booking.total));
  const q = await call('deskQuote', { token: tok, checkin: ci, checkout: co, roomType: 'Deluxe Twin', roomsNeeded: 2, phone: '9811100091' });
  const e = await call('deskBookingUpdate', { token: tok, id: a.booking.id, rate: '', rates: { 'Deluxe Twin': q.rate } });
  console.log('one type rates:', a.booking.total, '→ usual', e.ok && e.booking.rate, e.ok && e.booking.total, e.ok && e.booking.rateAuto);
  if (!e.ok || e.booking.rate !== q.rate || e.booking.total !== 4 * q.rate || !e.booking.rateAuto) throw new Error('back to usual price failed');
  const st = (await call('deskState', { token: tok })).typeRates;
  if (st !== true) throw new Error('state has no typeRates flag');
}

{ // ---- Payment receipts: standalone, cumulative, with the cumulative document ----
  const r1 = await call('deskReceiptSave', { token: tok, guest: { name: 'Walkin Guest', phone: '9800012345' }, room: '7', roomType: 'Deluxe Double', agreed: 10000, dueBy: '2027-01-10',
    payments: [{ date: '2026-12-02', method: 'UPI', ref: '452712183905', amount: 2000 }] });
  if (!r1.ok || !r1.receipt.id || r1.receipt.paid !== 2000) throw new Error('receipt create failed ' + (r1.error || r1.receipt.paid));
  const rid = r1.receipt.id, rno = r1.receipt.no;
  // add a 2nd (cash) and a 3rd (UPI) payment by saving the full list back
  const r2 = await call('deskReceiptSave', { token: tok, id: rid, guest: { name: 'Walkin Guest', phone: '9800012345' }, room: '7', agreed: 10000, dueBy: '2027-01-10',
    payments: [{ date: '2026-12-02', method: 'UPI', ref: '452712183905', amount: 2000 }, { date: '2026-12-10', method: 'Cash', amount: 3000 }] });
  if (!r2.ok || r2.receipt.paid !== 5000 || r2.receipt.payments.length !== 2) throw new Error('receipt add payment failed ' + (r2.error || r2.receipt.paid));
  // cash payment must carry no reference; balance = agreed - paid
  if (r2.receipt.payments[1].method !== 'Cash' || r2.receipt.payments[1].ref !== '') throw new Error('cash ref not blank');
  // public view of the latest payment (receipt #2): cumulative doc shows both payments, balance 5000
  const v = await call('deskReceiptView', { id: rid });
  if (!v.ok || v.receipt.payments.length !== 2 || v.receipt.thisPayment !== 1) throw new Error('receipt view wrong');
  const html = (await import('../../staff/bill.js')).default.receiptHTML(Object.assign({}, v.receipt, { url: 'x' }));
  const okHtml = /PAYMENT RECEIPT/.test(html) && /Part payment received/.test(html) && /Balance due/.test(html) && html.indexOf('452712183905') >= 0;
  // final payment settles it → paid in full, no bank box
  const r3 = await call('deskReceiptSave', { token: tok, id: rid, agreed: 10000,
    payments: [{ date: '2026-12-02', method: 'UPI', ref: '452712183905', amount: 2000 }, { date: '2026-12-10', method: 'Cash', amount: 3000 }, { date: '2026-12-20', method: 'UPI', ref: '2288', amount: 5000 }] });
  const vf = await call('deskReceiptView', { id: rid });
  const NB = (await import('../../staff/bill.js')).default;
  const hf = NB.receiptHTML(Object.assign({}, vf.receipt, { url: 'x' }));
  const settled = NB.receiptCompute(vf.receipt).settled === true && /paidimg|Paid in full/.test(hf) && !/To pay the balance/.test(hf);
  // list + delete
  const lst = await call('deskReceipts', { token: tok });
  const listed = (lst.receipts || []).some(x => x.id === rid && x.paid === 10000);
  const del = await call('deskReceiptDelete', { token: tok, id: rid });
  const gone = (await call('deskReceiptView', { id: rid })).error === 'no_receipt';
  console.log('receipts:', 'create/add', r2.receipt.paid === 5000, 'view', v.ok, 'html', okHtml, 'no', rno, 'settled', settled, 'listed', listed, 'deleted', del.ok && gone);
  if (!okHtml || !settled || !listed || !(del.ok && gone)) throw new Error('receipt flow failed');
}

{ // ---- Payment receipt auto-linked to a stay: mirrors Take payment, one per stay, live cumulative ----
  const s = await call('deskState', { token: tok });
  const occ = s.rooms.find(r => /occupied/i.test(r.status||'') && r.stay && r.stay.id);
  if (!occ) throw new Error('no occupied room for linked receipt test');
  const sid = occ.stay.id;
  const r1 = await call('deskReceiptForStay', { token: tok, id: sid });
  if (!r1.ok || !r1.receipt.linked) throw new Error('linked receipt wrong ' + (r1.error || JSON.stringify(r1.receipt)));
  const p0 = r1.receipt.paid, n0 = r1.receipt.payments.length;
  await call('deskPay', { token: tok, id: sid, amount: 2000, method: 'Cash' });
  const r2 = await call('deskReceiptForStay', { token: tok, id: sid });
  if (r2.receipt.paid !== p0 + 2000 || r2.receipt.payments.length !== n0 + 1) throw new Error('linked receipt did not auto-update ' + r2.receipt.paid + ' vs ' + (p0+2000));
  const v = await call('deskReceiptView', { id: r2.receipt.id });
  const okv = v.ok && v.receipt.payments.length === n0 + 1 && v.receipt.thisPayment === n0;
  const only = r1.receipt.id === r2.receipt.id && (await call('deskReceipts', { token: tok })).receipts.filter(x => x.id === r1.receipt.id).length === 1;
  // opening / sending must not freeze the total: an item added later still raises it
  await call('deskReceiptSave', { token: tok, id: r2.receipt.id, guest: r2.receipt.guest, room: String(r2.receipt.room), agreed: r2.receipt.agreed });
  const stv = (await call('deskStay', { token: tok, id: sid })).stay;
  await call('deskCharge', { token: tok, room: occ.room, item: 'Water bottle', qty: 1 });
  const r3 = (await call('deskReceiptForStay', { token: tok, id: sid })).receipt, stv2 = (await call('deskStay', { token: tok, id: sid })).stay;
  const bal = r => r.agreed - r.paid + r.refunded;
  if (!(stv2.balance > stv.balance) || Math.abs(bal(r3) - stv2.balance) > 0.5) throw new Error('receipt balance does not follow the room ' + bal(r3) + ' vs ' + stv2.balance);
  const rf = await call('deskRefund', { token: tok, id: sid, amount: 300, method: 'Cash', reason: 'test' });
  const r4 = (await call('deskReceiptForStay', { token: tok, id: sid })).receipt, stv3 = (await call('deskStay', { token: tok, id: sid })).stay;
  if (!rf.ok || r4.refunded < 300 || Math.abs(bal(r4) - stv3.balance) > 0.5) throw new Error('refund not on receipt ' + (rf.error || bal(r4) + ' vs ' + stv3.balance));
  // every paid guest in the house has a receipt whose balance equals the room's
  const all = (await call('deskReceipts', { token: tok })).receipts, st5 = await call('deskState', { token: tok });
  for (const r of st5.rooms.filter(r => r.stay && r.stay.id && !r.stay.comp)) { const v = (await call('deskStay', { token: tok, id: r.stay.id })).stay; const x = (await call('deskReceiptForStay', { token: tok, id: r.stay.id })).receipt;
    if (v.payments.some(p => p.amount > 0) && !all.some(a => a.id === x.id)) throw new Error('no automatic receipt for room ' + r.room);
    if (Math.abs(bal(x) - v.balance) > 0.5) throw new Error('room ' + r.room + ' receipt ' + bal(x) + ' vs ' + v.balance); }
  const saved = await call('deskReceiptSave', { token: tok, id: r2.receipt.id, guest: { name: r2.receipt.guest.name || 'Guest' }, agreed: 99000, dueBy: '2027-01-05' });
  const okAgreed = saved.receipt.agreed === 99000 && saved.receipt.paid === p0 + 2000 && saved.receipt.payments.length === n0 + 1;
  console.log('linked receipt:', 'init', p0, 'after pay', r2.receipt.paid, 'view', okv, 'one-per-stay', only, 'agreed', okAgreed);
  if (!okv || !only || !okAgreed) throw new Error('linked receipt flow failed');
}

{ // ---- booking confirmation with the advance receipt: only once the advance is in, same link turns into the cancellation invoice ----
  const s = await call('deskState', { token: tok }), y = +s.today.slice(0, 4) + 2;
  const a = await call('deskBookingCreate', { token: tok, guest: 'Conf Guest', phone: '9811100777', guests: 4, roomsNeeded: 2, roomType: 'any', checkin: y + '-06-04', checkout: y + '-06-07', waOk: true, source: 'Phone' });
  const early = await call('deskConfirmation', { token: tok, id: a.booking.id });
  const c = await call('deskBookingConfirm', { token: tok, id: a.booking.id, rooms: [1, 2], amount: 5000, method: 'UPI', ref: '452712183905' });
  if (!c.ok) throw new Error('confirm ' + c.error);
  const d = await call('deskConfirmation', { token: tok, id: a.booking.id }), anon = await call('deskConfirmation', { id: a.booking.id });
  const f = d.confirmation, key = d.url.split('?s=')[1], pub = await call('deskStatementView', { id: key });
  const lines = f.split.reduce((n, x) => n + x.n * x.rate * f.nights, 0);
  const html = (await import('../../staff/bill.js')).default.confirmHTML(f, {});
  const okC = !early.ok && !anon.ok && Math.abs(lines - f.total) < 1 && f.payments.length === 1 && f.payments[0].ref === '452712183905' && !f.fest && pub.confirmation && !JSON.stringify(pub).includes('9811100777') && /Welcome to Nikadi Guest House/.test(html) && /ADVANCE RECEIVED/.test(html) && /full refund/.test(html);
  await call('deskBookingCancel', { token: tok, id: a.booking.id, reason: 'test', note: 'test', refund: 0 });
  const after = await call('deskStatementView', { id: key });
  console.log('booking confirmation:', okC, 'after cancel → invoice', !!after.statement && !after.confirmation);
  if (!okC || !after.statement || after.confirmation) throw new Error('booking confirmation failed ' + JSON.stringify({ early: early.error, f, after }));
}

{ // ---- cancellation corrected later and reversed (owner, 26 Dec 2026): invoice, money, rooms, links follow ----
  const s = await call('deskState', { token: tok }), t0 = s.today, add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), y = +t0.slice(0, 4) + 3;
  const B = (await import('../../staff/bill.js')).default, must = (r, w) => { if (!r.ok) throw new Error(w + ' ' + r.error); return r; }, chk = (c, w, x) => { if (!c) throw new Error('cancel edit: ' + w + ' ' + JSON.stringify(x || '')); };
  const mk = async (ci, co, room, n) => { const a = must(await call('deskBookingCreate', { token: tok, guest: 'Edit Guest ' + n, phone: '98111007' + n, guests: 2, roomsNeeded: 1, roomType: 'any', checkin: ci, checkout: co, waOk: true, source: 'Phone' }), 'create'); return must(await call('deskBookingConfirm', { token: tok, id: a.booking.id, rooms: [room], amount: 3000, method: 'UPI', ref: 'R' + n }), 'confirm').booking; };
  const doc = async (id) => { const l = must(await call('deskNoShowLink', { token: tok, id }), 'link'); const p = must(await call('deskStatementView', { id: l.url.split('?s=')[1] }), 'view'); return p.statement ? B.noShowHTML(p.statement, {}) : 'CONF ' + B.confirmHTML(p.confirmation, {}); };
  // 1. guest cancels late, corrected to "we cancelled": refund due, then refunded, message is an apology
  let b = await mk(y + '-06-10', y + '-06-12', 5, 31);
  must(await call('deskBookingCancel', { token: tok, id: b.id, kind: 'guest', reason: 'x', refund: 0 }), 'cancel');
  let h = await doc(b.id); chk(/Cancelled by the guest ·/.test(h) && /Advance kept \(not refundable\)/.test(h), 'guest doc');
  let e = must(await call('deskBookingCloseEdit', { token: tok, id: b.id, kind: 'house', reason: 'Room repair' }), 'edit').booking;
  h = await doc(b.id); chk(e.closeKind === 'house' && /refund due to you/.test(h) && /Refund due to the guest/.test(h) && !/Why the advance is kept/.test(h) && !/Room repair/.test(h), 'house doc', e);
  let kit = must(await call('deskWaKit', { token: tok }), 'kit'); let row = JSON.stringify(kit).includes('We have had to cancel your reservation ' + b.id); 
  must(await call('deskBookingRefund', { token: tok, id: b.id, amount: 3000, method: 'UPI', ref: 'BK1', reason: 'we cancelled' }), 'refund'); h = await doc(b.id); chk(/advance refunded in full/.test(h) && /BK1/.test(h), 'house refunded');
  chk((await call('deskBookingCloseEdit', { token: tok, id: b.id, kind: 'noshow' })).error === 'not_arrival_day', 'noshow too early');
  chk((await call('deskBookingCloseEdit', { token: tok, id: b.id, kind: 'house', date: add(t0, 1) })).error === 'close_date', 'future date');
  // 2. reversed while the refund was really sent: pending, rooms free; then not possible twice
  let r = must(await call('deskBookingReopen', { token: tok, id: b.id }), 'reopen').booking; chk(r.status === 'Pending' && !r.rooms.length && r.closeLog.length === 3, 'pending', r);
  chk((await call('deskBookingReopen', { token: tok, id: b.id })).error === 'not_cancelled', 'twice');
  // 3. refund never sent: removed, confirmed again in another room when the old one is taken
  b = await mk(y + '-07-10', y + '-07-12', 5, 32);
  must(await call('deskBookingCancel', { token: tok, id: b.id, kind: 'guest', reason: 'x', method: 'UPI', ref: 'NOTSENT' }), 'cancel2');
  await mk(y + '-07-11', y + '-07-13', 5, 33);
  let c = (await call('deskBooking', { token: tok, id: b.id })).booking, pid = c.payments.filter(p => p.amount < 0).map(p => p.id);
  chk((await call('deskBookingReopen', { token: tok, id: b.id, undo: pid })).error === 'room_booked', 'clash');
  chk((await call('deskBooking', { token: tok, id: b.id })).booking.refunded === 3000, 'clash must not touch money');
  r = must(await call('deskBookingReopen', { token: tok, id: b.id, undo: pid, rooms: [3] }), 'reopen2').booking; chk(r.status === 'Confirmed' && r.rooms[0] === 3 && r.refunded === 0 && r.advancePaid === 3000 && r.total === b.total, 'confirmed again', r);
  let cv = must(await call('deskConfirmation', { token: tok, id: b.id }), 'conf'); let pub = await call('deskStatementView', { id: cv.url.split('?s=')[1] }); chk(!!pub.confirmation, 'link shows confirmation');
  // 4. we cancel, refund later
  r = must(await call('deskBookingCancel', { token: tok, id: b.id, kind: 'house', later: true, reason: 'overbooked' }), 'house later').booking; chk(r.status === 'Cancelled' && r.refunded === 0 && /still to refund/.test(r.closeNote), 'later', r);
  // 5. no-show corrected to cancelled by guest 5 days earlier, and back
  b = await mk(t0, add(t0, 2), (await call('deskCalendar', { token: tok, from: t0, days: 3 })).rooms.map(x => x.room).find(n => true && !s.rooms.find(z => z.room === n && z.status === 'Occupied')), 34).catch(() => null);
  if (b) { must(await call('deskBookingNoShow', { token: tok, id: b.id }), 'ns'); chk(/no-show/i.test(await doc(b.id)), 'ns doc'); e = must(await call('deskBookingCloseEdit', { token: tok, id: b.id, kind: 'guest', reason: 'called us' }), 'ns→guest').booking; chk(e.status === 'Cancelled', 'ns→guest'); chk(/Cancelled by the guest/.test(await doc(b.id)), 'doc guest');
    e = must(await call('deskBookingCloseEdit', { token: tok, id: b.id, kind: 'noshow' }), 'back').booking; chk(e.status === 'No-show', 'back ns'); r = must(await call('deskBookingReopen', { token: tok, id: b.id }), 'late guest').booking; chk(r.status === 'Confirmed', 'late guest came'); must(await call('deskBookingCancel', { token: tok, id: b.id, refund: 0, reason: 'x' }), 'clean'); }
  console.log('cancellation edit + reverse: true · apology message', row, '· same-day no-show tested', !!b);
  if (!row) throw new Error('apology message missing');
}
/* ---- 26 Dec 2026: no payment for a room that is not free (website request, personal payment link, payment reported by the guest) ---- */
{
  const ok = (c, m) => { if (!c) { console.log('PAYLINK FAIL', m); process.exit(1); } };
  const ow = tok, D = (n) => new Date(Date.now() + 330 * 60000 + n * 864e5).toISOString().slice(0, 10);
  { let n = 0; for (const r of DB.records) if (r.tbl === 'rooms' && n < 2) { r.data.type = 'Large Twin'; n++; } DB.versions.rooms = (DB.versions.rooms || 0) + 1; }
  const a = D(300), b = D(301), base = { guests: 2, roomsNeeded: 1, roomType: 'Large Twin', checkin: a, checkout: b, waOk: true };
  await call('deskSiteShow', { token: ow, day: a, show: 'full' });
  ok((await call('deskBookingRequest', { ...base, guest: 'Sold Out', phone: '9800077001' })).error === 'sold_out', 'front desk said Sold out');
  await call('deskSiteShow', { token: ow, day: a, show: 'auto' });
  const r1 = await call('deskBookingRequest', { ...base, guest: 'Guest One', phone: '9800077001' }); ok(r1.ok, 'request 1 ' + JSON.stringify(r1));
  const i1 = await call('deskPayInfo', { b: r1.id }); ok(i1.state === 'pay' && i1.upi && i1.due > 0 && i1.hold > 0 && !JSON.stringify(i1).includes('9800077001'), 'free room: pay at once, room held ' + JSON.stringify(i1));
  await call('deskSiteShow', { token: ow, day: a, show: 'full' }); const ix = await call('deskPayInfo', { b: r1.id }); ok(ix.state === 'full' && !ix.upi && !ix.bank && !ix.uri, 'Sold out switched on: details locked'); await call('deskSiteShow', { token: ow, day: a, show: 'auto' });
  const r1b = await call('deskBookingRequest', { ...base, guest: 'Second Online', phone: '9800077011' }); ok(r1b.ok, 'second online'); ok((await call('deskBookingRequest', { ...base, guest: 'Third Online', phone: '9800077012' })).error === 'sold_out', 'both rooms are held');
  await call('deskBookingCancel', { token: ow, id: r1b.id, reason: 'test' }); ok((await call('deskState', { token: ow })).online.some(x => x.id === r1.id), 'new online booking in the staff app');
  const mk = async (g, p) => (await call('deskBookingCreate', { ...base, token: ow, guest: g, phone: p })).booking.id;
  const b2 = await mk('Guest Two', '9800077002'), b3 = await mk('Guest Three', '9800077003');
  ok((await call('deskPayInfo', { b: b3 })).state === 'pay', 'desk booking can pay ' + JSON.stringify(await call('deskPayInfo', { b: b3 })));
  ok((await call('deskPayReport', { b: b2, ref: '123', amount: 2500 })).error === 'bad_ref', 'bad ref');
  const rep = await call('deskPayReport', { b: b2, ref: '111122223333', amount: 2500, method: 'UPI' }); ok(rep.ok, 'report ' + JSON.stringify(rep));
  ok((await call('deskPayInfo', { b: b2 })).state === 'reported', 'reported');
  const v2 = (await call('deskBooking', { token: ow, id: b2 })).booking; ok(v2.said && v2.said.ref === '111122223333' && v2.advancePaid === 0, 'desk sees it, not counted as money');
  await call('deskPayReport', { b: r1.id, ref: '111122223333', amount: 2500, method: 'UPI' });
  ok(/Guest Two/i.test((await call('deskBooking', { token: ow, id: r1.id })).booking.said.used), 'same number twice is pointed out');
  ok((await call('deskPayInfo', { b: b3 })).state === 'full', 'two Large Twins are taken by reported payments: third guest must not pay');
  ok((await call('deskBookingRequest', { ...base, guest: 'Guest Four', phone: '9800077004' })).error === 'sold_out', 'website says sold out');
  const lt = (await call('deskState', { token: ow })).rooms.filter(x => /large/i.test(x.type)).map(x => x.room);
  const cf = { token: ow, id: b2, rooms: [lt[0]], amount: 2500, method: 'UPI', ref: '111122223333' };
  ok((await call('deskBookingConfirm', cf)).error === 'ref_used', 'warned'); ok((await call('deskBookingConfirm', { ...cf, refSure: true })).ok, 'confirm');
  ok((await call('deskPayInfo', { b: b2 })).state === 'confirmed', 'confirmed page');
  const q = D(320).replace(/-/g, '').slice(2) + '-' + D(321).replace(/-/g, '').slice(2) + '-1D-2500', iq = await call('deskPayInfo', { q }); ok(iq.state === 'pay' && iq.ask && iq.due === 2500, 'enquiry link');
  const rq = await call('deskPayReport', { q, ref: '444455556666', amount: 2500, method: 'UPI', guest: 'From Link', phone: '9800077009' }); ok(rq.ok, 'enquiry report ' + JSON.stringify(rq));
  const vq = (await call('deskBooking', { token: ow, id: rq.id })).booking; ok(vq.status === 'Pending' && vq.said && vq.advanceDue === 2500, 'enquiry payer is now in the staff app');
  ok((await call('deskPayInfo', { b: 'BNOPE' })).error === 'no_booking', 'unknown');
  console.log('payment links: sold out blocked, pay only when free, reported payments shown: true');

  /* hold times, guest cancels from the member app, refusing a guest who has paid */
  const hold = async (n, ph) => (await call('deskBookingRequest', { guest: 'Hold ' + n, phone: ph, guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: D(n), checkout: D(n + 1), waOk: true }));
  const h1 = await hold(1, '9800077031'), h5 = await hold(5, '9800077032'), h60 = await hold(330, '9800077033');
  ok((!h1.ok || h1.hold === 60) && (!h5.ok || h5.hold === 120) && h60.hold === 240, 'hold times ' + JSON.stringify([h1, h5, h60]));
  const jn = await call('join', { name: 'Own Booking', phone: '9800077033', email: 'o@example.com', password: 'secret1', city: 'K' }); ok(jn.token && jn.stays.bookings[0].id === h60.id && jn.stays.bookings[0].more, 'guest sees the booking ' + JSON.stringify(jn).slice(0, 300));
  ok((await call('deskGuestCancel', { phone: '9800077033', id: h60.id, agree: true, _internal: true })).error === 'unknown_action', 'not from outside');
  ok((await call('bookingCancel', { token: jn.token, id: b3, agree: true })).error === 'no_booking', 'only own bookings'); ok((await call('bookingCancel', { token: jn.token, id: h60.id })).error === 'agree_required', 'terms');
  ok((await call('bookingCancel', { token: jn.token, id: h60.id, agree: true })).state === 'cancelled', 'unpaid: cancelled at once');
  const g2 = (await call('deskBookingRequest', { guest: 'Paid Guest', phone: '9800077033', guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: '2027-08-10', checkout: '2027-08-11', waOk: true })).id;
  await call('deskPayReport', { b: g2, ref: '888877776666', amount: 2000 }); const vb = (await call('deskState', { token: ow })).rooms.find(x => /double/i.test(x.type)).room;
  ok((await call('deskBookingConfirm', { token: ow, id: g2, rooms: [vb], amount: 2000, method: 'UPI', ref: '888877776666' })).ok, 'conf g2');
  const ask = await call('bookingCancel', { token: jn.token, id: g2, agree: true, reason: 'plans' }); ok(ask.state === 'asked' && ask.stays.bookings.find(x => x.id === g2).more.refund === 2000, 'paid: a request, refund by policy');
  const vg = (await call('deskBooking', { token: ow, id: g2 })).booking; ok(vg.status === 'Confirmed' && vg.cancelAsk && vg.refundable === 2000 && (await call('deskState', { token: ow })).online[0].cancel, 'desk sees the request first');
  ok((await call('bookingCancel', { token: jn.token, id: g2, undo: true })).state === 'kept', 'keep'); await call('bookingCancel', { token: jn.token, id: g2, agree: true });
  ok((await call('deskBookingCancel', { token: ow, id: g2, kind: 'guest', refund: '2000', method: 'UPI', ref: 'R1' })).booking.refunded === 2000, 'refund as per policy');
  const rf = (await call('deskBookingRequest', { guest: 'Refused Guest', phone: '9800077040', guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: D(335), checkout: D(336), waOk: true })).id;
  await call('deskPayReport', { b: rf, ref: '555544443333', amount: 2500 });
  const rx = await call('deskBookingCancel', { token: ow, id: rf, kind: 'house', paidIn: true, reason: 'room problem' }); ok(rx.ok && rx.booking.status === 'Cancelled' && rx.booking.advancePaid === 2500 && rx.booking.refunded === 0 && rx.booking.stmt, 'refused, money owed ' + JSON.stringify(rx).slice(0, 300));
  const pr = await call('deskPayInfo', { b: rf }); ok(pr.state === 'refund' && pr.paid === 2500 && !pr.upi, 'refund page');
  const kw = (await call('deskWaKit', { token: ow })); ok(JSON.stringify(kw).includes('UPI QR code'), 'message asks for the UPI QR');
  ok((await call('deskBookingRefund', { token: ow, id: rf, amount: '2500', method: 'UPI', ref: 'R2', reason: 'refund' })).ok && (await call('deskPayInfo', { b: rf })).state === 'closed', 'refunded');
  console.log('holds, guest cancellation, refused and refunded: true');

  /* 50% or the whole amount: shown to the desk; the same no-refund rule for both */
  const ff = (await call('deskBookingRequest', { guest: 'Full Payer', phone: '9800077050', guests: 1, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: '2027-02-10', checkout: '2027-02-11', waOk: true })).id;
  const fi = await call('deskPayInfo', { b: ff }); ok(fi.full > fi.due && fi.full === fi.total, 'two amounts ' + JSON.stringify(fi)); await call('deskPayReport', { b: ff, ref: '121212121212', amount: fi.full });
  ok((await call('deskBooking', { token: ow, id: ff })).booking.said.full === true, 'desk: full payment');
  const fc = (await call('deskBookingConfirm', { token: ow, id: ff, rooms: [vb], amount: fi.full, method: 'UPI', ref: '121212121212' })).booking; ok(fc.paidKind === 'full' && fc.refundable === 0, 'full received; festival: nothing is refunded ' + JSON.stringify([fc.paidKind, fc.refundable]));
  ok((await call('deskPayInfo', { b: ff })).full === 0, 'nothing left');
  console.log('50% or full: true');

  /* discounts, "same booking?", joining two bookings */
  const N = { guest: 'Disc Guest', phone: '9800077060', guests: 3, roomsNeeded: 1, roomType: 'Deluxe Double', rate: 4000, checkin: '2027-09-10', checkout: '2027-09-12', waOk: true, token: ow };
  const d1 = (await call('deskBookingCreate', { ...N, discKind: 'pct', discVal: 10 })).booking; ok(d1.total === 7200 && d1.discount === 800 && d1.advanceDue === 3600, 'percent ' + JSON.stringify([d1.total, d1.discount]));
  const d2 = (await call('deskDiscount', { token: ow, id: d1.id, discKind: 'amt', discVal: 500 })).booking; ok(d2.total === 7500 && d2.discText === 'Special discount', 'rupees');
  ok((await call('deskBookingUpdate', { token: ow, id: d1.id, notes: 'x' })).booking.total === 7500, 'edit keeps it'); ok((await call('deskDiscount', { token: ow, id: d1.id, discKind: 'pct', discVal: 120 })).error === 'bad_discount', 'max 100');
  const tw = await call('deskBookingCreate', { ...N }); ok(tw.ok && !tw.booking && tw.same[0].id === d1.id && tw.same[0].samePhone, 'asked: same booking? ' + JSON.stringify(tw).slice(0, 200));
  ok((await call('deskBookingCreate', { ...N, phone: '9800077061', guest: 'Mr. disc  guest' })).same[0].id === d1.id, 'same name, other phone: asked');
  ok(!(await call('deskBookingCreate', { ...N, phone: '9800077062', guest: 'Someone Else' })).same, 'another guest: not asked');
  const d3 = (await call('deskBookingCreate', { ...N, newOk: true })).booking; ok(d3 && !d3.same, 'new booking on purpose: not asked again');
  ok(!(await call('deskBooking', { token: ow, id: d1.id })).booking.same, 'nor on the first one');
  await call('deskBookingConfirm', { token: ow, id: d1.id, rooms: [vb], amount: 3750, method: 'Cash' });
  const web = await call('deskBookingRequest', { guest: 'Disc Guest', phone: '9800077060', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: N.checkin, checkout: N.checkout, waOk: true, email: 'd@example.com', discKind: 'pct', discVal: 90 });
  if (web.id !== d3.id) { const wv = (await call('deskBooking', { token: ow, id: web.id })).booking; ok(wv.discount === 0, 'the public cannot give a discount'); }
  const cp = (await call('deskBookingCreate', { ...N, checkin: '2027-10-01', checkout: '2027-10-02', newOk: true })).booking, cq = await call('deskBookingRequest', { guest: 'Disc guest', phone: '9800077063', email: 'd@example.com', guests: 2, roomsNeeded: 1, roomType: 'Deluxe Double', checkin: '2027-10-01', checkout: '2027-10-02', waOk: true });
  ok((await call('deskBooking', { token: ow, id: cq.id })).booking.same[0].id === cp.id, 'website copy is pointed out');
  const mg = await call('deskBookingMerge', { token: ow, id: cq.id, into: cp.id }); ok(mg.booking.id === cp.id && mg.booking.email === 'd@example.com' && mg.booking.merged === cq.id, 'joined ' + JSON.stringify(mg).slice(0, 200));
  ok((await call('deskBooking', { token: ow, id: cq.id })).booking.id === cp.id && (await call('deskPayInfo', { b: cq.id })).id === cp.id && !DB.records.some(r => r.tbl === 'bookings' && r.data.id === cq.id), 'the copy vanished, its number opens the other');
  ok((await call('deskBookingMerge', { token: ow, id: d1.id, into: d3.id })).error === 'merge_money', 'never when money is on it');
  for (const r of DB.records) if (r.tbl === 'rooms' && r.data.status !== 'Ready') { r.data.status = 'Ready'; r.data.stay = ''; } for (const r of DB.records) if (r.tbl === 'stays' && r.data.status === 'In house') r.data.status = 'Checked out'; for (const r of DB.records) if (r.tbl === 'bookings' && r.data.status === 'Confirmed') r.data.status = 'Cancelled'; for (const k of ['rooms', 'stays', 'bookings']) DB.versions[k] = (DB.versions[k] || 0) + 1; // everyone has left
  const td = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), st1 = await call('deskState', { token: ow }), fr = st1.rooms.filter(x => x.status === 'Ready').map(x => x.room).slice(0, 2);
  if (fr.length === 2) {
    const g = (await call('deskBookingCreate', { ...N, phone: '9800077070', guest: 'Two Rooms', guests: 4, roomsNeeded: 2, checkin: td, checkout: D(1), discKind: 'amt', discVal: 1001 })).booking;
    const cf2 = await call('deskBookingConfirm', { token: ow, id: g.id, rooms: fr, amount: 3000, method: 'Cash' });
    if (cf2.ok) { const wk = await call('deskCheckIn', { token: ow, room: fr[0], guest: 'Two Rooms', phone: '9800077070', guests: 2, checkin: td, checkout: D(1), rate: 4000, waOk: true }); ok(wk.same && wk.same[0].id === g.id, 'walk-in with a booking: asked');
      const ci = await call('deskBookingCheckIn', { token: ow, id: g.id }); ok(ci.ok, 'in ' + JSON.stringify(ci).slice(0, 200)); const ss = []; for (const x of ci.stays) ss.push((await call('deskStay', { token: ow, id: x })).stay);
      ok(ss[0].discount + ss[1].discount === 1001 && ss[0].roomTotal + ss[1].roomTotal === cf2.booking.total, 'discount shared over the rooms ' + JSON.stringify(ss.map(x => [x.roomTotal, x.discount])));
      const s2 = (await call('deskDiscount', { token: ow, stay: ss[0].id, discKind: 'pct', discVal: 25 })).stay; ok(s2.discount === Math.round((s2.roomTotal + s2.discount) * .25), 'room discount');
      const o = await call('deskCheckOut', { token: ow, id: ss[0].id, nights: 1 }); ok(o.bill && o.bill.data.discounts.some(x => /25%/.test(x.label) && x.amount === s2.discount) && o.stay.discount === s2.discount, 'on the bill ' + JSON.stringify(o.bill && o.bill.data.discounts)); }
    else ok(false, 'rooms', JSON.stringify(cf2).slice(0, 200));
  } else ok(false, 'no free rooms');
  console.log('discounts, same booking, joining: true');

  {
  /* rooms on hold (rough name), and "only 2 rooms left" on the website */
  const av0 = (await call('deskSiteAvailability', { days: 180 })).days, hd = av0[150].d, hd1 = av0[151].d, dbl = (await call('deskState', { token: ow })).rooms.filter(x => x.type === 'Deluxe Double').map(x => x.room);
  const calD = await call('deskCalendar', { token: ow, from: hd, days: 1 }), freeD = dbl.filter(n => !calD.bars.some(x => x.room === n));
  ok(freeD.length > 3 && av0[150].n['Deluxe Double'] === undefined, 'many free: no number shown ' + freeD.length);
  const H = { token: ow, guest: "Vapi's guest", checkin: hd, checkout: hd1, rooms: freeD.slice(0, freeD.length - 2) };
  ok((await call('deskHold', { ...H, guest: '' })).error === 'hold_name' && (await call('deskHold', { ...H, rooms: [] })).error === 'pick_rooms', 'name and rooms needed');
  const h1 = (await call('deskHold', H)).booking; ok(h1 && h1.status === 'Confirmed' && h1.comp === 'Held' && h1.guest === "VAPI'S GUEST", 'held ' + JSON.stringify(h1).slice(0, 200));
  ok((await call('deskSiteAvailability', { days: 180 })).days[150].n['Deluxe Double'] === 2, 'website: only 2 left');
  ok((await call('deskHold', { ...H, guest: 'Other', rooms: [freeD[0]] })).error === 'room_booked', 'cannot be held twice');
  ok((await call('deskBookingCheckIn', { token: ow, id: h1.id })).error === 'hold_details' && (await call('deskBookingUpdate', { token: ow, id: h1.id, notes: 'x' })).error === 'hold_details' && (await call('deskBookingCancel', { token: ow, id: h1.id })).error === 'hold_details', 'details first');
  const h2 = (await call('deskHold', { ...H, id: h1.id, rooms: freeD.slice(0, freeD.length - 1) })).booking; ok(h2.rooms.length === freeD.length - 1, 'changed');
  const wsold = await call('deskBookingRequest', { guest: 'Web Two', phone: '9800077081', guests: 4, roomsNeeded: 2, roomType: 'Deluxe Double', checkin: hd, checkout: hd1, waOk: true, email: 'w@example.com' }); ok(wsold.error === 'sold_out', 'website cannot book held rooms ' + JSON.stringify(wsold).slice(0, 120));
  ok((await call('deskHoldRelease', { token: ow, id: h1.id })).ok && (await call('deskSiteAvailability', { days: 180 })).days[150].n['Deluxe Double'] === undefined, 'released');
  const hr = (await call('deskState', { token: ow })).rooms.filter(x => x.status === 'Ready' && !x.arriving)[0];
  if (hr) { const h3 = (await call('deskHold', { token: ow, guest: 'Gopi guest', checkin: td, checkout: D(1), rooms: [hr.room] })).booking; ok(h3, 'held today');
    ok((await call('deskBookingUpdate', { token: ow, id: h3.id, guest: 'Real Name', phone: '9800077090', guests: 2, comp: '', rate: 3900, rooms: [hr.room], waOk: false })).error === 'wa_consent_needed', 'consent');
    const h4 = await call('deskBookingUpdate', { token: ow, id: h3.id, guest: 'Real Name', phone: '9800077090', guests: 2, comp: '', rate: 3900, rooms: [hr.room], waOk: true }); ok(h4.booking && !h4.booking.comp && h4.booking.total === 3900 && h4.booking.guest === 'REAL NAME', 'real guest ' + JSON.stringify(h4).slice(0, 200));
    const h5 = await call('deskBookingCheckIn', { token: ow, id: h3.id }); ok(h5.ok && (await call('deskStay', { token: ow, id: h5.stays[0] })).stay.rate === 3900, 'checked in'); } else ok(false, 'no ready room');
  /* one payment for several rooms: every room gets its own price, never half and half */
  { const rr = (await call('deskState', { token: ow })).rooms.filter(x => x.status === 'Ready' && !x.arriving), ra = rr[0], rb = rr.find(x => x.type !== rr[0].type);
    if (ra && rb) { const go = async (paid, ph) => { const bk = await call('deskBookingCreate', { token: ow, waOk: true, guest: 'Split ' + 'ABC'[ph % 3], phone: '98000771' + ph, guests: 4, roomsNeeded: 2, rates: { [ra.type]: 3500, [rb.type]: 3000 }, roomTypes: { [ra.type]: 1, [rb.type]: 1 }, roomType: '1 ' + ra.type + ' + 1 ' + rb.type, checkin: td, checkout: D(1), rooms: [ra.room, rb.room] }); ok(bk.ok, 'made ' + JSON.stringify(bk).slice(0, 200));
        ok((await call('deskBookingConfirm', { token: ow, id: bk.booking.id, amount: paid, method: 'UPI', ref: '77' + paid + ph, rooms: [ra.room, rb.room] })).ok, 'confirmed');
        const c = await call('deskBookingCheckIn', { token: ow, id: bk.booking.id }); ok(c.ok, 'in ' + JSON.stringify(c)); return [bk.booking.id, ...(await Promise.all([0, 1].map(async k => (await call('deskStay', { token: ow, id: c.stays[k] })).stay)))]; };
      const [b1, x, y] = await go(6500, 31); console.log('split', x.roomTotal, x.paid, y.roomTotal, y.paid); ok(x.roomTotal === 3500 && x.paid === 3500 && y.paid === 3000 && !x.balance && !y.balance, 'full payment fits each room');
      ok((await call('deskUndoCheckin', { token: ow, booking: b1, reason: 'test' })).ok && (await call('deskBookingCancel', { token: ow, id: b1, reason: 'test', refund: 0 })).ok, 'undone');
      const [, x2, y2] = await go(1300, 32); ok(x2.paid === 700 && y2.paid === 600, 'part payment by price ' + x2.paid + ' ' + y2.paid);
      await call('deskBillSolo', { token: ow, id: y2.id, solo: true }); const solo = (await call('deskStay', { token: ow, id: y2.id })).stay; if (solo.billSolo) { const z = await call('deskPay', { token: ow, id: x2.id, amount: 2900, method: 'Cash' }); ok(!z.shared, 'separate bill left alone'); console.log('solo respected'); await call('deskRefund', { token: ow, id: x2.id, amount: 2900, method: 'Cash', reason: 'test' }); await call('deskBillSolo', { token: ow, id: y2.id, solo: false }); }
      const p = await call('deskPay', { token: ow, id: x2.id, amount: 5200, method: 'UPI', ref: '778899' }), y3 = (await call('deskStay', { token: ow, id: y2.id })).stay;
      ok(p.stay.balance === 0 && y3.balance === 0 && y3.paid === 3000 && p.shared.length === 2, 'one payment settles both rooms ' + JSON.stringify(p.shared));
      const q = await call('deskPay', { token: ow, id: x2.id, amount: 100, method: 'Cash' }); ok(q.stay.balance === -100 && !q.shared, 'nothing owed elsewhere: stays on this room');
      console.log('payment shared by room price: true'); } else console.log('payment shared: no rooms'); }
  { // extra mattress per night: chosen nights, or till check-out and following the stay
    const rm = (await call('deskState', { token: ow })).rooms.find(x => x.status === 'Ready' && !x.arriving);
    if (!rm) console.log('mattress: no room'); else { const c = await call('deskCheckIn', { token: ow, room: rm.room, guest: 'Mat Guest', guests: 2, phone: '9800077555', waOk: true, checkin: td, checkout: D(3), rate: 1000 }); ok(c.ok, 'mat in ' + c.error); const id = c.stay.id, get = async () => (await call('deskStay', { token: ow, id })).stay;
      const e0 = (await get()).extras, a = await call('deskCharge', { token: ow, room: rm.room, item: 'Extra mattress', price: 300, qty: 1, nights: 2 }); let s = await get(); ok(a.ok && s.extras - e0 === 600 && s.charges[0].mats === 1 && s.charges[0].nights === 2, 'mat 2 nights ' + a.error);
      ok((await call('deskCharge', { token: ow, room: rm.room, item: 'Extra mattress', price: 300, qty: 1, nights: 9 })).error === 'mat_nights', 'too many nights');
      await call('deskCharge', { token: ow, room: rm.room, item: 'Extra mattress', price: 500, qty: 2, nights: 3, till: true }); s = await get(); ok(s.extras - e0 === 600 + 3000, 'till ' + s.extras);
      await call('deskUpdateStay', { token: ow, id, checkout: D(4) }); s = await get(); ok(s.extras - e0 === 600 + 4000 && s.balance === 4000 + 4600 + e0, 'follows extend ' + s.extras + ' ' + s.balance);
      const ch = s.charges.find(x => x.price === 300), ed = await call('deskEditCharge', { token: ow, id: ch.id, qty: 1, nights: 1, price: 300 }); ok(ed.stay.extras - e0 === 300 + 4000, 'edit ' + ed.error);
      const o = await call('deskCheckOut', { token: ow, id, nights: 2 }); ok(o.ok && o.stay.extras - e0 === 300 + 2000, 'follows check-out ' + (o.stay && o.stay.extras)); const its = (await call('deskBill', { token: ow, id })); const L = (its.bill || its).data.items.filter(x => /mattress/i.test(x.label)); console.log('mattress per night', JSON.stringify(L)); ok(L.length === 2 && L.some(x => x.qty === 4 && x.rate === 500 && /2 mattresses × 2 nights/.test(x.note)), 'bill lines'); }
  }
  { // extend in the same / another room, shift rooms, one bill with each room's nights
    const free = async () => (await call('deskState', { token: ow })).rooms.filter(x => x.status === 'Ready' && !x.arriving && !x.shiftIn).map(x => x.room), get = async id => (await call('deskStay', { token: ow, id })).stay;
    const setDay = (id, o) => { const r = DB.records.find(x => x.tbl === 'stays' && x.data.id === id); Object.assign(r.data, o); DB.versions.stays++; };
    const cin = async (room, nm, from, to, rate, ph) => { const c = await call('deskCheckIn', { token: ow, newOk: true, room, guest: nm, guests: 2, phone: ph, checkin: from, checkout: to, rate }); ok(c.ok && c.stay, 'in ' + JSON.stringify(c).slice(0, 200)); return c.stay.id; };
    let ids = [], f = await free(), cand = []; for (const r of f) { const w = await call('deskCalendar', { token: ow, from: D(-2), days: 14 }); if (!w.bars.some(b => b.room === r && b.kind !== 'past' && b.to > td)) cand.push(r); }
    console.log('shift: free rooms', cand); ok(cand.length >= 3, 'three rooms to test the shift');
    const [A, B, C] = cand;
    // stayed 2 nights in A, tonight (the last night) in B at another price
    const id = await cin(A, 'Shift Guest', D(-2), D(1), 3000, '9811100011'); ok((await get(id)).roomTotal === 9000 && !(await get(id)).legs, 'normal stay as before');
    const rm = await call('deskShiftRooms', { token: ow, id, mode: 'shift', from: td }); ok(rm.room === A && rm.rate === 3000 && rm.rooms.find(x => x.room === B).free && rm.rooms.find(x => x.room === B).usual > 0, 'room list');
    let r = await call('deskShift', { token: ow, id, mode: 'shift', from: td, room: B, rate: 4000 }); ok(r.ok && !r.moved && r.stay.roomTotal === 10000 && r.stay.room === A && r.stay.shift.room === B && r.stay.shift.due, 'planned ' + JSON.stringify(r).slice(0, 300));
    ok((await call('deskShift', { token: ow, id, mode: 'shift', from: td, room: A, same: true })).error === 'same_room', 'same room');
    let stt = await call('deskState', { token: ow }); ok(stt.rooms.find(x => x.room === B).shiftIn.from === A && stt.rooms.find(x => x.room === A).stay.shift.room === B, 'home screen');
    ok((await call('deskCheckIn', { token: ow, newOk: true, room: B, guest: 'Other', guests: 1, phone: '9811100012', checkin: td, checkout: D(1), rate: 3000 })).error === 'room_booked', 'B is kept');
    let cal = (await call('deskCalendar', { token: ow, from: D(-3), days: 10 })).bars.filter(b => b.id === id); ok(cal.length === 2 && cal[0].room === A && cal[0].to === td && cal[1].room === B && cal[1].from === td && cal[1].planned, 'calendar ' + JSON.stringify(cal));
    ok(!(await get(id)).service, 'no daily housekeeping on the shift day');
    ok((await call('deskShiftCancel', { token: ow, id })).stay.roomTotal === 9000 && !(await get(id)).legs, 'cancelled');
    await call('deskShift', { token: ow, id, mode: 'shift', from: td, room: B, rate: 4000 }); r = await call('deskShiftNow', { token: ow, id }); ok(r.ok && r.stay.room === B && r.stay.rate === 4000 && !r.stay.shift && r.stay.roomTotal === 10000, 'moved ' + r.error);
    stt = await call('deskState', { token: ow }); ok(stt.rooms.find(x => x.room === A).status === 'Needs cleaning' && stt.rooms.find(x => x.room === B).status === 'Occupied', 'rooms swapped');
    // extend: same room, then another room at the same price, then cancel
    r = await call('deskShift', { token: ow, id, mode: 'extend', nights: 1 }); ok(r.stay.checkout === D(2) && r.stay.roomTotal === 14000 && r.stay.room === B, 'extend ' + r.error);
    r = await call('deskShift', { token: ow, id, mode: 'extend', nights: 2, room: C, same: true }); ok(r.stay.checkout === D(4) && r.stay.roomTotal === 22000 && r.stay.shift.room === C && r.stay.shift.on === D(2) && !r.stay.shift.due, 'extend other room ' + r.error);
    ok((await call('deskShiftNow', { token: ow, id })).error === 'shift_early', 'not before the day');
    ok((await call('deskUpdateStay', { token: ow, id, legRates: [3000, 4500, 3800] })).stay.roomTotal === 6000 + 9000 + 7600, 'rate for each room');
    ok((await call('deskUpdateStay', { token: ow, id, rate: 4000, legRates: undefined })).stay.roomTotal === 6000 + 8000 + 7600, 'plain rate = the room now');
    r = await call('deskShiftCancel', { token: ow, id }); ok(r.stay.checkout === D(2) && r.stay.roomTotal === 14000, 'extra nights taken off');
    // discount and bill
    await call('deskDiscount', { token: ow, stay: id, discKind: 'pct', discVal: 10 });
    ok((await get(id)).roomTotal === 12600, 'discount on all rooms ' + (await get(id)).roomTotal);
    const o = await call('deskCheckOut', { token: ow, id, nights: 3 }); ok(o.ok && o.stay.roomTotal === 9000, 'out ' + o.error); const bd = o.bill.data, NB0 = (await import('module')).createRequire(import.meta.url)('../../staff/bill.js'), cm0 = NB0.compute(bd);
    ok(bd.shift && bd.rooms.length === 2 && bd.rooms[0].no === A && bd.rooms[0].nights === 2 && bd.rooms[1].no === B && bd.rooms[1].nights === 1 && bd.guests === 2 && bd.nights === 3 && bd.room.no === A + ', ' + B, 'bill rooms ' + JSON.stringify(bd.rooms));
    ok(Math.abs(cm0.total - o.stay.roomTotal - o.stay.extras) < 0.01, 'bill total ' + cm0.total + ' ' + o.stay.roomTotal + ' ' + o.stay.extras); const bh = NB0.billHTML(bd, {}); ok(bh.includes('Shifted from Room ' + A), 'bill says shifted'); if (process.env.SHOT) (await import('fs')).writeFileSync(process.env.SHOT, bh);
    r = await call('deskUndoCheckout', { token: ow, id, reason: 'test' }); ok(r.ok && r.stay.room === B && r.stay.roomTotal === Math.round((6000 + 4000 * (r.stay.nights - 2)) * 0.9), 'reversed ' + r.error);
    await call('deskCheckOut', { token: ow, id, nights: 3 });
    // overdue plan blocks the check-out until the desk says what happened; leaving before a planned shift drops it
    const id2 = await cin(C, 'Late Shift', D(-2), D(1), 3000, '9811100013'); setDay(id2, { legs: JSON.stringify([{ r: C, f: D(-2), p: 3000, d: 1 }, { r: B, f: D(-1), p: 5000 }]) });
    ok((await call('deskCheckOut', { token: ow, id: id2, nights: 2 })).error === 'shift_pending', 'overdue shift'); await call('deskShiftCancel', { token: ow, id: id2 });
    // reception: usual or same price needs no approval, another price does
    await call('deskTeamSave', { token: ow, name: 'Shift Recep', role: 'Receptionist', pin: '836214', active: true, phone: '98001 23499' }); const rcT = (await call('deskLogin', { pin: '836214' })).token; ok(rcT, 'recep in');
    const D0 = cand[3]; if (D0) { const q = await call('deskShift', { token: rcT, id: id2, mode: 'extend', nights: 1, room: D0, rate: 1234 }); ok(q.error === 'reason_required', 'reason ' + JSON.stringify(q).slice(0, 100)); const q2 = await call('deskShift', { token: rcT, id: id2, mode: 'extend', nights: 1, room: D0, rate: 1234, reason: 'old guest' }); console.log('reception role asks:', !!q2.requested);
      if (q2.requested) { ok((await call('deskRequestDecide', { token: ow, id: q2.request.id, approve: true })).ok && (await get(id2)).shift.room === D0 && (await get(id2)).roomTotal === 9000 + 1234, 'approved'); await call('deskShiftCancel', { token: ow, id: id2 }); }
      ok((await call('deskShift', { token: rcT, id: id2, mode: 'extend', nights: 1, room: D0, same: true })).ok, 'same price, no approval'); }
    const z = await call('deskCheckOut', { token: ow, id: id2, nights: 2 }); ok(z.ok && z.stay.roomTotal === 6000 && !z.bill.data.shift, 'left before the shift ' + z.error);
    for (const n of [A, B, C]) { const x = DB.records.find(y => y.tbl === 'rooms' && y.data.room === n); x.data.status = 'Ready'; } DB.versions.rooms++;
    console.log('extend and shift rooms: true');
  }
  console.log('hold rooms, rooms left: true');
  }
  {
  /* laundry counts that do not match, and bills found by any guest's name */
  const its = (await call('deskLaundry', { token: ow })).linen.map(i => i.item), A = its[0], B = its[1];
  const l1 = (await call('deskLaundryList', { token: ow, items: { [A]: 10, [B]: 4 } })).item;
  const l2 = (await call('deskLaundryGive', { token: ow, id: l1.id, items: { [A]: 9, [B]: 5 } })).item;
  ok(l2.asked[A] === 10 && l2.asked[B] === 4 && l2.items[A] === 9, 'the first list is kept ' + JSON.stringify(l2.asked));
  const l3 = (await call('deskLaundryReturn', { token: ow, id: l1.id, items: { [A]: 7, [B]: 6 }, receive: true })).item;
  ok(l3.status === 'Part returned' && l3.short[A] === 2 && l3.extra[B] === 1 && !l3.extra[A], 'short and extra ' + JSON.stringify([l3.short, l3.extra]));
  const l4 = (await call('deskLaundryReturn', { token: ow, id: l1.id, items: { [A]: 2 }, receive: true })).item;
  ok(l4.status === 'Returned' && l4.extra[B] === 1, 'all back, one extra');
  const l5 = (await call('deskLaundryEdit', { token: ow, id: l1.id, part: 0, items: { [A]: 7, [B]: 5 } })).item; ok(l5.status === 'Returned' && !Object.keys(l5.extra).length, 'corrected: clear');
  await call('deskTeamSave', { token: ow, name: 'Lau Recep', role: 'Receptionist', pin: '4478', active: true, phone: '98001 23457' }); const rcT = (await call('deskLogin', { pin: '4478' })).token;
  ok(rcT && (await call('deskLaundryExplain', { token: rcT, id: l1.id, kind: 'more', note: 'x' })).error === 'not_allowed', 'only a manager explains');
  ok(l5.clear === false && l5.diff.gless[A] === 1 && l5.diff.gmore[B] === 1, 'hand-over difference still open');
  ok((await call('deskLaundryExplain', { token: ow, id: l1.id, kind: 'more', note: '' })).error === 'reason_required', 'needs a reason');
  await call('deskLaundryExplain', { token: ow, id: l1.id, kind: 'more', note: 'one more in the pile' }); const l6 = (await call('deskLaundryExplain', { token: ow, id: l1.id, kind: 'less', note: 'miscount' })).item;
  ok(l6.clear === true && l6.cleared.log.length === 2, 'green');
  const cnt = async () => (await call('deskLaundry', { token: ow })).linen.find(i => i.item === A);
  const g1 = (await call('deskLaundryList', { token: ow, items: { [A]: 5 }, give: true })).item, n0 = await cnt();
  const g2 = (await call('deskLaundryReturn', { token: ow, id: g1.id, items: { [A]: 3 }, receive: true })).item; ok(g2.diff.less[A] === 2 && !g2.clear, 'two missing');
  ok((await call('deskLaundryExplain', { token: ow, id: g1.id, kind: 'less', note: 'x' })).error === 'laundry_where', 'where');
  const g3 = (await call('deskLaundryExplain', { token: ow, id: g1.id, kind: 'less', where: 'gone', note: 'lost by the laundry' })).item, n1 = await cnt();
  ok(g3.clear && g3.status === 'Returned' && n1.laundry === n0.laundry - 5 && n1.total === n0.total - 2, 'lost pieces leave the count');
  const g4 = (await call('deskLaundryUnexplain', { token: ow, id: g1.id })).item, n2 = await cnt(); ok(!g4.clear && g4.short[A] === 2 && n2.total === n0.total, 'taken back');
  const rm = (await call('deskState', { token: ow })).rooms.filter(x => x.status === 'Ready' && !x.arriving)[0];
  const c1 = await call('deskCheckIn', { token: ow, room: rm.room, guest: 'Bimal Searchman', phone: '9800077099', guests: 3, companions: ['Tulsi Findme', 'Gita Findme'], checkin: td, checkout: D(1), rate: 3000, waOk: true });
  ok(c1.ok, 'in ' + JSON.stringify(c1).slice(0, 100));
  await call('deskPay', { token: ow, id: c1.stay.id, amount: 3000, method: 'Cash' }); const o1 = await call('deskCheckOut', { token: ow, id: c1.stay.id, nights: 1 }); ok(o1.ok, 'out ' + JSON.stringify(o1).slice(0, 160));
  for (const q of ['tulsi', 'findme gita', 'searchman', '9800077099', '98000 77099']) { const r = await call('deskBills', { token: ow, q }); ok(r.bills.length === 1 && /SEARCHMAN/i.test(r.bills[0].guest), 'found by ' + q + ' ' + r.bills.length); }
  ok((await call('deskBills', { token: ow, q: 'nobodyhere' })).bills.length === 0, 'nothing');
  console.log('laundry differences, bill search: true');
  /* guest and personal laundry */
  await call('deskTeamSave', { token: ow, name: 'Lau Man', role: 'Laundry', pin: '4479', active: true, phone: '98001 23458' }); await call('deskTeamSave', { token: ow, name: 'Hk Boy', role: 'Staff', pin: '4480', active: true, phone: '98001 23459' });
  const lt = (await call('deskLogin', { pin: '4479' })).token, st = (await call('deskLogin', { pin: '4480' })).token; ok(lt && st, 'logins');
  const DR = ' (dry wash)', c0 = await call('deskClothes', { token: ow }); ok(c0.rates.length === 14 && c0.folders.guest && c0.folders.personal, 'lists ' + JSON.stringify(c0).slice(0, 200));
  await call('deskClothRates', { token: ow, list: c0.rates.map(r => ({ item: r.item, wash: 20, dry: 100, gwash: 40, gdry: 210 })), gst: 5 }); ok((await call('deskClothRates', { token: rcT, list: [] })).error === 'not_allowed', 'prices: managers');
  const gr = (await call('deskState', { token: ow })).rooms.filter(x => x.status === 'Ready' && !x.arriving)[0], gs = await call('deskCheckIn', { token: ow, room: gr.room, guest: 'Cloth Guest', phone: '9800077111', guests: 1, checkin: td, checkout: D(1), rate: 3000, waOk: true });
  const w1 = (await call('deskClothSave', { token: st, kind: 'guest', room: gr.room, items: { Shirt: 3, ['Suit' + DR]: 1, Nonsense: 4 } })).item; ok(w1.tag === 'GUEST' + ('0' + Number(gr.room)).slice(-2) && w1.status === 'Waiting for approval' && !w1.items.Nonsense && w1.total === undefined, 'staff lists guest laundry ' + JSON.stringify(w1).slice(0, 200));
  ok((await call('deskClothSave', { token: st, kind: 'personal', whose: 'X', items: { Shirt: 1 } })).error === 'not_allowed' && (await call('deskClothSave', { token: rcT, kind: 'personal', whose: 'X', items: { Shirt: 1 } })).error === 'not_allowed' && (await call('deskClothSave', { token: lt, kind: 'personal', whose: 'X', items: { Shirt: 1 } })).error === 'not_allowed', 'personal: managers only');
  const p1 = (await call('deskClothSave', { token: ow, kind: 'personal', whose: 'Owner Ji', items: { Kurta: 2 } })).item; ok(p1.tag === 'P1', 'personal');
  const lv = await call('deskClothes', { token: lt }), rv = await call('deskClothes', { token: rcT }), sv = await call('deskClothes', { token: st });
  ok(lv.folders.personal.list.length === 1 && !rv.folders.personal && !sv.folders.personal && !lv.folders.guest.list[0].whose && lv.folders.guest.list[0].room === gr.room && sv.rates[0].wash === undefined, 'who sees what');
  ok((await call('deskState', { token: lt })).laundryNew >= 2, 'laundry badge');
  await call('deskClothTake', { token: lt, id: w1.id, items: w1.items }); const b1 = (await call('deskClothBack', { token: lt, id: w1.id, items: { Shirt: 2, ['Suit' + DR]: 1 } })).item; ok(b1.status === 'Return to check', 'to count');
  ok((await call('deskClothCheck', { token: lt, id: w1.id })).error === 'not_allowed', 'the laundry cannot count for us');
  const k1 = (await call('deskClothCheck', { token: st, id: w1.id, items: { Shirt: 2, ['Suit' + DR]: 1 } })).item; ok(k1.status === 'Part returned' && k1.short.Shirt === 1, 'one shirt missing');
  const op = (await call('deskState', { token: ow })).laundryOpen; ok(op.some(x => x.tag === w1.tag && x.less.Shirt === 1) && op.some(x => x.tag === 'P1') && !(await call('deskState', { token: rcT })).laundryOpen.length, 'today list for managers');
  ok((await call('deskClothExplain', { token: rcT, id: w1.id, kind: 'less', note: 'x' })).error === 'not_allowed', 'manager explains');
  const k2 = (await call('deskClothExplain', { token: ow, id: w1.id, kind: 'less', note: 'guest took it' })).item; ok(k2.clear && k2.total === 140, 'green, 2 x 20 + 100 = ' + k2.total);
  const lv2 = JSON.stringify(await call('deskClothes', { token: lt })); ok(!/gwash|gprices|guest":\{"net|billed":\{/.test(lv2) && !JSON.parse(lv2).gst && !/290|305/.test(JSON.stringify(b1)), 'the laundry never sees guest prices');
  /* 2 shirts back + 1 suit dry: 80 + 210 = 290, + 5% = 304.50, rounded 305 */
  const sy = (await call('deskStay', { token: ow, id: gs.stay.id })).stay, lc = sy.charges.find(c => c.item === 'Laundry'); ok(lc && lc.total === 305 && sy.extras === 305 && sy.clothes[0].billed, 'on the room bill by itself ' + JSON.stringify(lc));
  const sl = await call('deskClothSend', { token: rcT, id: w1.id, what: 'slip', mark: true }), key = sl.url.split('s=')[1]; ok(/laundry\/\?s=[A-Z0-9]{24}$/.test(sl.url) && sl.phone === '9800077111', 'slip link');
  const ps = await call('deskLaundrySlip', { id: key }), pb = await call('deskLaundrySlip', { id: key, bill: true }); ok(ps.slip.tag === w1.tag && !ps.slip.bill && !/price|rate|total/.test(JSON.stringify(ps)), 'slip has no prices'); ok(pb.slip.bill.net === 290 && pb.slip.bill.tax === 14.5 && pb.slip.bill.round === 0.5 && pb.slip.bill.total === 305 && pb.slip.lines[0].rate === 40, 'laundry bill ' + JSON.stringify(pb.slip.bill));
  ok((await call('deskLaundrySlip', { id: 'A'.repeat(24) })).error === 'no_bill' && (await call('deskClothSend', { token: lt, id: w1.id, what: 'bill' })).error === 'not_allowed', 'closed to others');
  ok((await call('deskClothBill', { token: ow, id: w1.id, amount: 200 })).error === 'cloth_billed', 'once');
  /* tracking on the website: GUPTA06 + last 4 digits of the phone, or the secret link */
  const tk = await call('deskLaundryTrack', { key }), tc = await call('deskLaundryTrack', { code: 'guest' + Number(gr.room), pin: '7111' });
  ok(tk.list[0].step === 3 && tk.list[0].pieces === 4 && tk.list[0].tag === w1.tag && tc.list.length === 1 && tc.list[0].key === key && !/98000|7111|net|total|prices/.test(JSON.stringify(tc)), 'track ' + JSON.stringify(tc));
  ok(sl.track.endsWith('/services.html?l=' + key) && sl.pass, 'track link');
  ok((await call('deskClothGiven', { token: lt, id: w1.id })).error === 'not_allowed' && (await call('deskClothGiven', { token: st, id: w1.id })).item.gotBy === 'Hk Boy' && (await call('deskLaundryTrack', { key })).list[0].step === 4, 'given to the guest');
  const w2 = (await call('deskClothSave', { token: st, kind: 'guest', room: gr.room, items: { Pant: 1 } })).item; ok(w2.tag === w1.tag + '-2' && (await call('deskLaundryTrack', { code: w1.tag, pin: '7111' })).list.map(x => x.step).join() === '1,4', 'second list ' + w2.tag);
  ok((await call('deskClothGiven', { token: st, id: w2.id })).error === 'laundry_no_return', 'not before it is back'); await call('deskClothCancel', { token: ow, id: w2.id });
  for (let i = 0; i < 6; i++) ok((await call('deskLaundryTrack', { code: w1.tag, pin: '000' + i })).error === 'not_found', 'wrong passcode'); ok((await call('deskLaundryTrack', { code: w1.tag, pin: '7111' })).error === 'too_many_attempts', 'no guessing'); ok((await call('deskLaundryTrack', { key: 'A'.repeat(24) })).error === 'not_found', 'no such link');
  /* bought for the guest */
  ok((await call('deskBoughtSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, what: 'Medicine', amount: 185, pay: 'now', method: 'UPI' })).error === 'ref_required' && (await call('deskBoughtSave', { token: st, shopPot: 'Reception cash', stay: gs.stay.id, what: 'Medicine', amount: 185, pay: 'later' })).error === 'not_allowed', 'rules');
  const u1 = await call('deskBoughtSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, what: 'Medicine', amount: 185, pay: 'now', method: 'Cash' }), u2 = await call('deskBoughtSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, what: 'Garland', amount: 430, pay: 'later' });
  ok(u2.stay.bought.length === 2 && u2.stay.balance === sy.balance && u2.stay.extras === 305, 'not in the bill total'); ok((await call('deskState', { token: ow })).summary.bought === 185, 'today');
  ok((await call('deskBoughtRemove', { token: rcT, id: u2.stay.bought.find(p => p.paidAt).id })).error === 'not_allowed', 'paid: manager removes');
  /* prasadam coupons: paid in full, unknown price must be written, managers change the list */
  const cq = await call('deskCoupons'); ok(cq.list.length === 6 && cq.list[5].rows[0].price === 250 && cq.list[0].rows[0].price === 80 && !/rasamrita|madhava/i.test(JSON.stringify(cq)), 'coupon list');
  ok(cq.list[4].rows.map(r => r.price).join() === '150,300,80', 'prabhupada kitchen'); ok(cq.off.length > 0 && cq.off.every(d => d >= td), 'ekadashi days'); if (cq.off[0] <= D(60)) ok((await call('deskCouponSave', { token: ow, shopPot: 'Reception cash', stay: gs.stay.id, day: cq.off[0], items: { 'gada.lunch': 1 }, method: 'Cash' })).error === 'coupon_ekadashi', 'off on ekadashi'); await call('deskCouponPrices', { token: ow, rows: { 'prabhupada.special': { price: 0 } } });
  const ekOff = (await call('deskCoupons')).off, DK = [1, 2, 3].map(D).find(x => ekOff.indexOf(x) < 0); // the next day that is not Ekadashi
  ok((await call('deskCouponSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, day: td, items: { 'gada.lunch': 2 } })).error === 'method_required' && (await call('deskCouponSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, day: DK, items: { 'prabhupada.special': 1 }, method: 'Cash' })).error === 'coupon_price' && (await call('deskCouponSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, day: D(-90), items: { 'gada.lunch': 1 }, method: 'Cash' })).error === 'coupon_before' && (await call('deskCouponSave', { token: st, shopPot: 'Reception cash', stay: gs.stay.id, day: td, items: { 'gada.lunch': 2 }, method: 'Cash' })).error === 'not_allowed', 'coupon rules');
  const cz = await call('deskCouponSave', { token: rcT, shopPot: 'Reception cash', stay: gs.stay.id, day: DK, items: { 'gada.lunch': 2, 'prabhupada.special': 1 }, prices: { 'prabhupada.special': 300 }, method: 'Cash' }), cb = cz.stay.bought.find(p => p.day); ok(cb.amount === 460 && cb.paidAt && /2 × Gada Prasadam Hall, Prasadam Lunch; 1 × Vamsi Prasadam Hall, Prabhupada Thali/.test(cb.what) && cz.stay.balance === sy.balance, 'coupons ' + JSON.stringify(cz).slice(0, 200));
  ok((await call('deskState', { token: rcT })).couponsOpen.length === 1 && (await call('deskCouponGiven', { token: rcT, id: cb.id })).ok && !(await call('deskState', { token: ow })).couponsOpen.length && !(await call('deskState', { token: st })).couponsOpen.length, 'coupons to give');
  ok((await call('deskCouponPrices', { token: rcT, rows: {} })).error && (await call('deskCouponPrices', { token: ow, rows: { 'prabhupada.lunch': { price: 120, time: '12:30 to 2 PM' } } })).list[4].rows[0].price === 120 && (await call('deskCoupons')).list[0].rows[0].price === 80, 'coupon prices');
  await call('deskPay', { token: ow, id: gs.stay.id, amount: 3305, method: 'Cash' }); const cx = await call('deskCheckOut', { token: ow, id: gs.stay.id, nights: 1 }), bd = cx.bill.data; ok(cx.ok && bd.items[0].label === 'Laundry · code ' + w1.tag && bd.items[0].rate === 304.5 && bd.roundOff === 0.5 && bd.bought.length === 3 && bd.laundry[0].url.endsWith('&b=1'), 'main bill ' + JSON.stringify(bd.items));
  const NB = (await import('module')).createRequire(import.meta.url)('../../staff/bill.js'), cm = NB.compute(bd); ok(cm.total === 3305 && Math.abs(cm.due - 430) < 0.01 && cm.tax.find(t => t.hsn === '999712').taxable === 290 && Number((await call('deskBills', { token: ow, q: 'Cloth Guest' })).bills[0].total) === 3305, 'adds up ' + JSON.stringify(cm) + (await call('deskBills', { token: ow, q: 'Cloth Guest' })).bills[0].total); ok(!/Purchased on your behalf/.test(NB.billHTML(Object.assign({}, bd, { bought: [] }))), 'no box without purchases'); ok(/Garland/.test(NB.billHTML(bd)) && /Round off/.test(NB.billHTML(bd)) && /LAUNDRY BILL/.test(NB.laundryHTML(pb.slip)) && /Laundry bill GUEST\d\d/.test(NB.billWhatsApp(bd, { link: true })), 'papers');
  const u3 = await call('deskBoughtPay', { token: ow, stay: gs.stay.id, method: 'Cash' }); ok(u3.stay.bought.every(p => p.paidAt), 'paid later');
  await call('deskClothTake', { token: lt, id: p1.id }); ok((await call('deskClothBack', { token: rcT, id: p1.id, items: { Kurta: 2 } })).error === 'not_found', 'reception does not touch personal');
  const p2 = (await call('deskClothBack', { token: ow, id: p1.id, items: { Kurta: 2 } })).item; ok(p2.clear && p2.total === 40, 'personal done');
  const e0 = (await call('deskExpenses', { token: ow })), pd = await call('deskClothPaid', { token: ow, pot: 'Reception cash', kind: 'personal', method: 'Cash' }); ok(pd.paid === 40 && JSON.stringify(await call('deskExpenses', { token: ow })) === JSON.stringify(e0), 'personal is not a guest house expense');
  ok((await call('deskClothPaid', { token: ow, pot: 'Reception cash', kind: 'guest', method: 'Cash' })).paid === 140, 'guest laundry paid');
  console.log('guest and personal laundry: true');
  /* ID copies: page 2 saves, and an ID in the wrong room moves without being deleted */
  { const hs = (await call('deskIdStays', { token: ow })).list, [A, B] = hs, sv = (s, kind, slot) => call('deskIdSave', { token: ow, stay: s.id, kind, slot, data: 'AAAA' }), li = async s => (await call('deskIdList', { token: ow, stay: s.id })).list.map(x => x.kind + x.slot).sort().join();
  for (const s of [A, B]) for (const x of (await call('deskIdList', { token: ow, stay: s.id })).list) await call('deskIdRemove', { token: ow, id: x.id });
  ok((await sv(A, 'id', 7)).saved.label === 'Person 4 · back' && (await sv(A, 'id', 99)).error === 'bad_slot', 'person 4 saves');
  const a0 = (await sv(A, 'id', 0)).saved, a1 = (await sv(A, 'id', 1)).saved, p0 = (await sv(A, 'pp', 0)).saved; await sv(B, 'id', 0); await sv(B, 'id', 1);
  const files = () => DB.records.filter(r => r.tbl === 'guestids' && !r.data.removed).length, n0 = files(), mv = await call('deskIdMove', { token: ow, ids: [a0.id, a1.id, p0.id], to: B.id });
  ok(mv.ok && mv.moved.join() === 'Person 2 · front,Person 2 · back,Passport · front (photo page)' && files() === n0 && await li(A) === 'id7' && await li(B) === 'id0,id1,id2,id3,pp0', 'moved, nothing replaced ' + JSON.stringify(mv));
  ok((await call('deskIdMove', { token: ow, ids: [a0.id], to: B.id })).error === 'bad_request', 'same room');
  await call('deskIdMove', { token: ow, ids: [a1.id], to: A.id }); ok(await li(A) === 'id3,id7' || await li(A) === 'id1,id7', 'back alone ' + await li(A)); await call('deskIdMove', { token: ow, ids: [a1.id], to: B.id }); ok(await li(B) === 'id0,id1,id2,id3,pp0', 'a lone back joins its front');
  console.log('move an ID to the right room: true'); }
  /* cash in reception and office */
  { const R = 'Reception cash', O = 'Office cash', cs = async k => (await call('deskCash', { token: k || ow })).sums;
  await call('deskTeamSave', { token: ow, name: 'Mgr One', pin: '730911', role: 'Manager', active: true }); await call('deskTeamSave', { token: ow, name: 'Mgr Two', pin: '730922', role: 'Manager', active: true });
  const m1 = (await call('deskLogin', { pin: '730911' })).token, m2 = (await call('deskLogin', { pin: '730922' })).token; ok(m1 && m2, 'managers');
  ok((await cs()).rec === null && (await call('deskCashMove', { token: m1, kind: 'collect', gave: 'Mgr Two', amount: 10 })).error === 'cash_start', 'count first');
  ok((await call('deskCashCount', { token: rcT, pot: R, amount: 5 })).error === 'cash_managers', 'reception cannot count');
  await call('deskCashCount', { token: m1, pot: R, amount: 5000 }); await call('deskCashCount', { token: m1, pot: O, amount: '0' }); let z = await cs(); ok(z.rec === 5000 && z.off === 0, 'start ' + JSON.stringify(z));
  ok((await call('deskCashCount', { token: m1, pot: R, amount: 1 })).error === 'not_allowed', 'only once, then the owner');
  ok((await call('deskExpenseSave', { token: ow, category: 'Phenyl', amount: 100, method: 'Cash' })).error === 'cash_pot', 'must choose');
  await call('deskExpenseSave', { token: ow, category: 'Phenyl', amount: 100, method: 'Cash', pot: R }); await call('deskExpenseSave', { token: ow, category: 'Phenyl', amount: 900, method: 'UPI', ref: 'x1' }); ok((await cs()).rec === 4900, 'expense');
  const col = (k, o) => call('deskCashMove', Object.assign({ token: k, kind: 'collect', amount: 3000 }, o)), rn = (await call('deskState', { token: rcT })).me.name;
  ok((await col(rcT, { gave: 'Mgr One' })).error === 'cash_managers' && (await col(m1, { gave: rn })).error === 'cash_managers' && (await col(m1, { gave: 'Mgr One' })).error === 'cash_two' && (await col(m1, { gave: 'Mgr Two', amount: 9999 })).error === 'cash_short', 'manager to manager only');
  await col(m1, { gave: 'Mgr Two', took: 'Someone' }); z = await cs(); ok(z.rec === 1900 && z.off === 3000, 'collected ' + JSON.stringify(z));
  await call('deskExpenseSave', { token: ow, category: 'Phenyl', amount: 500, method: 'Cash', pot: O }); await call('deskCashMove', { token: m2, kind: 'back', amount: 200 }); await call('deskCashMove', { token: m2, kind: 'out', amount: 300, note: 'Bank deposit' }); z = await cs(); ok(z.rec === 2100 && z.off === 2000, 'office ' + JSON.stringify(z));
  const v1 = await call('deskCash', { token: rcT }), v2 = await call('deskCash', { token: m1 }); ok(v1.sums.off === undefined && v1.list.every(x => x.pot === R) && !v1.can && v2.list.some(x => /Mgr Two gave, Mgr One collected/.test(x.sub)) && !/Phenyl/.test(JSON.stringify(v2)), 'who sees what');
  const mv = v2.list.find(x => x.what === 'Collected for the office'); ok((await call('deskCashRemove', { token: m2, id: mv.move })).error === 'not_allowed' && (await call('deskCashRemove', { token: m1, id: mv.move })).sums.rec === 5100, 'removed by who wrote it');
  await call('deskCashCount', { token: ow, pot: R, amount: 5000 }); z = await call('deskCash', { token: ow }); ok(z.sums.rec === 5000 && z.list.some(x => x.diff === -100), 'recount');
  console.log('cash reception and office: true'); }
  /* Vrinda's Lunch Thali: one delivery charge, yesterday, on the bill, prices also for the website */
  { const s0 = (await call('deskState', { token: ow })).rooms.find(r => r.stay).stay.id, td = (await call('deskState', { token: ow })).today, dd = n => new Date(Date.parse(td + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10), rec = DB.records.find(r => r.tbl === 'stays' && r.data.id === s0), ci0 = rec.data.checkin;
  const sv = o => call('deskCouponSave', Object.assign({ token: ow, shopPot: 'Reception cash', stay: s0, day: td, items: { 'vrinda.lunch': 5 }, pay: 'later' }, o)), last = r => r.stay.bought.slice(-1)[0];
  let r = await sv(); ok(r.ok && last(r).amount === 680 && !last(r).paidAt && /5 × Vrinda’s Pizzeria, Vrinda’s Lunch Thali; Delivery ₹30/.test(last(r).what), '5 thalis, one delivery ' + JSON.stringify(r.error || last(r)));
  ok(last(await sv({ items: { 'vrinda.lunch': 1 } })).amount === 160 && last(await sv({ items: { 'vrinda.thali': 1 } })).amount === 250 && last(await sv({ items: { 'vrinda.thali': 1, 'vrinda.lunch': 2 } })).amount === 540, 'delivery only for the lunch thali');
  ok((await sv({ pay: 'now' })).error === 'method_required' && last(await sv({ pay: 'now', method: 'Cash' })).paidAt, 'paid now');
  ok((await sv({ day: dd(-90) })).error === 'coupon_before', 'not before check-in');
  if (ci0 < td) { r = await sv({ day: dd(-1) }); ok(/^Already taken/.test(last(r).given) && last(r).day === dd(-1), 'taken yesterday'); }
  r = await call('deskCouponPrices', { token: ow, rows: { 'vrinda.lunch': { price: 140 }, 'vrinda.delivery': { price: 40 } } }); const web = (await call('deskCoupons')).list[5]; ok(web.delivery === 40 && web.rows[1].price === 140 && web.rows[1].time === '12:00 to 2:30 PM' && web.rows[0].price === 250, 'website gets the new price');
  /* money we owe the kitchens */
  { const ow1 = async () => (await call('deskOwes', { token: ow })).list, of = (L, n) => L.find(x => x.shop === n) || { owed: 0 }, V = 'Vrinda’s Pizzeria', cash = async () => (await call('deskCash', { token: ow })).sums, c0 = await cash();
  await call('deskCouponSave', { token: ow, shopPot: 'Not paid yet', stay: s0, day: td, items: { 'vrinda.lunch': 2, 'sulabh.lunch': 1 }, pay: 'now', method: 'Cash' }); await call('deskCouponSave', { token: ow, shopPot: 'Not paid yet', stay: s0, day: td, items: { 'vrinda.lunch': 1 }, pay: 'later' });
  ok((await call('deskBoughtSave', { token: ow, shopPot: 'Not paid yet', stay: s0, what: 'Medicine', amount: 75, pay: 'later' })).error === 'shop_name', 'name the shop'); await call('deskBoughtSave', { token: ow, shopPot: 'Not paid yet', shop: 'Pharmacy', stay: s0, what: 'Medicine', amount: 75, pay: 'later' });
  let L = await ow1(); ok(of(L, V).owed === 500 && of(L, V).got === 320 && of(L, 'Sulabh Prasadam Hall').owed === 50 && of(L, 'Pharmacy').owed === 75, 'owed ' + JSON.stringify(L)); let c1 = await cash(); ok(c1.rec === c0.rec + 370, 'guest money in, nothing out yet');
  ok((await call('deskOwePay', { token: ow, shop: V, amount: 900, pot: 'UPI' })).error === 'owe_over' && (await call('deskOwePay', { token: ow, shop: V, amount: 100 })).error === 'cash_shop', 'rules');
  L = (await call('deskOwePay', { token: ow, shop: V, amount: 250, pot: 'Reception cash' })).list; ok(of(L, V).owed === 250 && of(L, V).got === 70 && of(L, V).list.length === 2 && (await cash()).rec === c1.rec - 250, 'half paid, oldest first ' + JSON.stringify(of(L, V)));
  L = (await call('deskOwePay', { token: ow, shop: V, amount: 250, pot: 'UPI', ref: '123' })).list; ok(of(L, V).owed === 0 && !(await call('deskState', { token: ow })).owes.some(x => x.shop === V) && (await cash()).rec === c1.rec - 250, 'cleared');
  L = (await call('deskOwePayRemove', { token: ow, id: of(L, V).pays[1].id })).list; ok(of(L, V).owed === 250 && (await cash()).rec === c1.rec, 'removed again'); ok((await call('deskOwes', { token: rcT })).ok && (await call('deskOwePay', { token: rcT, shop: V, amount: 10, pot: 'UPI' })).ok && (await call('deskState', { token: rcT })).owes.length, 'reception sees and pays (owner, 31 Dec)'); console.log('shops we owe: true'); }
  /* purchases are part of what the guest pays */
  { const r5 = (await call('deskState', { token: ow })).rooms.filter(r => r.status === 'Ready'), D1 = n => new Date(Date.parse(td + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10), cs = async () => (await call('deskCash', { token: ow })).sums.rec;
  if (r5.length) { const R = r5[0], ci = await call('deskCheckIn', { token: ow, room: R.room, guest: 'Thali Guest', phone: '9811122233', guests: 2, checkin: td, checkout: D1(1), rate: 10000, waOk: true }); ok(ci.ok, 'in ' + ci.error); const id = ci.stay.id, st5 = async () => (await call('deskStay', { token: ow, id })).stay, buy = () => call('deskCouponSave', { token: ow, shopPot: 'Not paid yet', stay: id, day: td, items: { 'vrinda.lunch': 4 }, pay: 'later' });
  await buy(); let s5 = await st5(); const S1 = await call('deskState', { token: ow }); ok(s5.balance === 10000 && s5.buyDue === 550 + 0 * 1 || s5.buyDue === 600, 'due ' + s5.buyDue); const bd = s5.buyDue; ok(S1.rooms.find(r => r.room === R.room).stay.balance === 10000 + bd, 'tile');
  const c0 = await cs(); let p5 = await call('deskPay', { token: ow, id, amount: 10100, method: 'Cash' }); ok(p5.buy === 100 && p5.stay.balance === 0 && p5.stay.buyDue === bd - 100 && await cs() === c0 + 10100, 'part of the purchase ' + JSON.stringify([p5.buy, p5.stay.balance, p5.stay.buyDue]));
  p5 = await call('deskPay', { token: ow, id, amount: bd - 100, method: 'UPI', ref: 'U77' }); ok(p5.stay.buyDue === 0 && p5.stay.balance === 0 && p5.stay.bought[0].paidAt && await cs() === c0 + 10100, 'rest by UPI');
  const rc = (await call('deskReceiptForStay', { token: ow, stay: id })).receipt; if (rc) ok(rc.agreed === 10000 + bd && rc.paid === 10000 + bd && rc.payments.length === 2 && rc.payments[0].amount === 10100, 'receipt ' + JSON.stringify(rc.payments));
  await buy(); const o5 = await call('deskCheckOut', { token: ow, id, nights: 1 }), NB5 = (await import('module')).createRequire(import.meta.url)('../../staff/bill.js'), k5 = NB5.compute(o5.bill.data); ok(k5.total === 10000 && k5.buy === 2 * bd && k5.grand === 10000 + 2 * bd && Math.abs(k5.due - bd) < 0.01 && k5.tax.reduce((a, x) => a + x.total, 0) === 10000, 'bill ' + JSON.stringify(k5));
  const h5 = NB5.billHTML(o5.bill.data); ok(/Total to pay/.test(h5) && /4 × Vrinda’s Lunch Thali, with delivery/.test(h5) && !/undefined|NaN/.test(h5), 'bill html');
  p5 = await call('deskPay', { token: ow, id, amount: bd, buy: bd, method: 'Cash' }); ok(p5.stay.buyDue === 0 && Math.abs(NB5.compute((await call('deskBill', { token: ow, stay: id })).bill?.data || { bought: [], tariff: 0, nights: 0 }).due) < 0.01, 'paid after check-out'); console.log('purchases in the total: true'); } }
  { const S7 = await call('deskState', { token: ow }), c7 = await call('deskCollected', { token: ow }), d7 = (await call('deskDues', { token: ow })).list, sm7 = S7.summary;
  ok(c7.ok && c7.list.length > 1 && Math.round(c7.total) === Math.round(sm7.collected) && c7.list.every((x, i) => !i || c7.list[i - 1].at <= x.at) && Object.keys(c7.byMethod).every(m => Math.round(c7.byMethod[m]) === Math.round(sm7.byMethod[m])), 'collected list = tile ' + c7.total + ' ' + sm7.collected);
  ok(Math.round(d7.filter(x => x.here && x.due > 0).reduce((a, x) => a + x.due, 0)) === Math.round(sm7.outstanding), 'due list = tile'); d7.forEach(x => x.rooms.forEach(z => { if (!z.comp) { const sm = L => L.reduce((a, y) => a + y.amount, 0); ok(Math.abs(z.total + sm(z.extras) + sm(z.bought) - sm(z.pays) - z.due) < 1, 'due card adds up ' + JSON.stringify(z)); } }));
  ok(!/"guest":""/.test(JSON.stringify(c7.list.filter(x => x.stay || x.booking))), 'names'); console.log('collected and due lists: true', d7.length, c7.list.length); }
  { /* part cash, part UPI */
  const R6 = (await call('deskState', { token: ow })).rooms.filter(r => r.status === 'Ready')[0], C6 = async () => (await call('deskCash', { token: ow })).sums.rec; ok(R6, 'a room'); const c0 = await C6();
  const i6 = await call('deskCheckIn', { token: ow, room: R6.room, guest: 'Split Guest', phone: '9811144455', guests: 2, checkin: td, checkout: new Date(Date.parse(td + 'T00:00Z') + 864e5).toISOString().slice(0, 10), rate: 9000, waOk: true, advance: 3000, method: 'Cash', split: [{ method: 'Cash', amount: 1000 }, { method: 'UPI', amount: 2000, ref: 'A1' }] }), id6 = i6.stay.id;
  ok(i6.ok && i6.stay.paid === 3000 && i6.stay.payments.length === 2 && await C6() === c0 + 1000, 'check-in split ' + i6.error); await call('deskCouponSave', { token: ow, shopPot: 'Not paid yet', stay: id6, day: td, items: { 'vrinda.lunch': 1 }, pay: 'later' }); const due6 = (await call('deskStay', { token: ow, id: id6 })).stay.buyDue;
  ok((await call('deskPay', { token: ow, id: id6, amount: 3500, method: 'Cash', split: [{ method: 'Cash', amount: 1500 }, { method: 'UPI', amount: 1000 }] })).error === 'split_bad', 'must add up');
  let q6 = await call('deskPay', { token: ow, id: id6, amount: 3500, method: 'Cash', split: [{ method: 'Cash', amount: 1500 }, { method: 'UPI', amount: 2000, ref: 'A2' }] }); ok(q6.stay.balance === 2500 && q6.stay.payments.length === 4 && await C6() === c0 + 2500, 'pay split');
  q6 = await call('deskPay', { token: ow, id: id6, amount: 2500 + due6, buy: due6, method: 'Cash', split: [{ method: 'Cash', amount: 2000 }, { method: 'UPI', amount: 500 + due6, ref: 'A3' }] }); ok(q6.stay.balance === 0 && q6.stay.buyDue === 0 && q6.buy === due6 && await C6() === c0 + 4500, 'room and prasadam split ' + JSON.stringify([q6.stay.balance, q6.stay.buyDue, q6.buy]));
  const p6 = q6.stay.payments.find(x => x.method === 'Cash' && x.amount === 2000); ok((await call('deskPayEdit', { token: ow, id: p6.id, split: [{ method: 'Cash', amount: 2000 }], reason: 'x' })).error === 'same_amount', 'same');
  let e6 = await call('deskPayEdit', { token: ow, id: p6.id, split: [{ method: 'Cash', amount: 500 }, { method: 'UPI', amount: 1500, ref: 'A4' }], reason: 'part UPI' }); ok(e6.stay.balance === 0 && e6.stay.payments.filter(x => x.at === p6.at).length >= 2 && await C6() === c0 + 3000, 'edit to both');
  const rq = await call('deskPayEdit', { token: rcT, id: e6.stay.payments.find(x => x.amount === 1500 && x.ref === 'A4').id, split: [{ method: 'Cash', amount: 1500 }], reason: 'it was cash' }); ok(rq.requested, 'reception asks'); ok((await call('deskDecide', { token: ow, id: rq.request.id, approve: true })).ok !== undefined, 'decide');
  console.log('cash and UPI together: true'); }
  console.log('lunch thali, yesterday ' + (ci0 < td) + ': true'); }
  }
}
