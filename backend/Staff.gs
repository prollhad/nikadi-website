/**
 * Nikadi Guest House — Staff app backend (rooms, bills, stock, cleaning)
 * GENERATED from staff/logic.js + staff/bill.js + staff/backend-adapter.gs.txt by tools/build-staff.py. Do not edit by hand.
 * Add this as a second file (Staff.gs) next to Code.gs in the same Apps Script project.
 */

/* Nikadi Staff — shared business logic.
   The same file runs in two places:
     1. In the browser, for demo mode (data kept on this phone only).
     2. In Google Apps Script, where tools/build-staff.py copies it into backend/Staff.gs.
   It never touches a sheet or the browser directly: it only uses the small `db` object it is given. */

var DESK_TZ_MIN = 330; // India Standard Time, UTC+5:30 (no daylight saving)
var DESK_MAX_COMPANIONS = 9; // names of the other guests in a room (up to 10 people with the main guest)
var DESK_MAX_GUESTS = 20; // people allowed in one room (rooms normally sleep 3; extra mattresses let more stay)
/* Free things housekeeping gives every staying room each day from the 2nd day (water etc.). The Items sheet column
   "Free daily per room" overrides this when filled in. */
var DESK_DAILY_FREE = { 'Water bottle': 2 };
/* Housekeeping checklists: every line must be ticked (or an option picked) before "Done" / "Room ready" works.
   [key, label, options]: no options = a tick; with options = pick one. */
/* Lines with a 4th part are linen: "Put fresh" asks how many of each were changed (fresh ones come out of the clean store,
   the used ones go to "used, waiting for laundry"); "Kept the used ones" changes nothing in the linen count. */
var DESK_HK_FRESH = 'Put fresh', DESK_HK_KEPT = 'Kept the used ones (tidied)';
var DESK_HK_WATER = ['No water needed', '1 given', '2 given', '3 given', '4 given'];
var DESK_EXTRA_NOTE = 'Extra bedding and towels'; // extra linen given to a staying guest: written on the room, never on the bill
var DESK_HK_STAY = [['water', 'Water bottles', DESK_HK_WATER], ['towels', 'Towels', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Towel': 2, 'Bath mat': 1 }], ['dental', 'Dental kit', ['Not needed', '1 given', '2 given', '3 given']], ['morning', 'Morning kit', ['Not needed', '1 given', '2 given', '3 given']],
  ['bathroom', 'Bathroom cleaned'], ['binRoom', 'Dustbin in the room checked'], ['binToilet', 'Dustbin in the toilet checked'], ['floor', 'Floor cleaned'],
  ['bedding', 'Bedsheet, pillow covers, blanket cover', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Bedsheet (king size)': 1, 'Pillow cover': 2, 'Blanket cover (king size)': 1 }], ['runner', 'Bed runner', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Bed runner': 1 }]];
var DESK_HK_OUT = [['water', 'Water bottles put in the room', DESK_HK_WATER], ['towels', 'Towels', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Towel': 2, 'Bath mat': 1 }], ['kit', 'Used dental kit / toiletries removed'], ['bathroom', 'Bathroom cleaned'],
  ['binRoom', 'Dustbin in the room emptied'], ['binToilet', 'Dustbin in the toilet emptied'], ['floor', 'Floor cleaned'],
  ['bedding', 'Bedsheet, pillow covers, blanket cover', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Bedsheet (king size)': 1, 'Pillow cover': 2, 'Blanket cover (king size)': 1 }], ['runner', 'Bed runner', [DESK_HK_FRESH, DESK_HK_KEPT], { 'Bed runner': 1 }]];
/* Linen (bedding and towels): counted in 4 places. [item, laundry price per piece ₹ (the owner sets the real prices in the app)] */
var DESK_LINEN_GROUPS = ['Mattresses', 'Pillows', 'Bedsheets', 'Blankets & bed covers', 'Towels & bath mats', 'Other'];
/* [item, laundry price ₹, folder, goes to the laundry (shown in laundry lists)] */
var DESK_LINEN = [['Mattress (king size)', 0, 'Mattresses', 0], ['Mattress (single)', 0, 'Mattresses', 0], ['Extra mattress (king size)', 0, 'Mattresses', 0], ['Extra mattress (single)', 0, 'Mattresses', 0],
  ['Pillow', 0, 'Pillows', 0], ['Pillow cover', 0, 'Pillows', 1],
  ['Bedsheet (king size)', 0, 'Bedsheets', 1], ['Bedsheet (single)', 0, 'Bedsheets', 1],
  ['Blanket (king size)', 0, 'Blankets & bed covers', 0], ['Blanket (single)', 0, 'Blankets & bed covers', 0], ['Blanket cover (king size)', 0, 'Blankets & bed covers', 1], ['Blanket cover (single)', 0, 'Blankets & bed covers', 1],
  ['Bed cover', 0, 'Blankets & bed covers', 1], ['Bed runner', 0, 'Blankets & bed covers', 1],
  ['Towel', 0, 'Towels & bath mats', 1], ['Hand towel', 0, 'Towels & bath mats', 1], ['Bath mat', 0, 'Towels & bath mats', 1]];
var DESK_LINEN_RENAME = { 'Bedsheet (double)': 'Bedsheet (king size)', 'Duvet': 'Blanket (king size)', 'Single duvet': 'Blanket (single)', 'Duvet cover': 'Blanket cover (king size)', 'Mattress': 'Mattress (king size)', 'Extra mattress': 'Extra mattress (single)',
  'Duvet (king size)': 'Blanket (king size)', 'Duvet (single)': 'Blanket (single)', 'Duvet cover (king size)': 'Blanket cover (king size)', 'Duvet cover (single)': 'Blanket cover (single)' };
var DESK_LINEN_GROUP_RENAME = { 'Duvets & bed covers': 'Blankets & bed covers' };
/* Guest and personal laundry: one list of clothes for both (owner, 28 Dec 2026). Prices (wash, dry wash) are set in the app. */
var DESK_CLOTHES = ['Shirt', 'T-shirt', 'Top', 'Pant', 'Jeans', 'Kurta', 'Dhoti', 'Saree', 'Silk saree', 'Silk item (any)', 'Skirt', 'Underskirt', 'Blazer', 'Suit'], DESK_DRY = ' (dry wash)';
var DESK_LINEN_VERSION = '2'; // bump to run linenAll's one-time update again (renames, new default items, laundry flags)
var DESK_LINEN_PLACES = { store: 'Clean in store', rooms: 'In rooms', dirty: 'Used, waiting for laundry', laundry: 'At the laundry', reuse: 'Kept for reuse (not washed yet)' };
/* Things that are never washed (pillows, blankets, mattresses) always go back to the clean store; only washable ones can be kept for reuse. */
/* Free stays (no charge): whose guest they are. Items given are still counted and taken from stock, at ₹0. */
var DESK_HOLD = 'Held'; /* a room kept for someone with only a rough name ("Vapi's guest"): a Confirmed booking whose `comp` is this, so it blocks the room everywhere (desk, website, member app) and carries no money or messages */
var DESK_COMP_HOSTS = ['AGD Guest', "Prahlad's Guest", "Debarun's Guest"];
var DESK_FREE_WATER = 2; // free water bottles every room gets at check-in (taken from stock automatically)
var DESK_BILL_URL = 'https://www.nikadiguesthouse.com/bill/?id='; // the QR code on every bill opens this + the bill's secret id
var DESK_BILL_DELAY_HOURS = 12; // the bill is emailed automatically this long after check-out
var DESK_BILL_PREFIX = 'NGH';
/* Late check-out: check-out is by 9:00 AM. Prices for staying on (used in the check-out reminder and the bill).
   If a guest is still in the room at 9:30 AM on check-out day, the timer adds the first step (₹500) to the bill by itself.
   The front desk can change it to ₹1,000 / ₹1,500 or any amount, make it free, or remove it (no manager approval needed for this automatic line). */
var DESK_CHECKOUT_TIME = '09:00', DESK_LATE_GRACE = '09:30'; // check-out by 9:00; ₹500 goes on the bill only after 9:30 (30 minutes' grace)
var DESK_LATE_OUT = [{ till: '10:00', label: '10 AM', price: 500 }, { till: '11:00', label: '11 AM', price: 1000 }, { till: '12:00', label: '12 noon', price: 1500 }];
var DESK_LATE_ITEM = 'Late checkout', DESK_LATE_BY = 'Automatic';
/* Still in the room after 12 noon: the full room price for one more day is added by itself (the ₹500–₹1,500 late check-out line comes off). Editable and removable. */
var DESK_LATE_FULL_TIME = '12:00', DESK_LATE_FULL_ITEM = 'Late checkout (full day)', DESK_LATE_FULL_BY = 'Automatic (12 noon)';
/* Fine: added by the front desk for breaking the house rules the guest signed at check-in. Printed in red on the bill. No GST (a penalty, not a service). */
var DESK_FINE_ITEM = 'Fine', DESK_FINE_AMOUNT = 2000, DESK_FINE_TEXT = 'For violating the terms and conditions of Nikadi Guest House, signed by the guest';
/* WhatsApp (Meta WhatsApp Cloud API). Message wordings are approved by Meta as templates with these names. */
var DESK_WA = { welcome: 'nikadi_welcome', membership: 'nikadi_membership', booking: 'nikadi_booking_confirmed', bill: 'nikadi_bill', lang: 'en' };
/* Expenses: categories in groups. 'shop' fills the shop / payee automatically. 'stock' links the purchase to a stock item. */
var DESK_EXPENSE_CATS = [
  ['Utilities', [['Electricity bill', { shop: 'WBSEDCL (West Bengal State Electricity Distribution Co. Ltd., Govt. of West Bengal)' }], ['Drinking water purchase (jars)'], ['Water bill'], ['Gas cylinder (LPG)'], ['Internet / Wi-Fi'], ['Mobile recharge'], ['Generator / inverter fuel']]],
  ['Guest supplies', [['Water bottles', { stock: 'Water bottle' }], ['Dental kits', { stock: 'Dental kit' }], ['Soap'], ['Shampoo sachets'], ['Toilet tissue paper', { stock: 'Toilet roll' }], ['Mosquito repellent'], ['Towels'], ['Bedsheets / pillow covers'], ['Slippers'], ['Morning kit', { stock: 'Morning kit' }], ['Paper plates', { stock: 'Paper plates' }], ['Paper glass', { stock: 'Paper glass' }], ['Wooden spoon', { stock: 'Wooden spoon' }], ['Wooden fork', { stock: 'Wooden fork' }]]],
  ['Cleaning', [['Floor cleaning liquid'], ['Toilet cleaner'], ['Phenyl'], ['Broom'], ['Mop'], ['Bucket / mug'], ['Garbage bags'], ['Air freshener'], ['Detergent / washing powder'], ['Glass cleaner']]],
  ['Room items & repairs', [['Kettle'], ['Bulbs / electrical items'], ['Fan / AC repair'], ['Plumbing repair'], ['Furniture'], ['Mattress'], ['Painting / maintenance'], ['TV / remote / batteries']]],
  ['Staff', [['Staff salary'], ['Staff advance'], ['Staff food / tea']]],
  ['Other', [['Laundry service'], ['Stationery / printing'], ['Transport / fuel'], ['Pooja items / flowers'], ['Taxes / licence fees'], ['Bank charges'], ['Other']]]
];
var DESK_COMMISSION_TYPES = ['Driver', 'Broker', 'Agent', 'Other'];
var DESK_JOIN_URL = 'https://www.nikadiguesthouse.com/app/?join=1';
/* Old GPS log-in/log-out attendance (replaced by Wi-Fi attendance on 14 Nov 2026; kept so old records still read). */
var DESK_ATTEND_ROLES = [];
/* Wi-Fi attendance: everyone except the Owner. The first and last time the app is opened on the guest house Wi-Fi each day = entry and exit. */
var DESK_WIFI_ROLES = ['Manager', 'Receptionist', 'Staff'];
var DESK_HERE_RADIUS = 50; // Today page "At the guest house now": metres around the guest house spot
var DESK_ATTEND_RADIUS = 200; // metres from the guest house that count as "At the guest house" (plus the reading's own accuracy) // invoice numbers: NGH/26-27/0001 (restarts every financial year, 1 April)
/* Government codes for things sold to rooms. Used when the Items sheet has no code of its own.
   [HSN/SAC, GST %, unit, name printed on the bill] */
var DESK_HSN = {
  'Water bottle': ['2201', 5, 'Btl', 'Packaged drinking water (1 L)'],
  'Dental kit': ['3306', 5, 'Nos', 'Dental kit'],
  'Extra mattress': ['996311', 5, 'Nos', 'Extra mattress'],
  'Late checkout': ['996311', 5, 'Nos', 'Late check-out'],
  'Late checkout (full day)': ['996311', 5, 'Day', 'Late check-out after 12 noon (full day)'],
  'Fine': ['', 0, 'Nos', 'Fine'],
  'Laundry': ['999712', 5, 'Pcs', 'Laundry'],
  _default: ['996311', 5, 'Nos', '']
};
var DESK_POLICY = {
  advancePct: 50,      // advance needed to confirm a booking
  freeCancelDays: 3,   // cancel at least this many days before check-in = full refund of the advance (April to November check-ins)
  /* Festival months (owner, 29-30 Nov 2026): for stays from 24 December to 31 March the advance is NON-REFUNDABLE: once paid it is not
     given back, whenever the guest cancels. These are the busy months: rooms are booked 2 to 3 months ahead and other guests are turned
     away to hold the room. Bookings whose advance was already recorded before festFrom keep the 3-day rule they were told when they paid. */
  festStart: '12-24', festEnd: '03-31',   // month-day, every year
  festFrom: '2026-11-30',
  text: 'To confirm a booking we need an advance of 50% of the total room price. FESTIVAL MONTHS, stays from 24 December to 31 March: NON-REFUNDABLE ADVANCE. Once the advance is paid it is not refunded if you cancel, ' +
    'because these are our busiest months and we turn other guests away to hold your room. Other dates: cancel 3 or more days before check-in and we refund the full advance; ' +
    'less than 3 days before, on the day of arrival, or a no-show is not refunded. If you pay in full, the same rules apply to the full amount: when the advance is not refundable, the full payment is not refunded. No payment can be moved to another date.'
};
/* Is this night in the festival months (24 December to 31 March)? With a check-out date: does any night of the stay fall in them? */
function deskFestDate(ymd, cout) {
  function one(d) { var md = String(d || '').slice(5, 10); return md.length === 5 && (md >= DESK_POLICY.festStart || md <= DESK_POLICY.festEnd); }
  if (one(ymd)) return true;
  if (!cout || !/^\d{4}-\d\d-\d\d$/.test(String(ymd)) || !/^\d{4}-\d\d-\d\d$/.test(String(cout))) return false;
  var a = Date.parse(ymd + 'T00:00:00Z'), b = Date.parse(cout + 'T00:00:00Z');
  for (var t = a + 864e5, i = 0; t < b && i < 400; t += 864e5, i++) if (one(new Date(t).toISOString().slice(0, 10))) return true;
  return false;
}
/* Both rules in two lines, for messages sent before we know the dates */
var DESK_CANCEL_BOTH = 'Cancellation: for stays from 24 December to 31 March (festival months) the advance is *NON-REFUNDABLE*: once paid, it is not refunded if you cancel.\n' +
  'For other dates you get a *full refund* if you cancel 3 or more days before check-in; after that the advance is not refundable.\nIf you pay in full, the same applies to the *full amount*.';
/* The one cancellation line to tell a guest for their dates */
function deskCancelLine(ymd, cout) {
  return deskFestDate(ymd, cout) ? 'Cancellation: *NON-REFUNDABLE ADVANCE.* Your dates are in our festival months (24 December to 31 March), so the advance is not refunded if you cancel and cannot be moved to another date. If you pay in full, the *full amount is non-refundable*.'
    : 'Cancellation: 3 or more days before check-in, full refund; after that nothing is refunded, also if you paid in full.';
}

var DESK_SCHEMA = {
  rooms: { sheet: 'Rooms', cols: [['room', 'Room', 'n'], ['type', 'Room type'], ['beds', 'Beds'], ['rate', 'Usual rate per night (₹)', 'n'],
    ['status', 'Status'], ['stay', 'Current stay ID'], ['updated', 'Updated', 't'], ['by', 'Updated by'], ['linen', 'Bedding & towels in the room (kept by the app)']] },
  stays: { sheet: 'Stays', cols: [['id', 'Stay ID'], ['room', 'Room', 'n'], ['guest', 'Guest name'], ['phone', 'Phone', 's'], ['guests', 'Guests', 'n'],
    ['checkin', 'Check-in date', 'd'], ['checkout', 'Check-out date', 'd'], ['nights', 'Nights', 'n'], ['rate', 'Agreed rate per night (₹)', 'n'],
    ['rateNote', 'Rate note'], ['status', 'Status'], ['roomTotal', 'Room total (₹)', 'n'], ['extras', 'Extras (₹)', 'n'], ['paid', 'Paid (₹)', 'n'],
    ['balance', 'Balance (₹)', 'n'], ['notes', 'Notes'], ['inBy', 'Checked in by'], ['inAt', 'Checked in at', 't'], ['outBy', 'Checked out by'], ['outAt', 'Checked out at', 't'],
    ['booking', 'Booking ID'], ['email', 'Email'], ['gstin', 'Guest GSTIN', 's'], ['company', 'Company / billing name'], ['bill', 'Bill no.'], ['title', 'Title (Mr./Ms./Mrs./Dr.)'], ['address', 'Guest address'], ['companions', 'Other guests in the room'], ['comp', 'Free stay: guest of'], ['compRef', 'Free stay: reference'], ['waOk', 'WhatsApp messages OK (guest agreed)'], ['waOffers', 'WhatsApp offers OK (guest agreed)'], ['discKind', 'Discount type'], ['discVal', 'Discount value', 'n'], ['discount', 'Discount (₹)', 'n'], ['legs', 'Rooms during the stay']] },
  bookings: { sheet: 'Bookings', cols: [['id', 'Booking ID'], ['status', 'Status'], ['source', 'Source'], ['guest', 'Guest name'], ['phone', 'Phone', 's'], ['email', 'Email'],
    ['guests', 'Guests', 'n'], ['roomsNeeded', 'Rooms needed', 'n'], ['roomType', 'Room preference'], ['rooms', 'Room numbers', 's'], ['checkin', 'Check-in date', 'd'],
    ['checkout', 'Check-out date', 'd'], ['nights', 'Nights', 'n'], ['rate', 'Rate per room per night (₹)', 'n'], ['rates', 'Rate by room type (₹)'], ['total', 'Total (₹)', 'n'],
    ['advanceDue', 'Advance required, 50% (₹)', 'n'], ['advancePaid', 'Advance paid (₹)', 'n'], ['refunded', 'Refunded (₹)', 'n'], ['notes', 'Notes'],
    ['created', 'Created', 't'], ['createdBy', 'Created by'], ['confirmedBy', 'Confirmed by'], ['confirmedAt', 'Confirmed at', 't'],
    ['closedBy', 'Closed by'], ['closedAt', 'Closed at', 't'], ['closeNote', 'Cancellation / closing note'], ['advanceSet', 'Advance agreed (₹, blank = 50%)', 'n'], ['comp', 'Free stay (whose guest)'], ['compRef', 'Free stay reference'], ['waOk', 'WhatsApp messages OK (guest agreed)'], ['rateNote', 'Rate note'], ['billSolo', 'Separate bill for this room'], ['closeKind', 'Why it was closed'], ['closeWhy', 'Closing reason'], ['closeEdited', 'Closing last changed', 't'], ['closeLog', 'Cancellation history'], ['payRef', 'Payment reported by the guest: reference', 's'], ['payAmt', 'Payment reported (₹)', 'n'], ['payHow', 'Payment reported: method'], ['payAt', 'Payment reported at', 't'], ['payFull', 'Guest chose to pay in full'], ['cancelAsk', 'Guest asked to cancel at', 't'], ['cancelWhy', 'Guest cancel reason'], ['discKind', 'Discount type'], ['discVal', 'Discount value', 'n'], ['discount', 'Discount (₹)', 'n'], ['merged', 'Same booking as (old numbers)'], ['notSame', 'Checked: not the same as']] },
  charges: { sheet: 'Room charges', cols: [['id', 'ID'], ['at', 'Date', 't'], ['stay', 'Stay ID'], ['room', 'Room', 'n'], ['item', 'Item'], ['qty', 'Qty', 'n'],
    ['price', 'Unit price (₹)', 'n'], ['total', 'Total (₹)', 'n'], ['free', 'Free'], ['note', 'Note'], ['by', 'Added by'], ['removed', 'Removed'], ['from', 'Bedding taken from (clean store / reuse)'], ['net', 'Before GST (₹)', 'n'], ['gst', 'GST %', 'n'], ['mats', 'Mattresses', 's'], ['till', 'Till check-out'], ['off', 'Nights without it', 's']] },
  purchases: { sheet: 'Purchased for guests', lazy: true, cols: [['id', 'ID'], ['at', 'Date', 't'], ['stay', 'Stay ID'], ['room', 'Room', 'n'], ['guest', 'Guest'], ['what', 'What we bought'], ['amount', 'Shop price (₹, no GST)', 'n'],
    ['photo', 'Shop bill photo (file ID)', 's'], ['by', 'Added by'], ['method', 'Guest paid by'], ['ref', 'Reference no.', 's'], ['paidAt', 'Guest paid at', 't'], ['paidTo', 'Taken by'], ['removed', 'Removed'], ['day', 'Coupons for the day'], ['items', 'Coupons', 's'], ['given', 'Coupons given to the guest'], ['pot', 'We paid the shop from'], ['shop', 'Shop (when not paid yet)'], ['pays', 'Payments from the guest (system)', 's']] },
  /* what we paid later to kitchens and shops for things bought for guests (owner, 31 Dec 2026) */
  shoppays: { sheet: 'Paid to shops', lazy: true, cols: [['id', 'ID'], ['at', 'When', 't'], ['shop', 'Shop'], ['amount', 'Amount (₹)', 'n'], ['pot', 'Paid from'], ['ref', 'Reference no.', 's'], ['note', 'Note'], ['by', 'Written by'], ['removed', 'Removed']] },
  payments: { sheet: 'Payments', cols: [['id', 'ID'], ['at', 'Date', 't'], ['stay', 'Stay ID'], ['room', 'Room', 'n'], ['amount', 'Amount (₹)', 'n'],
    ['method', 'Method'], ['note', 'Note'], ['by', 'Taken by'], ['booking', 'Booking ID'], ['ref', 'Reference no.', 's'], ['voided', 'Voided']] },
  requests: { sheet: 'Approval requests', cols: [['id', 'Request ID'], ['at', 'Date', 't'], ['by', 'Requested by'], ['type', 'Type'], ['summary', 'What'],
    ['reason', 'Reason'], ['status', 'Status'], ['decidedBy', 'Decided by'], ['decidedAt', 'Decided at', 't'], ['decisionNote', 'Decision note'], ['payload', 'Details (system)', 's']] },
  items: { sheet: 'Items', cols: [['item', 'Item'], ['price', 'Price (₹)', 'n'], ['track', 'Track stock'], ['stock', 'In stock', 'n'], ['low', 'Warn below', 'n'], ['active', 'Active'], ['sell', 'Sold to rooms'], ['hsn', 'HSN / SAC code', 's'], ['gst', 'GST %', 'n'], ['daily', 'Free daily per room', 's'], ['group', 'Folder']] },
  service: { sheet: 'Housekeeping log', lazy: true, cols: [['id', 'ID'], ['date', 'Date', 'd'], ['room', 'Room', 'n'], ['stay', 'Stay ID'], ['items', 'Given'], ['by', 'Done by'], ['at', 'Time', 't'], ['charges', 'Charge IDs (system)', 's'], ['undone', 'Undone']] },
  bills: { sheet: 'Bills', cols: [['id', 'Bill link ID', 's'], ['no', 'Invoice no.'], ['at', 'Date', 't'], ['stay', 'Stay ID'], ['room', 'Room', 'n'], ['stays', 'All stay IDs on this bill', 's'], ['rooms', 'All rooms on this bill', 's'], ['guest', 'Guest name'],
    ['phone', 'Phone', 's'], ['email', 'Email'], ['total', 'Total (₹)', 'n'], ['by', 'Made by'], ['sent', 'Emailed'], ['data', 'Bill (system)', 's'], ['sendAt', 'Email at', 't'], ['status', 'Email status'], ['pdf', 'PDF saved'], ['edited', 'Last changed'], ['wa', 'WhatsApp']] },
  receipts: { sheet: 'Payment receipts', lazy: true, cols: [['id', 'Receipt link ID', 's'], ['no', 'Receipt no.'], ['at', 'Created', 't'], ['by', 'Made by'],
    ['stay', 'Stay ID'], ['booking', 'Booking ID'], ['room', 'Room', 'n'], ['guest', 'Guest name'], ['phone', 'Phone', 's'], ['email', 'Email'],
    ['agreed', 'Agreed total (₹)', 'n'], ['dueBy', 'Balance due by', 'd'], ['paid', 'Received so far (₹)', 'n'], ['data', 'Receipt (system)', 's'], ['edited', 'Last changed'], ['removed', 'Removed']] },
  expenses: { sheet: 'Expenses', lazy: true, cols: [['id', 'ID'], ['date', 'Date', 'd'], ['group', 'Group'], ['category', 'Category'], ['item', 'What was bought / paid for'], ['qty', 'Qty', 'n'],
    ['amount', 'Amount (₹)', 'n'], ['method', 'Paid by'], ['ref', 'Transaction / bill no.', 's'], ['shop', 'Shop / payee'], ['note', 'Note'], ['photos', 'Bill photos (Drive file IDs)', 's'],
    ['stockItem', 'Added to stock: item'], ['stockQty', 'Added to stock: qty', 'n'], ['by', 'Entered by'], ['at', 'Entered at', 't'], ['edited', 'Last changed'], ['removed', 'Removed'],
    ['gstin', 'Supplier GSTIN', 's'], ['billNo', 'Supplier bill no.', 's'], ['taxable', 'Taxable value (₹)', 'n'], ['cgst', 'CGST (₹)', 'n'], ['sgst', 'SGST (₹)', 'n'], ['igst', 'IGST (₹)', 'n'], ['gstBy', 'GST details: how entered'], ['shared', 'Owner: shown to staff'], ['pot', 'Cash taken from']] },
  /* cash given from reception to the office, change back, bank, counts (owner, 30 Dec 2026) */
  cash: { sheet: 'Cash movements', lazy: true, cols: [['id', 'ID'], ['at', 'When', 't'], ['kind', 'Kind'], ['pot', 'From / counted'], ['to', 'To'], ['amount', 'Amount (₹)', 'n'], ['gave', 'Given by'], ['took', 'Collected by'],
    ['note', 'Note'], ['by', 'Written by'], ['diff', 'Difference at the count (₹)', 'n'], ['removed', 'Removed']] },
  commissions: { sheet: 'Commission', lazy: true, cols: [['id', 'ID'], ['date', 'Date', 'd'], ['name', 'Name'], ['type', 'Driver / broker'], ['phone', 'Phone', 's'], ['vehicle', 'Vehicle no.'],
    ['guest', 'For guest'], ['room', 'Room / booking', 's'], ['amount', 'Amount (₹)', 'n'], ['method', 'Paid by'], ['ref', 'Transaction no.', 's'], ['note', 'Note'],
    ['by', 'Entered by'], ['at', 'Entered at', 't'], ['edited', 'Last changed'], ['removed', 'Removed'], ['pot', 'Cash taken from']] },
  guestids: { sheet: 'Guest ID copies', lazy: true, cols: [['id', 'ID'], ['at', 'Saved at', 't'], ['stay', 'Stay ID'], ['room', 'Room', 'n'], ['guest', 'Guest name'], ['kind', 'Page'], ['slot', 'Box', 'n'],
    ['label', 'What'], ['file', 'Photo (Drive file ID)', 's'], ['by', 'Saved by'], ['removed', 'Removed'], ['folder', 'In stay folder (system)', 's'], ['moved', 'Moved from']] },
  archive: { sheet: 'Drive records (system)', lazy: true, hidden: true, cols: [['stay', 'Stay ID'], ['cin', 'Check-in (filed under)', 's'], ['folder', 'Stay folder (Drive ID)', 's'], ['details', 'Stay details file', 's'],
    ['key', 'Details version (system)', 's'], ['bill', 'Bill file', 's'], ['billAt', 'Bill PDF saved', 's'], ['notes', 'Night notes (system)', 's'], ['dirty', 'To update', 's'], ['at', 'Last saved', 't'], ['error', 'Last error']] },
  regs: { sheet: 'Guest registrations', lazy: true, cols: [['id', 'ID'], ['at', 'Received', 't'], ['name', 'Guest'], ['phone', 'Phone', 's'], ['email', 'Email'], ['checkin', 'Check-in', 'd'], ['checkout', 'Check-out', 'd'], ['booking', 'Booking'], ['status', 'Status'], ['seenBy', 'Seen by'], ['data', 'Card (all fields)', 's']] },
  wa: { sheet: 'WhatsApp messages', lazy: true, cols: [['id', 'ID'], ['at', 'Made', 't'], ['sendAt', 'Send at', 't'], ['to', 'To', 's'], ['name', 'Guest'], ['kind', 'Message'], ['ref', 'Stay / booking'], ['status', 'Status'], ['info', 'Details']] },
  wachats: { sheet: 'WhatsApp chats', lazy: true, cols: [['phone', 'Phone', 's'], ['name', 'Name on WhatsApp'], ['first', 'First message', 't'], ['last', 'Last message', 't'],
    ['lastText', 'Last message text'], ['unread', 'Unread', 'n'], ['important', 'Important (why)'], ['proof', 'Payment screenshot (Drive file ID)', 's'], ['proofType', 'Screenshot type', 's'], ['proofAt', 'Screenshot at', 't'],
    ['readBy', 'Last read by'], ['readAt', 'Last read at', 't'], ['lastIn', 'Last message from guest', 't'], ['optout', 'Said STOP (no automatic messages)']] },
  wamsgs: { sheet: 'WhatsApp inbox', lazy: true, cols: [['at', 'Time', 't'], ['phone', 'Phone', 's'], ['dir', 'From'], ['text', 'Message'], ['file', 'Photo / file (Drive file ID)', 's'], ['type', 'Type', 's'], ['wamid', 'WhatsApp ID (system)', 's']] },
  billpdfs: { sheet: 'Bill PDFs (system)', hidden: true, cols: [['bill', 'Bill link ID', 's'], ['part', 'Part', 'n'], ['data', 'PDF (system)', 's']] },
  linen: { sheet: 'Linen', cols: [['item', 'Item'], ['price', 'Laundry price per piece (₹)', 'n'], ['store', 'Clean in store', 'n'], ['rooms', 'In rooms', 'n'], ['dirty', 'Used, waiting for laundry', 'n'],
    ['laundry', 'At the laundry', 'n'], ['low', 'Warn when clean below', 'n'], ['active', 'Active'], ['group', 'Group'], ['wash', 'Goes to the laundry'], ['reuse', 'Kept for reuse (not washed yet)', 'n']] },
  clothes: { sheet: 'Guest and personal laundry', lazy: true, cols: [['id', 'ID'], ['tag', 'Tag'], ['kind', 'Folder (guest / personal)'], ['room', 'Room', 'n'], ['stay', 'Stay ID'], ['whose', 'Whose clothes'], ['at', 'Listed at', 't'], ['by', 'Listed by'],
    ['status', 'Status'], ['items', 'Clothes', 's'], ['asked', 'Listed before the laundry counted', 's'], ['outAt', 'Taken at', 't'], ['outBy', 'Taken by'], ['returns', 'Returns (system)', 's'], ['back', 'Received back', 's'], ['short', 'Not back yet', 's'],
    ['prices', 'Prices used (system)', 's'], ['total', 'Laundry charge (₹)', 'n'], ['cleared', 'Differences explained by a manager', 's'], ['billed', 'On the guest bill', 's'], ['paid', 'Paid to the laundry'], ['note', 'Note'], ['edited', 'Changes'], ['gprices', 'Guest prices before GST (system)', 's'], ['key', 'Guest link key', 's'], ['slip', 'Slip / bill sent', 's'], ['gotAt', 'Given back to the guest at', 't'], ['gotBy', 'Given back by']] },
  laundry: { sheet: 'Laundry', cols: [['id', 'Laundry ID'], ['at', 'Listed at', 't'], ['by', 'Listed by'], ['status', 'Status'], ['items', 'Given to laundry', 's'], ['outBy', 'Given out (approved) by'],
    ['outAt', 'Given out at', 't'], ['returns', 'Returns (system)', 's'], ['back', 'Received back', 's'], ['short', 'Still at laundry / missing', 's'], ['total', 'Bill (₹)', 'n'],
    ['prices', 'Prices used (system)', 's'], ['paid', 'Paid'], ['note', 'Note'], ['edited', 'Changes after approval'], ['drive', 'Drive record (file ID)', 's'], ['dkey', 'Drive record version (system)', 's'], ['asked', 'Listed before the count at hand-over', 's'], ['cleared', 'Differences explained by a manager', 's']] },
  linenlog: { sheet: 'Linen log', lazy: true, cols: [['at', 'Time', 't'], ['item', 'Item'], ['qty', 'Qty', 'n'], ['from', 'From'], ['to', 'To'], ['reason', 'Reason'], ['room', 'Room'], ['by', 'By']] },
  stocklog: { sheet: 'Stock log', cols: [['at', 'Date', 't'], ['item', 'Item'], ['change', 'Change', 'n'], ['left', 'Left', 'n'], ['reason', 'Reason'], ['room', 'Room'], ['by', 'By']] },
  staff: { sheet: 'Staff', cols: [['name', 'Name'], ['pin', 'PIN', 's'], ['role', 'Role'], ['active', 'Active'], ['role2', 'Second role'], ['phone', 'Phone', 's']] },
  sessions: { sheet: 'Staff sessions', hidden: true, cols: [['token', 'Token', 's'], ['name', 'Name'], ['role', 'Role'], ['expires', 'Expires', 't'], ['as', 'Working as']] },
  roleswitch: { sheet: 'Role switches', lazy: true, cols: [['at', 'When', 't'], ['name', 'Name'], ['from', 'From role'], ['to', 'To role']] },
  ownbills: { sheet: 'Owner bills (private)', lazy: true, hidden: true, cols: [['id', 'ID'], ['at', 'Saved at', 't'], ['by', 'Saved by'], ['no', 'Bill no.'], ['guest', 'Billed to'],
    ['total', 'Total (₹)', 'n'], ['data', 'Bill data (system)'], ['drive', 'Google Drive file (ID)', 's'], ['removed', 'Removed']] },
  attendance: { sheet: 'Staff attendance', lazy: true, cols: [['id', 'ID'], ['name', 'Name'], ['role', 'Role'], ['inAt', 'Logged in', 't'], ['inPlace', 'Log-in place'],
    ['inLat', 'Log-in latitude', 'n'], ['inLng', 'Log-in longitude', 'n'], ['inAcc', 'Log-in accuracy (m)', 'n'], ['inDevice', 'Log-in device'],
    ['outAt', 'Logged out', 't'], ['outPlace', 'Log-out place'], ['outLat', 'Log-out latitude', 'n'], ['outLng', 'Log-out longitude', 'n'], ['outAcc', 'Log-out accuracy (m)', 'n'],
    ['outDevice', 'Log-out device'], ['outHow', 'How it ended'], ['lastSeen', 'Last active', 't'], ['session', 'Session (system)', 's']] },
  wifi: { sheet: 'Wi-Fi attendance', lazy: true, cols: [['date', 'Date', 'd'], ['name', 'Name'], ['role', 'Role'], ['first', 'Entry (first app open on Wi-Fi)', 't'],
    ['last', 'Exit (last app open on Wi-Fi)', 't'], ['opens', 'App opens on Wi-Fi', 'n'], ['device', 'Device'], ['lastDevice', 'Last device'],
    ['exitSet', 'Exit chosen by owner', 't'], ['exitBy', 'Exit chosen by'], ['recent', 'Recent app opens (system)', 's'], ['logs', 'Log-ins / log-outs (system)', 's'], ['visits', 'Visits (system)', 's']] },
  summary: { sheet: 'Monthly totals (old records)', lazy: true, cols: [['month', 'Month', 's'], ['rooms', 'Room sales (₹)', 'n'], ['extras', 'Extras (₹)', 'n'], ['nights', 'Room nights', 'n'],
    ['stays', 'Stays', 'n'], ['guests', 'Guests', 'n'], ['collected', 'Collected (₹)', 'n'], ['refunds', 'Refunded (₹)', 'n'], ['byMethod', 'By payment method (system)', 's'], ['items', 'Items (system)', 's']] },
  visits: { sheet: 'Website visits', lazy: true, cols: [['id', 'Visit'], ['day', 'Date', 'd'], ['at', 'Came', 't'], ['last', 'Last seen', 't'], ['vid', 'Visitor (anonymous)', 's'], ['isNew', 'First time'],
    ['pages', 'Pages seen', 'n'], ['secs', 'Seconds on the site', 'n'], ['entry', 'First page'], ['paths', 'Pages (system)', 's'], ['ref', 'Came from'], ['dev', 'Device'], ['tz', 'Time zone'], ['lang', 'Language'],
    ['member', 'Signed-in member'], ['ev', 'Taps (system)', 's'], ['mphone', 'Member phone', 's'], ['dn', 'Device details']] },
  /* every visit of a signed-in member, kept for good (owner, 4 Dec 2026: "it should have a history for me") */
  memvisits: { sheet: 'Member visits', lazy: true, hidden: true, cols: [['id', 'Visit'], ['phone', 'Member phone', 's'], ['day', 'Date', 'd'], ['at', 'Came', 't'], ['last', 'Last seen', 't'],
    ['where', 'Opened'], ['dev', 'Device'], ['dn', 'Device details'], ['pages', 'Pages seen', 'n'], ['secs', 'Seconds', 'n'], ['paths', 'Pages (system)', 's'], ['ref', 'Came from']] },
  visitdays: { sheet: 'Website visits by day (old)', lazy: true, cols: [['date', 'Date', 'd'], ['visits', 'Visits', 'n'], ['visitors', 'Visitors', 'n'], ['fresh', 'First-time visitors', 'n'], ['pages', 'Pages seen', 'n'],
    ['secs', 'Seconds on the site', 'n'], ['mobile', 'On a phone', 'n'], ['data', 'Details (system)', 's']] },
  /* employee profiles and their documents: owner only. Photos and scans live in Google Drive (Nikadi Staff Records), not in this table. */
  employees: { sheet: 'Employees (private)', lazy: true, hidden: true, cols: [['id', 'Employee ID'], ['name', 'Name'], ['job', 'Designation'], ['director', 'Director', 's'], ['status', 'Status'],
    ['joined', 'Date of joining', 'd'], ['left', 'Date of leaving', 'd'], ['dob', 'Date of birth', 'd'], ['gender', 'Gender'], ['blood', 'Blood group'], ['father', "Father's / husband's name"], ['phone', 'Phone', 's'], ['email', 'Email'],
    ['address', 'Home address'], ['emName', 'Emergency contact'], ['emRel', 'Relation'], ['emPhone', 'Emergency phone', 's'], ['salary', 'Monthly salary (₹)', 'n'], ['salaryNote', 'Salary note'],
    ['accName', 'Account holder'], ['bank', 'Bank'], ['branch', 'Branch'], ['accNo', 'Account no.', 's'], ['ifsc', 'IFSC', 's'], ['upi', 'UPI ID', 's'],
    ['aadhaar', 'Aadhaar no.', 's'], ['pan', 'PAN', 's'], ['voter', 'Voter ID no.', 's'], ['uan', 'PF UAN', 's'], ['esic', 'ESI no.', 's'],
    ['prevWork', 'Previous work'], ['notes', 'Notes'], ['added', 'Added', 't'], ['by', 'Added by'], ['edited', 'Last change'], ['removed', 'Deleted']] },
  webteam: { sheet: 'Website team', lazy: true, hidden: true, cols: [['id', 'Employee ID'], ['name', 'Name'], ['job', 'Job'], ['photo', 'Photo (small JPEG)', 's'], ['at', 'Added', 't'], ['by', 'Added by']] },
  empdocs: { sheet: 'Employee documents (private)', lazy: true, hidden: true, cols: [['id', 'ID'], ['emp', 'Employee ID'], ['kind', 'Document'], ['label', 'Label'], ['file', 'File (Drive ID)', 's'],
    ['at', 'Added', 't'], ['by', 'Added by'], ['removed', 'Removed']] },
  payroll: { sheet: 'Salaries (private)', lazy: true, hidden: true, cols: [['id', 'ID'], ['month', 'Month'], ['emp', 'Employee ID'], ['name', 'Name'], ['job', 'Designation'], ['rate', 'Monthly rate (₹)', 'n'],
    ['days', 'Days in month', 'n'], ['lop', 'Unpaid days', 'n'], ['paidDays', 'Paid days', 'n'], ['basic', 'Basic (₹)', 'n'], ['extra', 'Other earnings (₹)', 'n'], ['extraNote', 'Other earnings for'], ['gross', 'Gross (₹)', 'n'],
    ['pt', 'Profession tax (₹)', 'n'], ['ptAuto', 'PT by slab'], ['pf', 'PF (₹)', 'n'], ['esi', 'ESI (₹)', 'n'], ['tds', 'TDS (₹)', 'n'], ['adv', 'Advance recovered (₹)', 'n'], ['otherDed', 'Other deduction (₹)', 'n'], ['otherNote', 'Other deduction for'],
    ['ded', 'Total deductions (₹)', 'n'], ['net', 'Net pay (₹)', 'n'], ['mode', 'Paid by'], ['paidOn', 'Paid on', 'd'], ['ref', 'Payment reference'], ['slipNo', 'Payslip no.'], ['status', 'Status'], ['finalOn', 'Finalised'], ['signed', 'Signed by employee'], ['signDoc', 'Signature (document ID)'], ['copyDoc', 'Signed paper copy (document ID)'],
    ['by', 'Made by'], ['at', 'Made', 't'], ['edited', 'Last change'], ['removed', 'Deleted']] },
  config: { sheet: 'Staff app settings', lazy: true, hidden: true, cols: [['key', 'Setting'], ['value', 'Value', 's']] }
};

/* Room price by the date of each night. Same table as /pricing.js (website) and backend/Code.gs: change all three together.
   The bill's "usual" tariff is this price, so offer months never print the standard ₹5,000 / ₹4,500. */
var DESK_RATE_PERIODS = [
  { from: '2000-01-01', to: '2026-12-23', double: 3500, twin: 3000 },
  { from: '2026-12-24', to: '2027-05-05', double: 5000, twin: 4500 },
  { from: '2027-05-06', to: '9999-12-31', double: 3500, twin: 3000 }
];
function deskRateOn(type, ymd) {
  /* Fridays and Saturdays in offer months cost 500 more a night (busy days in Mayapur). */
  var up = 0; if (/^\d{4}-\d\d-\d\d/.test(String(ymd || ''))) { var pp = String(ymd).split('-'), wd = new Date(Date.UTC(+pp[0], +pp[1] - 1, +pp[2])).getUTCDay(); if (wd === 5 || wd === 6) up = 500; }
  var k = /large/i.test(String(type || '')) ? 'double' : /twin/i.test(String(type || '')) ? 'twin' : 'double';
  for (var i = 0; i < DESK_RATE_PERIODS.length; i++) if (ymd >= DESK_RATE_PERIODS[i].from && ymd <= DESK_RATE_PERIODS[i].to) return DESK_RATE_PERIODS[i][k] + (DESK_RATE_PERIODS[i].double < 5000 ? up : 0);
  var last = DESK_RATE_PERIODS[DESK_RATE_PERIODS.length - 1]; return last[k] + (last.double < 5000 ? up : 0);
}

var DESK_DEFAULTS = {
  rooms: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (n) {
    var twin = n === 1 || n === 5, big = n === 10 || n === 11;
    return { room: n, type: twin ? 'Deluxe Twin' : big ? 'Large Twin' : 'Deluxe Double', beds: twin || big ? '2 single beds' : 'King bed',
      rate: twin ? 4500 : 5000, status: 'Ready', stay: '', updated: '', by: '' };
  }),
  items: [
    { item: 'Water bottle', price: 20, track: 'Yes', stock: 0, low: 24, active: 'Yes', sell: 'Yes', hsn: '2201', gst: 5 },
    { item: 'Dental kit', price: 30, track: 'Yes', stock: 0, low: 10, active: 'Yes', sell: 'Yes', hsn: '3306', gst: 5 },
    { item: 'Extra mattress', price: 1000, track: 'No', stock: 0, low: 0, active: 'Yes', sell: 'Yes', hsn: '996311', gst: 5 },
    { item: 'Late checkout', price: 1500, track: 'No', stock: 0, low: 0, active: 'Yes', sell: 'Yes', hsn: '996311', gst: 5 },
    { item: 'Morning kit (free)', price: 0, track: 'Yes', stock: 0, low: 20, active: 'Yes', sell: 'No' },
    { item: 'Toilet roll', price: 0, track: 'Yes', stock: 0, low: 20, active: 'Yes', sell: 'Yes' }
  ],
  staff: [
    { name: 'Owner', pin: '1111', role: 'Owner', active: 'Yes' },
    { name: 'Reception', pin: '2222', role: 'Receptionist', active: 'Yes' }
  ]
};

function deskCore(db, hooks) {
  hooks = hooks || {};
  var METHODS = ['Cash', 'UPI', 'Bank transfer', 'Card'];
  var FROM_ADV = 'From advance'; // internal: moves a booking advance onto a room bill at check-in (not new money)
  var ROLES = ['Owner', 'Director', 'Manager', 'Receptionist', 'Staff', 'Laundry']; // highest first: with two roles, the higher one leads
  var LAUNDRY_OK = ['login', 'logout', 'state', 'roleSwitch', 'presence', 'beat', 'laundry', 'laundryList', 'laundryReturn', 'laundryCancel', 'clothes', 'clothSave', 'clothTake', 'clothBack', 'clothCancel']; // all the laundry team can use
  var curAction = '';

  function fail(code) { throw new Error(code); }
  function ist(ms) { return new Date((ms == null ? Date.now() : ms) + DESK_TZ_MIN * 60000); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = ist(); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function stamp() { var d = ist(); return today() + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
  function addDays(ymd, n) { var p = ymd.split('-'); var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function dayNum(ymd) { var p = String(ymd).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
  function nightsBetween(a, b) { return Math.max(1, Math.round(dayNum(b) - dayNum(a))); }
  function isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(dayNum(s)); }
  function id(prefix) { return prefix + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 5).toUpperCase(); }
  function text(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 120); }
  /* Guest names are saved in CAPITAL LETTERS: "chandramukhi paul" → "CHANDRAMUKHI PAUL" (owner, 8 Dec 2026) */
  function nameCase(s) { return String(s || '').replace(/\s+/g, ' ').toUpperCase(); }
  function personName(s, max) { return nameCase(text(s, max)); }
  function money(v) { var n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n <= 10000000 ? n : NaN; }
  function yes(v) { return String(v).toLowerCase() === 'yes'; }
  /* Phone numbers: Indian mobiles are kept as 10 digits (as before); any other country is kept as its full
     international number in digits (country code first, e.g. 447700900123). "+44 7700 900123" or "0044…" both work. */
  function phoneNorm(p) {
    var s = String(p || '').trim(), d = s.replace(/\D/g, '');
    if (!d) return '';
    var intl = /^(\+|00)/.test(s);
    if (intl && s.charAt(0) === '0') d = d.slice(2);
    if (intl) { if (d.indexOf('91') === 0 && /^[6-9]\d{9}$/.test(d.slice(2))) return d.slice(2); return d.length >= 8 && d.length <= 15 && d.indexOf('91') !== 0 ? d : null; }
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (/^[6-9]\d{9}$/.test(d)) return d;
    return d.length >= 11 && d.length <= 15 && d.charAt(0) !== '0' && d.indexOf('91') !== 0 ? d : null;
  }
  function phoneOk(p) { var d = phoneNorm(p); if (d === null) fail('invalid_phone'); return d; }
  function find(t, key, val) { var a = db.all(t); for (var i = 0; i < a.length; i++) if (String(a[i][key]) === String(val)) return a[i]; return null; }
  function room(n) { return find('rooms', 'room', n) || fail('no_room'); }
  function stay(sid) { return find('stays', 'id', sid) || fail('no_stay'); }
  function item(name) { var it = find('items', 'item', name); if (!it || !yes(it.active)) fail('no_item'); return it; }
  function sellable(it) { return it.sell !== 'No'; }
  function roomList(str) { return String(str || '').split(/[^\d]+/).filter(Boolean).map(Number); }
  function overlaps(a1, a2, b1, b2) { return dayNum(a1) < dayNum(b2) && dayNum(b1) < dayNum(a2); }
  /* ---- Shifting rooms during a stay (owner, 30 Dec 2026) ----
     stays.legs = [{r: room, f: from which night, p: rate per night, d: 1 = the guest is / was in it, x: 1 = nights added by an extension}], in order.
     Empty for a normal stay (one room, one rate). The last leg with d is the room the guest is in now (stays.room, stays.rate);
     a leg without d is a shift that is planned: its room is already kept for the guest on the calendar and the website. */
  function legsRaw(s) {
    var L = null; try { L = JSON.parse(s.legs || ''); } catch (e) { L = null; }
    return Array.isArray(L) && L.length ? L : [{ r: Number(s.room), f: s.checkin, p: Number(s.rate) || 0, d: 1 }];
  }
  function legsOf(s) {
    var L = legsRaw(s), left = Number(s.nights) || nightsBetween(s.checkin, s.checkout);
    var clip = function (d) { return d < s.checkin ? s.checkin : d > s.checkout ? s.checkout : d; };
    return L.map(function (g, i) {
      var a = i ? clip(g.f) : s.checkin, b = i < L.length - 1 ? clip(L[i + 1].f) : s.checkout;
      var n = i < L.length - 1 ? Math.max(0, Math.round(dayNum(b) - dayNum(a))) : Math.max(0, left); left -= n;
      return { room: Number(g.r), from: a, to: b, rate: s.comp ? 0 : Number(g.p) || 0, done: !!g.d, ext: !!g.x, nights: n };
    });
  }
  function legsPack(L) { return L.length > 1 ? JSON.stringify(L) : ''; }
  function legNow(L) { var k = 0; L.forEach(function (g, i) { if (g.d) k = i; }); return k; }
  function legNext(s) { var L = legsOf(s); for (var i = 0; i < L.length; i++) if (!L[i].done) return L[i]; return null; }
  function legSum(s) { return legsOf(s).reduce(function (a, g) { return a + g.nights * g.rate; }, 0); }
  function legSaved(s) { return legsOf(s).reduce(function (a, g) { var r = find('rooms', 'room', g.room); return a + (r && Number(r.rate) > g.rate ? (Number(r.rate) - g.rate) * g.nights : 0); }, 0); }
  function legsClash(s, cin, cout, raw) { // every room of the stay must be free for its own nights
    var t = { id: s.id, room: s.room, rate: s.rate, checkin: cin, checkout: cout, nights: nightsBetween(cin, cout), legs: legsPack(raw) };
    if (raw.length === 1) { t.room = raw[0].r; }
    legsOf(t).forEach(function (g) { if (!(g.nights > 0)) return; var c = roomClash(g.room, g.from, g.to, { stay: s.id, booking: s.booking }); if (c) clashFail(g.room, c); });
  }
  /* What already holds this room between `from` and `to`? (in-house stays and confirmed bookings) */
  function roomClash(roomNo, from, to, skip) {
    skip = skip || {};
    var hit = null;
    db.all('stays').some(function (x) { // a guest who shifts rooms holds each room only for its own nights
      if (x.status !== 'In house' || x.id === skip.stay) return false;
      var l = legsOf(x).filter(function (g) { return Number(g.room) === Number(roomNo) && g.nights > 0 && overlaps(g.from, g.to, from, to); })[0];
      if (l) hit = { kind: 'stay', guest: x.guest, from: l.from, to: l.to };
      return !!l;
    });
    if (hit) return hit;
    var bk = db.all('bookings').filter(function (b) { return b.status === 'Confirmed' && b.id !== skip.booking && roomList(b.rooms).indexOf(Number(roomNo)) >= 0 && overlaps(b.checkin, b.checkout, from, to); })[0];
    if (bk) return { kind: 'booking', guest: bk.guest, from: bk.checkin, to: bk.checkout, id: bk.id };
    return null;
  }
  function clashFail(roomNo, c) { var e = new Error('room_booked'); e.detail = { room: roomNo, guest: c.guest, from: c.from, to: c.to }; throw e; }
  function bookingPays(bid) { return db.all('payments').filter(function (p) { return p.booking === bid && !p.stay && p.method !== FROM_ADV && !p.voided; }); }
  /* ---- Discount (owner, 26 Dec 2026): a percentage or an amount in rupees, off the room price of the whole stay ---- */
  function discOf(x, gross) { var v = Number(x.discVal) || 0; if (x.comp || !(v > 0) || !(gross > 0)) return 0; return x.discKind === 'pct' ? Math.round(gross * Math.min(v, 100) / 100) : x.discKind === 'amt' ? Math.min(Math.round(v), gross) : 0; }
  function discText(x) { return x.discKind === 'pct' ? 'Discount (' + Number(x.discVal) + '%)' : 'Special discount'; }
  function discIn(req, cur) { // {discKind, discVal} typed by the desk, or what was there
    if (req.discKind == null) return { discKind: cur && cur.discKind || '', discVal: Number(cur && cur.discVal) || 0 };
    var k = String(req.discKind), v = k ? money(req.discVal) : 0;
    if (['', 'pct', 'amt'].indexOf(k) < 0 || isNaN(v) || v < 0 || (k === 'pct' && v > 100)) fail('bad_discount');
    return v > 0 ? { discKind: k, discVal: v } : { discKind: '', discVal: 0 };
  }
  function discSame(a, b) { return String(a.discKind || '') === String(b.discKind || '') && (Number(a.discVal) || 0) === (Number(b.discVal) || 0); }
  function discSay(d) { return d.discKind === 'pct' ? d.discVal + '%' : d.discKind === 'amt' ? '₹' + d.discVal : 'no discount'; }
  function recomputeBooking(b) {
    var nights = nightsBetween(b.checkin, b.checkout), rooms = Math.max(1, Number(b.roomsNeeded || 1));
    var sp = splitOf(b), perNight = sp ? sp.reduce(function (a, x) { return a + x.n * x.rate; }, 0) : rooms * Number(b.rate || 0);
    var gross = b.comp ? 0 : nights * perNight, disc = discOf(b, gross), total = gross - disc;
    if (sp) db.set('bookings', b, { rate: Math.round(perNight / sp.reduce(function (a, x) { return a + x.n; }, 0) * 100) / 100 }); // the average, for lists; the total uses each type's own rate
    var pays = bookingPays(b.id);
    var paid = pays.filter(function (p) { return Number(p.amount) > 0; }).reduce(function (a, p) { return a + Number(p.amount); }, 0);
    var refunded = -pays.filter(function (p) { return Number(p.amount) < 0; }).reduce(function (a, p) { return a + Number(p.amount); }, 0);
    db.set('bookings', b, { nights: nights, total: total, discount: disc, advanceDue: b.comp ? 0 : Number(b.advanceSet) > 0 ? Number(b.advanceSet) : Math.ceil(total * DESK_POLICY.advancePct / 100), advancePaid: paid, refunded: refunded });
  }
  function daysBefore(b) { return Math.round(dayNum(b.checkin) - dayNum(today())); }
  /* festival-month booking whose advance falls under the no-refund rule (advance recorded on or after festFrom) */
  function festNoRefund(b) { return deskFestDate(b.checkin, b.checkout) && String(b.confirmedAt || stamp()).slice(0, 10) >= DESK_POLICY.festFrom; }
  /* what the policy gives back if this booking is cancelled today */
  function askDays(b) { return b.cancelAsk ? Math.round(dayNum(b.checkin) - dayNum(String(b.cancelAsk).slice(0, 10))) : daysBefore(b); } // the guest asked to cancel in the app: the policy counts from that day
  /* Paid in full = the same rule for the whole amount (owner, 26 Dec 2026: "we keep full money, no refund") */
  function policyRefundOf(b) {
    if (b.status !== 'Confirmed') return 0;
    var held = Number(b.advancePaid || 0) - Number(b.refunded || 0);
    if (!festNoRefund(b) && askDays(b) >= DESK_POLICY.freeCancelDays) return held;
    return 0;
  }
  /* 'full' = the whole room price is received, 'half' = the 50% advance, 'part' = less than that */
  function paidKind(b) { var h = heldOf(b), t = Number(b.total || 0); return b.comp || !(h > 0) || !(t > 0) ? '' : h >= t - 1 ? 'full' : h >= Math.floor(t / 2) ? 'half' : 'part'; }
  /* who closed the booking and why (owner, 26 Dec 2026): can be corrected later, and the invoice and messages follow it */
  var CLOSE_KINDS = { guest: 'Guest cancelled', noshow: 'Guest did not come', house: 'We cancelled (guest house)', nopay: 'Advance not received' };
  function closeKindOf(b) { return b.status === 'No-show' ? 'noshow' : b.status !== 'Cancelled' ? '' : b.closeKind || (b.confirmedAt || Number(b.advancePaid || 0) > 0 ? 'guest' : 'nopay'); }
  function heldOf(b) { return Math.max(0, Number(b.advancePaid || 0) - Number(b.refunded || 0)); }
  function closeText(b, kind, why) {
    var held = heldOf(b), back = Number(b.refunded || 0), n = Math.round(dayNum(b.checkin) - dayNum(String(b.closedAt || today()).slice(0, 10)));
    return text(CLOSE_KINDS[kind] + (why ? ' · ' + why : '') + (kind !== 'noshow' && b.confirmedAt ? ' · ' + n + ' days before check-in' : '') + (back > 0 ? ' · refunded ₹' + back : '') +
      (held > 0 ? (kind === 'house' ? ' · ₹' + held + ' still to refund' : ' · ₹' + held + ' kept (policy)') : ''), 300);
  }
  function closeLogAdd(b, line) { return ((b.closeLog ? b.closeLog + ' ¦ ' : '') + stamp() + ' · ' + text(line, 400)).slice(-3000); }
  function bookingView(b, me) {
    var mgr = isMgr(me);
    var v = { id: b.id, status: b.status, source: b.source, guest: mgr ? b.guest : String(b.guest || '').split(/\s+/)[0], guests: b.guests, roomsNeeded: b.roomsNeeded,
      roomType: b.roomType, rooms: roomList(b.rooms), checkin: b.checkin, checkout: b.checkout, nights: b.nights, created: b.created, createdBy: b.createdBy,
      confirmedBy: b.confirmedBy, confirmedAt: b.confirmedAt, closedBy: b.closedBy, closedAt: b.closedAt, closeNote: b.closeNote, daysBefore: askDays(b), waOk: b.waOk === 'Yes', comp: b.comp || '', compRef: b.compRef || '' };
    if (mgr) {
      v.phone = b.phone; v.email = b.email; v.rate = b.rate; v.rateNote = b.rateNote || ''; v.rateAuto = bookingAuto(b); v.total = b.total; v.advanceDue = b.advanceDue; v.advanceSet = Number(b.advanceSet) > 0; v.advancePaid = b.advancePaid; v.paidKind = b.status === 'Confirmed' || b.status === 'Checked in' ? paidKind(b) : ''; v.refunded = b.refunded; v.notes = b.notes;
      v.payments = bookingPays(b.id).map(function (p) { return { id: p.id, at: p.at, amount: p.amount, method: p.method, ref: p.ref, note: p.note, by: p.by }; }).reverse();
      if (b.status === 'Checked in') { var bu = checkinUndoList(b, true); v.undoIn = checkinUndoBlock(bu) || 'ok'; v.undoInRooms = bu.list.map(function (x) { return Number(x.room); }).sort(function (a, c) { return a - c; }); }
      if (stmtFor(b) && stmtKey(b)) v.stmtUrl = DESK_STMT_URL + stmtKey(b);
      v.stmt = stmtFor(b);
      v.closeKind = closeKindOf(b); v.closeWhy = b.closeWhy || ''; v.closeLog = String(b.closeLog || '').split(' ¦ ').filter(Boolean); v.wasConfirmed = !!b.confirmedAt; v.canReopen = (b.status === 'Cancelled' || b.status === 'No-show') && String(b.checkout) > today();
      v.split = splitOf(b); v.rates = ratesOf(b); v.discKind = b.discKind || ''; v.discVal = Number(b.discVal) || 0; v.discount = Number(b.discount) || 0; v.discText = v.discount ? discText(b) : '';
      v.merged = b.merged || ''; if (b.status === 'Pending' || b.status === 'Confirmed') { var sm = sameAs(b, b.id, String(b.notSame || '')); if (sm.length) v.same = sm; }
      if (b.cancelAsk && (b.status === 'Pending' || b.status === 'Confirmed')) { v.cancelAsk = b.cancelAsk; v.cancelWhy = b.cancelWhy || ''; }
      if (b.payRef && b.status === 'Pending') v.said = { ref: b.payRef, amount: Number(b.payAmt || 0), method: b.payHow || 'UPI', at: b.payAt, full: b.payFull === 'Yes', used: refUsed(b.payRef, b.id) };
      v.refundable = policyRefundOf(b); v.fest = deskFestDate(b.checkin, b.checkout); v.festNoRefund = festNoRefund(b); v.festOld = v.fest && !v.festNoRefund && b.status === 'Confirmed';
    }
    return v;
  }
  /* ---- Who can see what (owner, 8 Dec 2026): the Owner chooses, per role, which pages and details each role gets. ---- */
  var PERM_AREAS = ['today', 'rooms', 'guest', 'guestphone', 'inroom', 'checkin', 'calendar', 'bookings', 'bills', 'whatsapp', 'regs', 'photos', 'idcopy',
    'money', 'approve', 'expenses', 'commission', 'reports', 'housekeeping', 'add', 'stock', 'laundry', 'attendance', 'employees', 'changelog', 'admin'];
  var DESK_AREAS = ['today', 'rooms', 'guest', 'guestphone', 'inroom', 'checkin', 'calendar', 'bookings', 'bills', 'whatsapp', 'regs', 'photos', 'idcopy', 'money', 'expenses', 'commission', 'housekeeping', 'add', 'stock', 'laundry'];
  var PERM_DEFAULT = { // how the app worked before the switches existed
    Director: PERM_AREAS.filter(function (a) { return a !== 'employees'; }),
    Manager: DESK_AREAS.concat(['approve', 'admin']),
    Receptionist: DESK_AREAS.slice(),
    Staff: ['rooms', 'guest', 'inroom', 'calendar', 'housekeeping', 'add', 'stock', 'laundry'],
    Laundry: ['laundry'] };
  var AREA_OF = {}; // actions that belong to one page: refused when the role does not have that page
  [['checkin', 'checkIn checkOut undoCheckin undoCheckout bookingCheckIn'], ['bookings', 'bookings booking confirmation bookingCreate bookingUpdate bookingConfirm bookingAdvance bookingPay bookingCancel bookingKeep bookingMerge bookingNotSame hold holdRelease bookingNoShow bookingRefund bookingCloseEdit bookingReopen'],
   ['calendar', 'calendar'], ['bills', 'bills bill billSolo billPdf billSchedule billSend billWhatsApp receipts receipt receiptForStay receiptSave receiptDelete'], ['whatsapp', 'waToSend waHandDone waKit waEnquiry waKitDone waKitSent waSeen waOut waSend waChats waChat waPhoto waDone waMark'],
   ['regs', 'registrations'], ['idcopy', 'idStays idList idGet idSave idRemove idMove'], ['expenses', 'expenses expenseSave expenseRemove expenseGst expensePhoto'], ['commission', 'commissions commissionSave commissionRemove'],
   ['reports', 'report caReport'], ['housekeeping', 'housekeeping serviceDone serviceUndo'], ['add', 'charge'], ['stock', 'stock'],
   ['attendance', 'attendance live attendanceExit attendanceWifi'], ['employees', 'employees employee employeeSave employeeRemove empWebSet empDocSave empDocGet empDocRemove payrollMonth payrollSave payslipSign empPay payrollReopen payslipData'],
   ['changelog', 'changeLog'], ['admin', 'siteStats siteHistory'], ['approve', 'requestDecide']].forEach(function (x) { x[1].split(' ').forEach(function (k) { AREA_OF[k] = x[0]; }); });
  function permOf(role) {
    if (role === 'Owner') return PERM_AREAS.slice();
    var raw = ''; try { raw = cfgGet('perm:' + role); } catch (e) {}
    if (raw) try { var a = JSON.parse(raw); if (Array.isArray(a)) return a.filter(function (k) { return PERM_AREAS.indexOf(k) >= 0; }); } catch (e) {}
    return (PERM_DEFAULT[role] || []).slice();
  }
  function perms(me) {
    if (me._perm) return me._perm;
    var out = []; (me.roles || [me.role]).forEach(function (r) { permOf(r).forEach(function (a) { if (out.indexOf(a) < 0) out.push(a); }); });
    me._perm = out; return out;
  }
  function can(me, area) { return me.role === 'Owner' || perms(me).indexOf(area) >= 0; }
  function needArea(me, area) { if (!can(me, area)) fail('not_allowed'); }
  function isMgr(me) { return can(me, 'money'); } // sees prices and money
  function needMgr(me) { if (!isMgr(me) && !(AREA_OF[curAction] && can(me, AREA_OF[curAction]))) fail('not_allowed'); }
  function canApprove(me) { return can(me, 'approve'); }
  function needApprover(me) { if (!canApprove(me)) fail('not_allowed'); }
  function who(me, req) { return req && req._for ? me.name + ' (approved for ' + req._for + ')' : me.name; }
  /* Receptionists cannot change money that is already recorded: the change becomes a request a Manager or the Owner approves. */
  function gate(me, type, req, summary) {
    if (me.role !== 'Receptionist') return null;
    var reason = text(req.reason, 200);
    if (!reason) fail('reason_required');
    var payload = {};
    Object.keys(req).forEach(function (k) { if (k !== 'token' && k !== 'action' && k.charAt(0) !== '_') payload[k] = req[k]; });
    var r = db.add('requests', { id: id('R'), at: stamp(), by: me.name, type: type, summary: text(summary, 300), reason: reason, status: 'Pending',
      decidedBy: '', decidedAt: '', decisionNote: '', payload: JSON.stringify(payload) });
    return { requested: true, request: { id: r.id, summary: r.summary } };
  }
  function needOwner(me) { if (me.role !== 'Owner') fail('not_allowed'); }

  /* ---- sessions ---- */
  function auth(req) {
    var t = String(req.token || '');
    if (!t) fail('not_logged_in');
    var s = find('sessions', 'token', t);
    if (!s) fail('not_logged_in');
    if (s.expires < stamp()) fail('session_expired');
    var person = find('staff', 'name', s.name);
    if (!person || !yes(person.active) || person.role !== s.role) fail('not_logged_in');
    applyLists();
    var me = { name: s.name, role: s.role, roles: [s.role] };
    if (person.role2 && person.role2 !== person.role && ROLES.indexOf(person.role2) >= 0) { // two roles: one at a time, switched in the app (owner, 8 Dec 2026)
      var two = [person.role, person.role2].sort(function (a, b) { return ROLES.indexOf(a) - ROLES.indexOf(b); });
      me.role = two.indexOf(s.as) >= 0 ? s.as : two[0]; me.roles = [me.role]; me.two = two; Object.defineProperty(me, '_sess', { value: s, enumerable: false });
    }
    if (curAction && AREA_OF[curAction] && !can(me, AREA_OF[curAction])) fail('not_allowed');
    if (me.role === 'Laundry' && curAction && LAUNDRY_OK.indexOf(curAction) < 0) fail('not_allowed');
    if (!req._noSeen) seen(me, t);
    return me;
  }

  /* ---- stock ---- */
  function moveStock(it, change, reason, roomNo, by) {
    if (!yes(it.track) || !change) return;
    var left = Number(it.stock || 0) + change;
    db.set('items', it, { stock: left });
    db.add('stocklog', { at: stamp(), item: it.item, change: change, left: left, reason: reason, room: roomNo || '', by: by });
  }

  /* every room gets free water at check-in: take it out of stock (no charge) */
  /* Free water at check-in: shown on the room's item list as free (not on the guest's bill) and taken from stock. */
  function freeWater(roomNo, by, sid) {
    if (!(DESK_FREE_WATER > 0)) return;
    var it = find('items', 'item', 'Water bottle');
    if (sid) db.add('charges', { id: id('C'), at: stamp(), stay: sid, room: roomNo, item: 'Water bottle', qty: DESK_FREE_WATER, price: 0, total: 0, free: 'Yes', note: 'Check-in', by: by, removed: '' });
    if (it && yes(it.track)) moveStock(it, -DESK_FREE_WATER, 'Free at check-in (' + DESK_FREE_WATER + ' per room)', roomNo, by);
  }
  /* Free welcome kit: staff choose Morning kit or Dental kit (or none) at check-in or later. One free line on the room, taken from stock. */
  var KITS = { 'Morning kit': ['Morning kit (free)', 'Morning kit'], 'Dental kit': ['Dental kit'] };
  function kitCharges(sid) { return chargesOf(sid).filter(function (c) { return c.note === 'Welcome kit'; }); }
  function giveKit(s, kind, qty, by) {
    if (kind && !KITS[kind]) fail('no_item');
    /* Morning kit: 1 per room unless staff choose more; Dental kit: one per guest */
    qty = Math.round(Number(qty) || (kind === 'Morning kit' ? 1 : Number(s.guests)) || 1); if (!(qty >= 1 && qty <= 20)) fail('bad_qty');
    kitCharges(s.id).forEach(function (c) {
      db.set('charges', c, { removed: 'Kit changed by ' + by + ' ' + stamp() });
      var it0 = find('items', 'item', c.item); if (it0) moveStock(it0, Number(c.qty), 'Kit changed', s.room, by);
    });
    if (!kind) return;
    var it = null; KITS[kind].some(function (n) { it = find('items', 'item', n); return it; });
    db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: s.room, item: it ? it.item : kind, qty: qty, price: 0, total: 0, free: 'Yes', note: 'Welcome kit', by: by, removed: '' });
    if (it) moveStock(it, -qty, 'Free welcome kit', s.room, by);
  }
  function hkCheck(list, got) {
    got = got || {}; var out = [];
    list.forEach(function (l) {
      var v = got[l[0]];
      if (l[2]) {
        if (l[2].indexOf(v) < 0) fail('hk_checklist');
        var n = l[3] && v === DESK_HK_FRESH ? linenCounts(got['linen_' + l[0]]) : null;
        var o2 = n && got['out_' + l[0]] ? linenCounts(got['out_' + l[0]]) : null;
        out.push(l[1] + ': ' + v.toLowerCase() + (n ? ' (in: ' + (linenText(n) || 'none') + (got['src_' + l[0]] === 'reuse' ? ' from reuse' : '') + '; out: ' + (linenText(o2 || n) || 'none') + (got['dest_' + l[0]] === 'reuse' ? ' kept for reuse' : ' to wash') + ')' : ''));
      } else { if (v !== true) fail('hk_checklist'); out.push(l[1]); }
    });
    return out;
  }
  /* linen changed by housekeeping: fresh ones from the clean store into the room, the used ones out to "used, waiting for laundry" */
  /* Linen changed by housekeeping on a checklist line: "fresh in" pieces come from the clean store (or from reuse), the "used out" pieces
     (can be fewer: a guest kept one towel) go to the wash or are kept for reuse. Pillows / blankets / mattresses always go back to the store. */
  function hkLinen(list, got, roomNo, by) {
    got = got || {};
    list.forEach(function (l) {
      if (!l[3] || got[l[0]] !== DESK_HK_FRESH) return;
      var fin = linenCounts(got['linen_' + l[0]]), fout = got['out_' + l[0]] ? linenCounts(got['out_' + l[0]]) : fin;
      var src = got['src_' + l[0]] === 'reuse' ? 'reuse' : 'store', dest = got['dest_' + l[0]] === 'reuse' ? 'reuse' : 'wash';
      Object.keys(fin).forEach(function (k) {
        var it = linenItem(k); if (!it) return;
        var fromReuse = src === 'reuse' && it.wash !== 'No' ? Math.min(fin[k], Number(it.reuse || 0)) : 0;
        if (fromReuse) linenMove(it, fromReuse, 'reuse', 'rooms', 'Put in the room (from reuse)', roomNo, by);
        if (fin[k] - fromReuse) linenMove(it, fin[k] - fromReuse, 'store', 'rooms', 'Fresh put in the room', roomNo, by);
      });
      Object.keys(fout).forEach(function (k) {
        var it = linenItem(k); if (!it) return; var pl = backPlace(it, dest);
        linenMove(it, fout[k], 'rooms', pl, 'Used one taken out of the room' + (pl === 'reuse' ? ' · kept for reuse' : pl === 'dirty' ? ' · to wash' : ' · back to the store'), roomNo, by);
      });
    });
  }
  /* ---- daily housekeeping checklist ---- */
  function dailyFree() {
    var out = [];
    db.all('items').forEach(function (it) {
      if (!yes(it.active)) return;
      var raw = String(it.daily == null ? '' : it.daily).trim();
      var q = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : DESK_DAILY_FREE[it.item] || 0;
      if (q > 0) out.push({ item: it.item, qty: q });
    });
    return out;
  }
  function serviceDue(s) { return s && s.status === 'In house' && s.checkin < today() && s.checkout > today() &&
    !legsOf(s).some(function (g, i) { return i > 0 && g.from === today(); }); } // the day a guest shifts: the new room is fresh, the old one gets the check-out cleaning
  function serviceOf(sid, d) { return db.all('service').filter(function (x) { return x.stay === sid && x.date === (d || today()) && !x.undone; })[0] || null; }
  function serviceView(s) {
    if (!serviceDue(s)) return null;
    var x = serviceOf(s.id), day = nightsBetween(s.checkin, today()) + 1;
    return { due: true, day: day, of: Number(s.nights), items: dailyFree(), done: x ? { by: x.by, at: x.at, items: x.items } : null };
  }

  /* ---- bills ---- */
  function chargesOf(sid) { return db.all('charges').filter(function (c) { return c.stay === sid && !c.removed; }); }
  function paymentsOf(sid) { return db.all('payments').filter(function (p) { return p.stay === sid && !p.voided; }); }
  /* Extra mattress: charged per night (owner, 29 Dec 2026). qty = mattresses × nights, price = one mattress for one night.
     mats = how many mattresses; till 'Yes' = kept till check-out: when the stay gets longer or shorter its nights follow (off = nights of the stay without it). */
  var PER_NIGHT = 'Extra mattress';
  function matNights(c) { return Number(c.mats) > 0 ? Math.round(Number(c.qty) / Number(c.mats)) : 0; }
  function matIn(req, s) {
    var m = Math.round(Number(req.qty)), n = Math.round(Number(req.nights)), max = Math.max(1, Number(s.nights) || 1);
    if (!(m >= 1 && m <= 20)) fail('bad_qty');
    if (!(n >= 1)) fail('bad_nights'); if (n > max) fail('mat_nights');
    return { qty: m * n, mats: m, till: req.till ? 'Yes' : '', off: req.till ? max - n : '' };
  }
  function matFollow(s) {
    chargesOf(s.id).forEach(function (c) {
      if (c.till !== 'Yes' || !(Number(c.mats) > 0)) return;
      var q = Number(c.mats) * Math.max(1, Number(s.nights || 1) - Number(c.off || 0));
      if (q !== Number(c.qty)) db.set('charges', c, { qty: q, total: c.free === 'Yes' ? 0 : Number(c.price || 0) * q });
    });
  }
  function recompute(s) {
    matFollow(s);
    var extras = chargesOf(s.id).reduce(function (a, c) { return a + (c.free === 'Yes' ? 0 : Number(c.total || 0)); }, 0);
    var paid = paymentsOf(s.id).reduce(function (a, p) { return a + Number(p.amount || 0); }, 0);
    var roomTotal = s.comp ? 0 : legSum(s);
    var disc = discOf(s, roomTotal); roomTotal -= disc;
    if (s.comp) extras = 0;
    db.set('stays', s, { discount: disc, roomTotal: roomTotal, extras: extras, paid: paid, balance: roomTotal + extras - paid });
    archiveMark(s.id);
  }

  /* After a checked-out stay is corrected (rate, nights, items, payments): only a Manager or the Owner may do it,
     and the change flows into member points and the bill (which is re-made; the staff app saves a fresh PDF). */
  function lockedOut(me, s) { if (s.status === 'Checked out' && !canApprove(me)) fail('bill_locked'); }
  function afterChange(s, me, rt0) {
    if (s.status !== 'Checked out') return;
    var delta = null;
    if (hooks.onStayChange && Number(rt0) !== Number(s.roomTotal)) {
      try { delta = hooks.onStayChange({ id: s.id, phone: s.phone, room: s.room, nights: Number(s.nights), checkin: s.checkin, checkout: s.checkout, roomTotal: Number(s.roomTotal), before: Number(rt0) }); } catch (e) { delta = null; }
    }
    var row = billOfStay(s.id);
    if (!row) return;
    var old = JSON.parse(row.data), mem = old.member;
    if (mem && delta && delta.points) { mem.earned = Number(mem.earned || 0) + delta.points; if (delta.balance != null) mem.balance = delta.balance; }
    if (mem) mem.saved = legSaved(s);
    saveBill(s, me, mem, true);
    pdfClear(row.id); db.set('bills', row, { pdf: '' }); // the old PDF is out of date
  }

  function memberOf(phone) { if (!hooks.memberInfo || !phone) return null; try { return hooks.memberInfo(String(phone)); } catch (e) { return null; } }
  /* other guests' names: kept as one cell, "Name; Name; …" (never more names than people in the room, max 9) */
  function companionsIn(v, guests) {
    var list = (Array.isArray(v) ? v : String(v || '').split(/[;\n]/)).map(function (x) { return text(x, 80); }).filter(Boolean);
    return list.slice(0, Math.min(DESK_MAX_COMPANIONS, Math.max(0, Number(guests || 1) - 1))).join('; ');
  }
  function companionsOut(v) { return String(v || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean); }
  function stayView(s, me) {
    var mgr = isMgr(me);
    var v = { id: s.id, room: s.room, guest: s.guest, guests: s.guests, waOk: s.waOk === 'Yes', waOffers: s.waOffers === 'Yes', checkin: s.checkin, checkout: s.checkout, nights: s.nights, status: s.status,
      leavesToday: s.status === 'In house' && s.checkout <= today(), inBy: s.inBy, inAt: s.inAt, outBy: s.outBy, outAt: s.outAt };
    v.charges = chargesOf(s.id).map(function (c) {
      var o = { id: c.id, at: c.at, item: c.item, qty: c.qty, free: c.free === 'Yes', note: c.note, by: c.by, auto: autoLate(c), deskEdit: deskEdit(c) };
      if (Number(c.mats) > 0) { o.mats = Number(c.mats); o.nights = matNights(c); o.till = c.till === 'Yes'; o.off = Number(c.off || 0); }
      if (mgr) { o.price = c.price; o.total = c.total; }
      return o;
    }).reverse();
    var kc = kitCharges(s.id)[0]; v.kit = kc ? { kind: /dental/i.test(kc.item) ? 'Dental kit' : 'Morning kit', qty: Number(kc.qty), by: kc.by } : null;
    if (s.comp) { v.comp = s.comp; v.compRef = s.compRef || ''; }
    v.service = serviceView(s);
    var lg = legsOf(s);
    if (lg.length > 1) {
      v.legs = lg.map(function (g) { var o = { room: g.room, type: (find('rooms', 'room', g.room) || {}).type || '', from: g.from, to: g.to, nights: g.nights, done: g.done, ext: g.ext }; if (mgr) o.rate = g.rate; return o; });
      var nx = s.status === 'In house' ? legNext(s) : null;
      if (nx) v.shift = { room: nx.room, on: nx.from, ext: nx.ext, due: nx.from <= today(), status: (find('rooms', 'room', nx.room) || {}).status || '' };
    }
    if (mgr) { v.bought = boughtOf(s.id).map(boughtView); v.buyDue = buyDue(s.id); }
    v.clothes = db.all('clothes').filter(function (x) { return x.stay === s.id && x.status !== 'Cancelled'; }).map(function (x) { return { id: x.id, tag: x.tag, status: x.status, clear: laundryClear(x), pieces: linenSum(jget(x.items, {})), total: mgr ? Number(x.total || 0) : 0, billed: !!clothBilled(x) }; });
    var mem = s.status === 'In house' ? memberOf(s.phone) : null;
    if (mem) v.member = { name: mem.name, tier: mem.tier, tierKey: mem.tierKey, discount: mem.discount, onsite: mem.onsite, email: mgr ? mem.email || '' : '' };
    if (mgr) {
      v.phone = s.phone; v.rate = s.rate; v.rateNote = s.rateNote; v.notes = s.notes; v.email = s.email || ''; v.companions = companionsOut(s.companions); v.gstin = s.gstin || ''; v.company = s.company || ''; v.address = s.address || ''; v.bill = s.bill || ''; v.title = s.title || '';
      v.discKind = s.discKind || ''; v.discVal = Number(s.discVal) || 0; v.discount = Number(s.discount) || 0; v.discText = v.discount ? discText(s) : '';
      v.roomTotal = s.roomTotal; v.extras = s.extras; v.paid = s.paid; v.balance = s.balance;
      v.payments = paymentsOf(s.id).map(function (p) { return { id: p.id, at: p.at, amount: p.amount, method: p.method, note: p.note, by: p.by, ref: p.ref }; }).reverse();
      v.booking = s.booking;
      v.billSolo = s.billSolo === 'Yes'; // one bill for all the guest's rooms, unless this room is switched to its own bill
      v.billWith = s.comp ? [] : db.all('stays').filter(function (x) { if (x.id === s.id || x.comp || x.billSolo === 'Yes') return false; var t = { id: s.id, status: s.status, booking: s.booking, phone: s.phone, checkin: s.checkin, checkout: s.checkout }; return sameParty(x, t); }).map(function (x) { return Number(x.room); }).sort(function (a, c) { return a - c; });
      if (s.status === 'Checked out') { var ub = undoBlock(s); v.undo = ub === 'undo_too_late' ? '' : ub || 'ok'; }
      if (s.status === 'In house') { var cu = checkinUndoList(s, false); v.undoIn = checkinUndoBlock(cu) || 'ok'; v.undoInRooms = cu.list.map(function (x) { return Number(x.room); }).sort(function (a, c) { return a - c; }); }
      v.ids = idCount(db.all('guestids').filter(function (x) { return x.stay === s.id && !x.removed; }));
      var ar = find('archive', 'stay', s.id); if (canApprove(me) && ar && ar.folder) v.drive = 'https://drive.google.com/drive/folders/' + ar.folder;
      v.advancePays = s.booking ? bookingPays(s.booking).filter(function (p) { return Number(p.amount) > 0; }).map(function (p) { return { id: p.id, at: p.at, amount: p.amount, method: p.method, ref: p.ref, note: 'Advance · booking ' + s.booking }; }) : [];
    } else {
      v.guest = String(s.guest || '').split(/\s+/)[0];
    }
    if (me.role !== 'Owner') { // Who can see what
      if (!can(me, 'guest')) v.guest = '';
      if (!can(me, 'guestphone')) { delete v.phone; delete v.email; delete v.companions; if (v.member) v.member.email = ''; }
      if (!can(me, 'inroom')) { v.charges = []; v.kit = null; }
    }
    return v;
  }

  /* ---- GST bills ---- */
  function fyOf(ymd) { var y = +ymd.slice(0, 4), m = +ymd.slice(5, 7), a = m >= 4 ? y : y - 1; return String(a).slice(2) + '-' + String(a + 1).slice(2); }
  function newBillNo() {
    var pre = DESK_BILL_PREFIX + '/' + fyOf(today()) + '/', n = Number(cfgGet('billMax ' + pre)) || 0; // highest number already moved to the archive
    db.all('bills').forEach(function (b) { if (String(b.no).indexOf(pre) === 0) n = Math.max(n, Number(String(b.no).slice(pre.length)) || 0); });
    var x = String(n + 1); while (x.length < 4) x = '0' + x;
    return pre + x;
  }
  function newBillId() {
    if (hooks.newId) return hooks.newId();
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', o = '';
    for (var i = 0; i < 22; i++) o += a.charAt(Math.floor(Math.random() * a.length));
    return o;
  }
  function itemMeta(name) {
    var it = find('items', 'item', name), f = DESK_HSN[name] || DESK_HSN._default;
    return { hsn: (it && String(it.hsn || '').trim()) || f[0], gst: it && it.gst !== '' && it.gst != null && Number(it.gst) > 0 ? Number(it.gst) : f[1], unit: f[2], label: f[3] || name };
  }
  function billOfStay(sid) { var a = db.all('bills').filter(function (b) { return b.stay === sid || (b.stays && (',' + b.stays + ',').indexOf(',' + sid + ',') >= 0); }); return a[a.length - 1] || (db.findOld ? db.findOld('bills', sid, 'stay') : null); }
  /* ---- One bill for a guest who takes several rooms and pays for all of them ----
     Rooms are billed together when they came from the same booking, or were taken under the same phone number for overlapping dates.
     The front desk can switch a room to "separate bill" while the guest is in house (billSolo). Free stays are never part of it. */
  function sameParty(a, b) {
    if (a.id === b.id) return true;
    if (a.comp || b.comp || a.billSolo === 'Yes' || b.billSolo === 'Yes') return false;
    var ok = function (x) { return x.status === 'In house' || x.status === 'Checked out'; };
    if (!ok(a) || !ok(b)) return false;
    if (a.booking && a.booking === b.booking) return true;
    var pa = String(a.phone || ''), pb = String(b.phone || '');
    return !!pa && pa === pb && String(a.checkin) < String(b.checkout) && String(b.checkin) < String(a.checkout);
  }
  function partyOf(s) { return db.all('stays').filter(function (x) { return sameParty(x, s); }).sort(function (a, b) { return Number(a.room) - Number(b.room); }); }
  /* the stays that go on one invoice with s right now: s itself + the party's rooms already checked out that are not on another invoice */
  function billStays(s, row) {
    return partyOf(s).filter(function (x) {
      if (x.id === s.id) return true;
      if (x.status !== 'Checked out') return false;
      var xr = billOfStay(x.id); return !xr || (row && xr.id === row.id);
    });
  }
  function prettyPhone(p) { p = String(p || ''); return p.length === 10 ? '+91 ' + p.slice(0, 5) + ' ' + p.slice(5) : p ? '+' + p : p; }
  /* Everything printed on the bill, frozen at the time it is made. */
  function billData(s, me, old) {
    var nights = Number(s.nights || 0), discounts = [], gross = 0, all = legsOf(s), legs = all.filter(function (g) { return g.nights > 0; });
    if (!legs.length) legs = [{ room: Number(s.room), from: s.checkin, to: s.checkout, rate: Number(s.rate || 0), nights: nights }];
    var shifted = legs.length > 1, mem = memberOf(s.phone);
    legs.forEach(function (g) { // a guest who shifted rooms: every room with its own nights and price
      var r = find('rooms', 'room', g.room) || {}, rate = g.rate;
      g.r = r;
      /* usual price = the dated room price for the nights of this stay (offer price in offer months) */
      var usual = Number(r.rate || 0);
      if (r.type && isYmd(String(g.from || '')) && g.nights > 0) { var ut = 0; for (var ni = 0; ni < g.nights; ni++) ut += deskRateOn(r.type, addDays(String(g.from), ni)); usual = Math.round(ut / g.nights); }
      g.tariff = usual > rate ? usual : rate; gross += rate * g.nights;
      if (usual > rate) {
        var pct = Math.round((usual - rate) / usual * 100), note = String(s.rateNote || '');
        var custom = note && !/^Booking /.test(note) && !/member rate/i.test(note);
        var label = mem && Number(mem.discount) === pct && !custom ? mem.tier + ' member discount (' + pct + '%)' : custom ? note + ' (' + pct + '%)' : 'Discount (' + pct + '%)';
        discounts.push({ label: label, note: (shifted ? 'Room ' + g.room + ' · ' : '') + 'On room tariff of ₹' + (usual * g.nights).toLocaleString('en-IN'), amount: (usual - rate) * g.nights });
      }
    });
    var L0 = legs[0], r = L0.r || {}, tariff = L0.tariff == null ? L0.rate : L0.tariff, beds = function (x) { return (x.type || '') + (x.beds ? ' (' + x.beds + ')' : ''); };
    if (Number(s.discount) > 0) discounts.push({ label: discText(s), note: 'On the room price of ₹' + gross.toLocaleString('en-IN'), amount: Number(s.discount) });
    var items = [], byKey = {}, round = 0;
    chargesOf(s.id).forEach(function (c) {
      if (c.free === 'Yes' || !(Number(c.total) > 0)) return; // free things (like the 2 waters) are not printed
      if (Number(c.net) > 0) { // guest laundry: our price is before GST, GST is added, the bill is rounded to the rupee
        var lm = itemMeta('Laundry'), lg = Number(c.gst) || 0, lr = Math.round(Number(c.net) * (100 + lg)) / 100;
        items.push({ label: 'Laundry · code ' + String(c.note || '').split(':')[0], hsn: lm.hsn, gst: lg, unit: 'Job', qty: 1, rate: lr, net: Number(c.net), note: '₹' + Number(c.net).toLocaleString('en-IN') + ' + GST ' + lg + '%, see the laundry bill' });
        round = Math.round((round + Number(c.total) - lr) * 100) / 100; return;
      }
      var k = c.item + '|' + c.price + (Number(c.mats) > 0 ? '|n' : '');
      if (c.item === DESK_FINE_ITEM) k += '|' + c.id; // every fine on its own line, with its reason
      if (!byKey[k]) { var m = itemMeta(c.item); byKey[k] = { label: m.label, hsn: m.hsn, gst: m.gst, unit: m.unit, qty: 0, rate: Number(c.price) }; items.push(byKey[k]);
        if (c.item === DESK_FINE_ITEM) { byKey[k].fine = true; byKey[k].note = DESK_FINE_TEXT + (c.note ? ': ' + c.note : ''); } }
      byKey[k].qty += Number(c.qty || 0);
      if (Number(c.mats) > 0) { var bn = matNights(c); byKey[k].unit = 'Night' + (byKey[k].qty > 1 ? 's' : ''); byKey[k].note = (byKey[k].note ? byKey[k].note + ' + ' : '') + Number(c.mats) + (Number(c.mats) > 1 ? ' mattresses' : ' mattress') + ' × ' + bn + (bn > 1 ? ' nights' : ' night'); }
    });
    var payments = [], refunds = [];
    paymentsOf(s.id).forEach(function (p) {
      var amt = Number(p.amount || 0);
      if (amt < 0) { refunds.push({ date: p.at, method: p.method, ref: p.ref, amount: -amt }); return; }
      if (p.method === FROM_ADV) {
        var orig = bookingPays(s.booking).filter(function (x) { return Number(x.amount) > 0; });
        var sumOrig = orig.reduce(function (a, x) { return a + Number(x.amount); }, 0);
        if (orig.length && sumOrig === amt) orig.forEach(function (x) { payments.push({ date: x.at, label: 'Advance · booking ' + s.booking, method: x.method, ref: x.ref, amount: Number(x.amount) }); });
        else payments.push({ date: (orig[0] || p).at, label: 'Advance (share for this room) · booking ' + s.booking, method: orig[0] ? orig[0].method : 'Advance', ref: orig[0] ? orig[0].ref : '', amount: amt });
        return;
      }
      payments.push({ date: p.at, label: p.note || 'Payment received', method: p.method, ref: p.ref, amount: amt });
    });
    var D = { stay: s.id, no: old ? old.no : '', id: old ? old.id : '', date: old ? old.date : today(), booking: s.booking || '',
      guest: { name: s.guest, title: s.title || '', address: s.address || '', phone: prettyPhone(s.phone), email: s.email || '', gstin: s.gstin || '', company: s.company || '' },
      room: { no: L0.room, type: beds(r) }, checkin: s.checkin, checkout: s.checkout, inAt: s.inAt, outAt: s.outAt,
      nights: nights, guests: Number(s.guests || 1), tariff: tariff, discounts: discounts, items: items, payments: payments, refunds: refunds, roundOff: round, bought: boughtOf(s.id).map(boughtLine), laundry: clothLinks(s.id),
      member: old ? old.member : null, staff: s.outBy || (me && me.name) || '' };
    if (shifted) {
      D.shift = true;
      D.rooms = legs.map(function (g, i) { return { stay: s.id, no: g.room, type: beds(g.r), checkin: g.from, checkout: g.to, inAt: s.inAt, outAt: s.outAt, nights: g.nights, guests: Number(s.guests || 1), tariff: g.tariff, shiftFrom: i ? legs[i - 1].room : '' }; });
      D.room = roomsLine(D.rooms);
      D.tariff = nights ? Math.round(D.rooms.reduce(function (a, x) { return a + x.tariff * x.nights; }, 0) / nights) : 0;
    }
    return D;
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function roomsLine(rooms) { return { no: uniq(rooms.map(function (x) { return x.no; })).join(', '), type: uniq(rooms.map(function (x) { return x.type; })).join(' / ') }; }
  /* Several rooms on one invoice: every room on its own line, extras marked with their room, payments together. */
  function groupBillData(list, lead, me, old) {
    if (list.length < 2) return billData(list[0], me, old);
    var parts = list.map(function (x) { return billData(x, me, null); }), L = billData(lead, me, old), d = L;
    var pick = function (k) { var v = L.guest[k]; for (var i = 0; !v && i < parts.length; i++) v = parts[i].guest[k]; return v || ''; };
    ['address', 'phone', 'email', 'gstin', 'company'].forEach(function (k) { d.guest[k] = pick(k); });
    d.shift = parts.some(function (p) { return p.shift; });
    d.rooms = []; parts.forEach(function (p) { d.rooms = d.rooms.concat(p.rooms || [{ stay: p.stay, no: p.room.no, type: p.room.type, checkin: p.checkin, checkout: p.checkout, inAt: p.inAt, outAt: p.outAt, nights: p.nights, guests: p.guests, tariff: p.tariff }]); });
    d.room = roomsLine(d.rooms);
    var mn = function (k) { return d.rooms.map(function (x) { return String(x[k] || ''); }).filter(Boolean).sort()[0] || ''; }, mx = function (k) { return d.rooms.map(function (x) { return String(x[k] || ''); }).sort().pop() || ''; };
    d.checkin = mn('checkin'); d.checkout = mx('checkout'); d.inAt = mn('inAt'); d.outAt = mx('outAt');
    d.guests = parts.reduce(function (a, x) { return a + Number(x.guests || 0); }, 0);
    var nts = d.rooms.reduce(function (a, x) { return a + Number(x.nights || 0); }, 0), gross = d.rooms.reduce(function (a, x) { return a + x.tariff * x.nights; }, 0);
    d.nights = Math.max.apply(null, parts.map(function (x) { return Number(x.nights || 0); })); d.tariff = nts ? Math.round(gross / nts) : 0; // per-room figures are in d.rooms
    d.discounts = []; d.items = []; d.payments = []; d.refunds = []; d.roundOff = 0; d.bought = []; d.laundry = [];
    var adv = {}, advOrder = [];
    list.forEach(function (x, i) {
      var p = parts[i], where = (p.shift ? 'Rooms ' : 'Room ') + p.room.no;
      p.discounts.forEach(function (y) { if (!/^Room \d/.test(y.note || '')) y.note = where + (y.note ? ' · ' + y.note : ''); d.discounts.push(y); });
      p.items.forEach(function (y) { y.where = 'In ' + where; d.items.push(y); });
      d.roundOff = Math.round((d.roundOff + p.roundOff) * 100) / 100; d.bought = d.bought.concat(p.bought); d.laundry = d.laundry.concat(p.laundry);
      p.refunds.forEach(function (y) { d.refunds.push(y); });
      paymentsOf(x.id).forEach(function (pm) {
        var amt = Number(pm.amount || 0); if (amt < 0) return;
        if (pm.method === FROM_ADV) { if (!adv[x.booking]) { adv[x.booking] = 0; advOrder.push(x.booking); } adv[x.booking] += amt; return; }
        d.payments.push({ date: pm.at, label: (pm.note || 'Payment received') + ' · ' + where, method: pm.method, ref: pm.ref, amount: amt });
      });
    });
    var advs = [];
    advOrder.forEach(function (bk) { // the booking's advance: shown once for all the rooms
      var orig = bookingPays(bk).filter(function (y) { return Number(y.amount) > 0; }), sum = orig.reduce(function (a, y) { return a + Number(y.amount); }, 0);
      if (orig.length && sum === adv[bk]) orig.forEach(function (y) { advs.push({ date: y.at, label: 'Advance · booking ' + bk, method: y.method, ref: y.ref, amount: Number(y.amount) }); });
      else advs.push({ date: (orig[0] || {}).at || d.inAt, label: 'Advance (share for these rooms) · booking ' + bk, method: orig[0] ? orig[0].method : 'Advance', ref: orig[0] ? orig[0].ref : '', amount: adv[bk] });
    });
    d.payments = advs.concat(d.payments).sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : String(a.date) > String(b.date) ? 1 : 0; });
    return d;
  }
  function billTotal(d) {
    var t = d.rooms && d.rooms.length ? d.rooms.reduce(function (a, x) { return a + x.tariff * x.nights; }, 0) : d.tariff * d.nights;
    d.discounts.forEach(function (x) { t -= x.amount; });
    d.items.forEach(function (x) { t += x.qty * x.rate; }); t = Math.round((t + Number(d.roundOff || 0)) * 100) / 100;
    return t;
  }
  function plusHours(st, h) { // 'yyyy-MM-dd HH:mm' + hours (plain clock arithmetic, India time)
    var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(st)); if (!m) return stamp();
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + h * 3600000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }
  function saveBill(s, me, member, edited) {
    var row = billOfStay(s.id), joined = false;
    if (!row) { // another room of the same guest already has the invoice: this room goes on it
      partyOf(s).some(function (x) { var xr = x.id !== s.id && x.status === 'Checked out' ? billOfStay(x.id) : null; if (xr) { row = xr; joined = true; } return !!xr; });
    }
    var old = row ? JSON.parse(row.data) : null;
    var list = billStays(s, row), lead = list.filter(function (x) { return row && x.id === row.stay; })[0] || list[0];
    if (list.length > 1) ['email', 'gstin', 'company', 'address'].forEach(function (k) { if (!lead[k] && s[k]) { var o = {}; o[k] = s[k]; db.set('stays', lead, o); } }); // billing details given at any room's check-out
    var d = groupBillData(list, lead, me, old);
    if (member) { // points for every room add up on the one bill
      if (joined && old && old.member) { member.earned = member.earned == null ? old.member.earned : Number(member.earned || 0) + Number(old.member.earned || 0); if (member.saved || old.member.saved) member.saved = Number(member.saved || 0) + Number(old.member.saved || 0); }
      d.member = member;
    }
    var ids = list.map(function (x) { return x.id; }).join(','), rooms = list.length > 1 ? list.map(function (x) { return x.room; }).join(', ') : '';
    if (!row) {
      d.no = newBillNo(); d.id = newBillId();
      row = db.add('bills', { id: d.id, no: d.no, at: stamp(), stay: lead.id, stays: list.length > 1 ? ids : '', rooms: rooms, room: lead.room, guest: lead.guest, phone: lead.phone, email: lead.email || '', total: billTotal(d), by: me.name, sent: '', data: JSON.stringify(d),
        sendAt: plusHours(s.outAt || stamp(), DESK_BILL_DELAY_HOURS), status: lead.email ? 'Scheduled' : 'No email', pdf: '', edited: '', wa: !lead.phone ? 'No phone' : lead.waOk === 'Yes' ? 'Waiting' : 'No WhatsApp consent' });
    } else {
      var p = { stay: lead.id, stays: list.length > 1 ? ids : '', rooms: rooms, room: lead.room, guest: lead.guest, email: lead.email || '', total: billTotal(d), data: JSON.stringify(d) };
      if (edited) p.edited = stamp() + ' · ' + me.name;
      if (row.status === 'No email' && lead.email) { p.status = 'Scheduled'; if (row.sendAt < stamp()) p.sendAt = stamp(); }
      if (row.status === 'Scheduled' && !lead.email) p.status = 'No email';
      if (joined) { // one more room on the invoice: the earlier PDF is out of date, and the bill goes out again with every room on it
        pdfClear(row.id); p.pdf = ''; p.edited = stamp() + ' · ' + me.name + ' · Room ' + s.room + ' added';
        if (!/^(Stopped|On hold)/.test(String(row.status || ''))) { p.status = lead.email ? 'Scheduled' : 'No email'; p.sendAt = plusHours(stamp(), DESK_BILL_DELAY_HOURS); if (row.wa === 'Sent' || row.wa === 'Waiting') p.wa = lead.waOk === 'Yes' ? 'Waiting' : row.wa; }
      }
      db.set('bills', row, p);
    }
    list.forEach(function (x) { if (x.bill !== d.no) db.set('stays', x, { bill: d.no }); archiveMark(x.id); });
    d.url = DESK_BILL_URL + d.id;
    return { row: row, data: d };
  }
  /* Bills made the old way: the same guest's rooms each got their own invoice. Put them on ONE invoice (the oldest keeps its number),
     cancel the others (kept in the list as "Cancelled · now on invoice …", their links open the one bill) and get the bill ready to go out again.
     Looks at bills of the last 10 days; rooms marked "separate bill" and free stays are left alone. */
  function mergePartyBills(me) {
    var since = addDays(today(), -10), done = [], dead = function (b) { return /^(Cancelled|On hold)/.test(String(b.status || '')); };
    db.all('bills').filter(function (b) { return String(b.at).slice(0, 10) >= since; }).sort(function (a, b) { return String(a.at) < String(b.at) ? -1 : 1; }).forEach(function (row) {
      if (dead(row) || !row.stay) return;
      var lead = find('stays', 'id', row.stay); if (!lead || lead.status !== 'Checked out') return;
      var took = [], mem = (JSON.parse(row.data) || {}).member || null;
      partyOf(lead).forEach(function (x) {
        if (x.id === lead.id || x.status !== 'Checked out') return;
        var xr = billOfStay(x.id); if (!xr || xr.id === row.id || dead(xr) || String(xr.at).slice(0, 10) < since) return;
        var xd = JSON.parse(xr.data) || {};
        if (xd.member) { if (!mem) mem = xd.member; else { mem.earned = Number(mem.earned || 0) + Number(xd.member.earned || 0); if (xd.member.balance != null) mem.balance = Math.max(Number(mem.balance || 0), Number(xd.member.balance)); if (mem.saved || xd.member.saved) mem.saved = Number(mem.saved || 0) + Number(xd.member.saved || 0); } }
        xd.void = true; xd.mergedInto = row.no;
        pdfClear(xr.id);
        db.set('bills', xr, { status: 'Cancelled · now on invoice ' + row.no, wa: 'Cancelled', stay: '', stays: '', sendAt: '', total: 0, pdf: '', edited: stamp() + ' · ' + me.name + ' · put on one bill ' + row.no, data: JSON.stringify(xd) });
        took.push(xr.no);
      });
      if (!took.length) return;
      var b = saveBill(lead, me, mem, true), l2 = find('stays', 'id', b.row.stay) || lead;
      pdfClear(b.row.id);
      db.set('bills', b.row, { pdf: '', sent: '', status: l2.email ? 'Scheduled' : 'No email', sendAt: plusHours(stamp(), 1), wa: !l2.phone ? 'No phone' : l2.waOk === 'Yes' ? 'Waiting' : 'No WhatsApp consent',
        edited: stamp() + ' · ' + me.name + ' · one bill for rooms ' + b.row.rooms + ' (was also ' + took.join(', ') + ')' });
      done.push({ no: row.no, rooms: b.row.rooms, cancelled: took });
    });
    return done;
  }
  /* The PDF is made by the staff app (it looks exactly like the bill) and kept here until it is emailed. */
  var PDF_PART = 45000;
  function pdfParts(id) { return db.all('billpdfs').filter(function (x) { return x.bill === id && x.data; }).sort(function (a, b) { return a.part - b.part; }); }
  function pdfOf(id) { var p = pdfParts(id); return p.length ? p.map(function (x) { return x.data; }).join('') : null; }
  function pdfClear(id) { pdfParts(id).forEach(function (x) { db.set('billpdfs', x, { data: '' }); }); }
  function pdfOk(pdf) { return typeof pdf === 'string' && pdf.length > 100 && pdf.length < 9000000 && /^[A-Za-z0-9+\/=]+$/.test(pdf); }
  function pdfStore(b, pdf) {
    if (!pdfOk(pdf)) fail('bad_pdf');
    pdfClear(b.row.id);
    for (var i = 0, n = 0; i < pdf.length; i += PDF_PART, n++) db.add('billpdfs', { bill: b.row.id, part: n, data: pdf.slice(i, i + PDF_PART) });
    db.set('bills', b.row, { pdf: stamp() });
    archiveMark(b.row.stay);
  }
  function sendBill(b, to, pdf) {
    if (!hooks.sendBill) fail('email_unavailable');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) fail('invalid_email');
    if (pdf != null && !pdfOk(pdf)) fail('bad_pdf');
    hooks.sendBill(b.data, to, pdf || null);
    db.set('bills', b.row, { sent: stamp() + ' → ' + to, status: 'Sent' });
  }
  /* Emails every bill whose time has come. Runs on its own (timer) and also when the app is used. */
  /* ---- WhatsApp ---- */
  function waReady() { try { return !!(hooks.waReady && hooks.waReady()); } catch (e) { return false; } }
  /* WhatsApp rules: we only start a conversation with guests who agreed (ticked at check-in / booking), never after they said STOP,
     and only while the owner has automatic messages switched on (Settings). */
  function waAutoOn() { return cfgGet('waAuto') === 'on'; }
  function waBotOn() { return cfgGet('waBot') === 'on'; }
  var DESK_WA_DAY_MAX = 40; // safety: at most this many messages we start (templates) per day, and 2 per guest per day
  function waOptedOut(phone) { var c = find('wachats', 'phone', waPhone(phone)); return !!(c && c.optout); }
  function consent(v) { return v === true || v === 'Yes' ? 'Yes' : 'No'; }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || 'Guest'; }
  function dd(ymd) { var p = String(ymd || '').slice(0, 10).split('-'); return p.length < 3 ? '' : +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0]; }
  function rupees(n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); }
  /* the guest gets a chat in the WhatsApp screen as soon as we write to them (check-in, booking, bill), even if they never wrote first */
  function waEnsureChat(phone, name) {
    var ph = waPhone(phone); if (!ph || ph.length < 8) return null;
    var c = find('wachats', 'phone', ph);
    if (!c) c = db.add('wachats', { phone: ph, name: text(name, 60), first: stamp(), last: stamp(), lastIn: '', lastText: '', unread: 0, important: '', proof: '', proofType: '', proofAt: '', readBy: '', readAt: '' });
    else if (!c.name && name) db.set('wachats', c, { name: text(name, 60) });
    return c;
  }
  function waQueue(kind, phone, name, ref, at) {
    if (!phone || String(phone).length < 8) return;
    waEnsureChat(phone, name);
    if (db.all('wa').some(function (m) { return m.kind === kind && m.ref === ref && m.status !== 'Failed'; })) return; // once per stay / booking
    db.add('wa', { id: id('W'), at: stamp(), sendAt: at || stamp(), to: String(phone), name: name, kind: kind, ref: ref, status: 'Waiting', info: '' });
  }
  function welcomeMsgs(s) {
    if (!s.phone || s.waOk !== 'Yes') return;
    waQueue('welcome', s.phone, s.guest, s.id);
    if (s.waOffers === 'Yes' && firstVisit(s) && !memberOf(s.phone)) waQueue('membership', s.phone, s.guest, s.id, plusHours(stamp(), 0.05)); // first stay with us, not yet a member
  }
  function firstVisit(s) { return !db.all('stays').some(function (x) { return x.id !== s.id && x.status !== 'Reversed' && x.phone === s.phone && x.checkin <= s.checkin; }); }
  function waParams(m) {
    if (m.kind === 'welcome' || m.kind === 'membership') {
      var s = find('stays', 'id', m.ref); if (!s) throw new Error('stay_gone');
      return m.kind === 'welcome' ? [first(s.guest), String(s.room), dd(s.checkin), dd(s.checkout)] : [first(s.guest)]; // join link is the template's button
    }
    if (m.kind === 'booking') {
      var b = find('bookings', 'id', m.ref); if (!b) throw new Error('booking_gone');
      var rooms = String(b.rooms || '').split(',').filter(function (x) { return x.trim(); }).length || Number(b.roomsNeeded || 1);
      return [first(b.guest), b.id, String(rooms), dd(b.checkin), dd(b.checkout), rupees(Number(b.advancePaid || 0) - Number(b.refunded || 0))];
    }
    throw new Error('bad_kind');
  }
  /* Messages the owner / a manager sends by hand from the guest house WhatsApp (one tap in the staff app opens WhatsApp with the text ready).
     Same wording as the approved templates; links are written out because a typed message has no buttons and no PDF. */
  var DESK_WA_SITE = 'https://www.nikadiguesthouse.com';
  function sd(ymd) { return dd(ymd).replace(/ \d{4}$/, ''); } // 17 Nov (short, for WhatsApp)
  /* "Dear Mr. Das" / "Dear Mr./Mrs. Das": title from the check-in form when we have it, and the last name */
  function salute(name, title) {
    var parts = String(name || '').replace(/[^A-Za-z\u0900-\u0D7F .'-]/g, ' ').trim().split(/\s+/).filter(function (w) { return w && !/^(mr|mrs|ms|miss|dr|shri|sri|smt)\.?$/i.test(w); });
    var last = parts.length ? parts[parts.length - 1] : '';
    last = last ? last.charAt(0).toUpperCase() + last.slice(1) : '';
    var t = ['Mr.', 'Ms.', 'Mrs.', 'Dr.'].indexOf(String(title || '')) >= 0 ? title : 'Mr./Mrs.';
    return last ? 'Dear ' + t + ' ' + last : 'Dear Sir/Ma\'am';
  }
  /* WhatsApp links can turn some emoji into "?" (seen on WhatsApp for computers): keep only symbols that always show */
  function waSafe(t) {
    return String(t).replace(/\u2B50\uFE0F?/g, '★').replace(/\uD83D\uDECF\uFE0F?/g, '•').replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]\uFE0F?/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/ {2,}/g, ' ').replace(/ ([,.!:])/g, '$1').trim();
  }
  function waHandText(kind, p, link) {
    if (kind === 'welcome') return p[0] + ', Hare Krishna! Welcome to Nikadi Guest House!\nYour room is ' + p[1] + ', from ' + p[2] + ' to ' + p[3] + '. Check-out is by 9:00 AM.\nFor anything you need, just reply here or call +91 75011 01137.\n🌐 ' + DESK_WA_SITE;
    if (kind === 'membership') return p[0] + ', Hare Krishna! Thank you for choosing Nikadi Guest House.\nJoin the free Nikadi Membership and get 100 welcome points:\n⭐ Silver (on joining): 5% off every stay, 1 point per ₹100, birthday points\n⭐ Gold (15 nights in 2 years): 10% off, 1.5 points per ₹100, early check-in\n⭐ Platinum (40 nights in 2 years): 15% off, 2 points per ₹100, late check-out till 11 AM, free room upgrade, free dental kit\n⭐ Platinum Plus (100 nights, kept for 10 years): 20% off, 4 points per ₹100, late check-out till 12 noon, free extra mattress, festival booking priority\nJoin before you check out and this stay counts too. Join in one minute: ' + DESK_WA_SITE + '/app/?join=1';
    if (kind === 'booking') return p[0] + ', Hare Krishna! 🙏 It is our pleasure to confirm your reservation ' + p[1] + ' at Nikadi Guest House: ' + p[2] + ' room(s), ' + p[3] + ' to ' + p[4] + '. Advance received: ' + p[5] + '.\nCheck-in from 11:00 AM, check-out by 9:00 AM. ' + (p[6] || deskCancelLine('')) + (link ? '\n📄 Your booking confirmation with the advance receipt (view or save as PDF): ' + link : '') + '\n📍 How to reach us: Bhaktisiddhanta Saraswati Marg, opposite ISKCON Gate No. 4, Mayapur. Reception is on the first floor: enter at the left corner of the building and take the stairs up, near the Mahaprabhu photo. Google Maps: https://maps.google.com/?cid=4814848157732686064\nShould you need anything at all, we are only a call or WhatsApp away: +91 75011 01137.\nOur entire team eagerly awaits your arrival. Wishing you a serene journey and a truly blessed stay in Sri Dham Mayapur. – Team Nikadi';
    if (kind === 'bill') return p[0] + ', thank you so much for staying with us at Nikadi Guest House. Your bill ' + p[1] + ': total ' + p[2] + ' (incl. GST), ' + p[3] + '.\n🧾 See or download your bill: ' + link + '\nWe hope your time in Sri Dham Mayapur was peaceful and full of blessings, and we will be happy to welcome you again.\n⭐ Enjoyed your stay? A short Google review helps other devotees find us: https://g.page/r/CfDIGanjxtFCEAE/review';
    throw new Error('bad_kind');
  }
  function billParams(row) {
    var d = JSON.parse(row.data), B = typeof NikadiBill !== 'undefined' ? NikadiBill : null, c = B ? B.compute(d) : null;
    var total = c ? c.total : Number(row.total || 0), due = c ? c.due : 0;
    return [B ? B.greetName(d.guest) : first(d.guest.name), d.no + (d.rooms && d.rooms.length > 1 ? ' for rooms ' + d.room.no : ''), rupees(c ? c.grand : total) + (c && c.buy ? ', with ' + rupees(c.buy) + ' purchased for you' : ''), Math.abs(due) < 0.5 ? 'paid in full' : due > 0 ? 'balance due ' + rupees(due) : 'refund due ' + rupees(-due)];
  }
  function waHandList() {
    if (waAutoOn()) return [];
    var out = [];
    db.all('wa').forEach(function (m) {
      if (m.status !== 'Waiting' || waOptedOut(m.to)) return;
      try { out.push({ id: m.id, type: 'wa', kind: m.kind, name: m.name, phone: waPhone(m.to), at: m.at, ref: m.ref, text: waHandText(m.kind, waParams(m)) }); } catch (e) {}
    });
    db.all('bills').forEach(function (b) {
      if (b.wa !== 'Waiting' || /^(Stopped|On hold)/.test(String(b.status || '')) || !b.phone || waOptedOut(b.phone)) return;
      try { out.push({ id: b.id, type: 'bill', kind: 'bill', name: b.guest, phone: waPhone(b.phone), at: b.at, ref: b.no, text: waHandText('bill', billParams(b), DESK_BILL_URL + b.id) }); } catch (e) {}
    });
    return out.sort(function (a, b) { return String(a.at) < String(b.at) ? -1 : 1; });
  }
  /* ===== Ready WhatsApp messages (front desk sends them by hand, one tap each) =====
     Two folders: "Welcome & check-in" (arriving bookings + guests in house) and "Check-out, bill & review" (leaving today + left in the last 3 days).
     Every guest gets 4-5 messages written with their name; the app opens WhatsApp with the text ready. */
  var DESK_WA_REVIEW = 'https://g.page/r/CfDIGanjxtFCEAE/review', DESK_WA_MAPS = 'https://maps.google.com/?cid=4814848157732686064';
  function waKitMsgs(folder, o) {
    var n = o.first, out = [];
    function add(kind, label, text) { out.push({ kind: kind, label: label, text: text }); }
    if (folder === 'in') {
      if (o.booking) add('booking', 'Booking confirmed', waHandText('booking', [n, o.booking.id, String(o.rooms), dd(o.checkin), dd(o.checkout), rupees(o.advance), deskCancelLine(o.checkin, o.checkout)], confUrl(o.booking)));
      if (o.booking) add('reg', 'Registration form', n + ', Hare Krishna! Please fill our guest registration form before arrival, so check-in takes only a minute: ' + DESK_WA_SITE + '/#guest-registration');
      add('directions', 'How to reach us', n + ', Hare Krishna! Here is how to reach Nikadi Guest House:\n📍 Bhaktisiddhanta Saraswati Marg, opposite ISKCON Gate No. 4 (Namahatta Bhavan), Mayapur. Look for our lit NIKADI GUEST HOUSE sign.\nEnter at the left corner of the building, beside the picture of Sri Chaitanya Mahaprabhu, and take the stairs up to our first-floor reception.\nGoogle Maps: ' + DESK_WA_MAPS + '\nCall us any time: +91 75011 01137.');
      if (o.room) add('welcome', 'Welcome', waHandText('welcome', [n, String(o.room), dd(o.checkin), dd(o.checkout)]));
      if (o.room) add('care', 'Anything you need?', n + ', Hare Krishna! We hope you are comfortable in room ' + o.room + '.\nIf you need anything, like fresh towels, drinking water, an extra blanket or help with a car, just reply here or call reception on +91 75011 01137. We are happy to help.');
      if (!o.member) add('membership', 'Membership invite', waHandText('membership', [n]));
    } else {
      if (o.leaving) add('checkout', 'Check-out reminder', n + ', Hare Krishna! A gentle reminder from Nikadi Guest House: check-out is by 9:00 AM on ' + dd(o.checkout) + '.\nIf you would like a late check-out, please reply here and we will check if the room is available:\n' +
        DESK_LATE_OUT.map(function (x) { return 'Till ' + x.label + ': ' + rupees(x.price); }).join('\n') + '\nAfter 12 noon: full room price for one more day.\nIf you are still in the room after 9:30 AM, ' + rupees(DESK_LATE_OUT[0].price) + ' late check-out is added to your bill. Thank you!');
      if (o.bill) add('bill', 'Bill + review', waHandText('bill', [n].concat(o.bill.params.slice(1)), o.bill.link));
      if (o.bill) add('billonly', 'Bill only', n + ', your bill ' + o.bill.params[1] + ' from Nikadi Guest House: total ' + o.bill.params[2] + ' (incl. GST), ' + o.bill.params[3] + '.\n🧾 See or download it here: ' + o.bill.link + '\nThank you for staying with us 🙏');
      add('review', 'Thank you + Google review', n + ', Hare Krishna! Thank you so much for staying with us at Nikadi Guest House. It was a joy to have you.\n⭐ If you enjoyed your stay, a short Google review helps other devotees find us: ' + DESK_WA_REVIEW + '\nWhenever the Dham calls you back, we will be happy to welcome you again.');
      add('again', o.member ? 'Come again (member)' : 'Come again + membership', n + ', Hare Krishna! We hope you reached home safely.\nWhenever you come back to Sri Dham Mayapur, message us here for the best rate.' + (o.member ? ' As a Nikadi member you get your member discount and points on every stay.' : ' Join the free Nikadi Membership for 5–20% off every stay: ' + DESK_WA_SITE + '/app/?join=1') + '\nNikadi Guest House · +91 75011 01137');
    }
    return out;
  }
  /* Enquiries: rooms + prices for the guest's dates, the 50% advance and the "advance received" reply */
  var DESK_UPI = 'Vyapar.173921652511@hdfcbank', DESK_PAY_LINK = 'https://www.nikadiguesthouse.com/pay/'; /* each guest gets a personal link: ?b=<booking> or ?q=<dates and room>; the bare page shows no payment details (owner, 26 Dec 2026) */ /* page whose WhatsApp preview is the QR card picture */
  /* Payments go to Gourdham Enterprise (payment partner) until Nikadi's own company bank account is ready (owner, 28 Nov 2026). */
  var DESK_PAY_WHO = 'Gourdham Enterprise, payment partner of Nikadi Guest House';
  var DESK_BANK = 'Bank transfer: Gourdham Enterprise · A/c 50200005796177 (current) · IFSC HDFC0009856 · HDFC Bank, Mayapur';
  var DESK_UPI_URI = 'upi://pay?pa=Vyapar.173921652511@hdfcbank&pn=Default&mc=8999&tr=STQU173921652511&cu=INR'; // the exact code on HDFC's printed QR: do not edit
  var DESK_TYPE_INFO = { 'Deluxe Double': ['Deluxe Double', 'king bed, up to 2 adults'], 'Deluxe Twin': ['Deluxe Twin', '2 single beds, up to 2 adults'], 'Large Twin': ['Large Twin', '2 single beds, more space, up to 3 adults'] };
  function roomTypeKey(t) { t = String(t || ''); return /large/i.test(t) ? 'Large Twin' : /twin/i.test(t) ? 'Deluxe Twin' : /double|king/i.test(t) ? 'Deluxe Double' : ''; }
  /* ---- Tonight's late price ----
     After 6 pm, if 6 or more rooms are still empty for tonight, tonight's night (only) is quoted at 3,000 (Deluxe Double, Large Twin) and 2,500 (Deluxe Twin),
     on the website, in the staff app's availability and new bookings, and in WhatsApp quotes. Tomorrow night is the normal price again.
     Only while an offer price is running (not in the full-price season). Stays and bookings already made keep the price they were given. */
  var DEAL_AFTER = 18, DEAL_ROOMS = 6, DEAL_PRICE = { double: 3000, twin: 2500 }, dealMemo = null, dealBusy = false;
  function tonightDeal() {
    var t = today(), now = Date.now();
    if (dealMemo && dealMemo.day === t && dealMemo.pm === (ist().getUTCHours() >= DEAL_AFTER) && now - dealMemo.at < 15 * 60000) return dealMemo.deal; // the empty rooms are counted again every 15 minutes (and at 6 pm sharp)
    if (dealBusy) return null;
    var deal = null;
    if (ist().getUTCHours() >= DEAL_AFTER) {
      var offer = false; DESK_RATE_PERIODS.forEach(function (p) { if (t >= p.from && t <= p.to && p.double < 5000) offer = true; });
      if (offer) { dealBusy = true; try { var free = 0; api.availability({ _internal: true, checkin: t, checkout: addDays(t, 1) }).types.forEach(function (x) { free += Number(x.free) || 0; }); if (free >= DEAL_ROOMS) deal = { date: t, double: DEAL_PRICE.double, twin: DEAL_PRICE.twin }; } catch (e) { deal = null; } dealBusy = false; }
    }
    dealMemo = { day: t, at: now, pm: ist().getUTCHours() >= DEAL_AFTER, deal: deal }; return deal;
  }
  function rateNow(type, ymd) { var r = deskRateOn(type, ymd); if (ymd !== today()) return r; var d = tonightDeal(); return d ? Math.min(r, d[/large/i.test(String(type || '')) ? 'double' : /twin/i.test(String(type || '')) ? 'twin' : 'double']) : r; }
  /* ---------- Room types we really have · bookings with mixed room types · the member price, applied by itself ----------
     We have 7 Deluxe Double (king bed), 2 Deluxe Twin and 2 Large Twin rooms (counted from the Rooms list, so it stays right if rooms change).
     A booking for more rooms than one type has is stored as a mix, e.g. "2 Deluxe Twin + 3 Deluxe Double", and its rate per room per night
     is the average of those rooms. A guest whose phone number is a Nikadi member gets the member price without anyone tapping a button,
     unless the front desk agreed a special rate with them (a rate that is not the usual price is never touched). */
  var DESK_TYPE_ORDER = ['Deluxe Double', 'Deluxe Twin', 'Large Twin'];
  function typeCaps() { var c = { 'Deluxe Double': 0, 'Deluxe Twin': 0, 'Large Twin': 0 }; db.all('rooms').forEach(function (r) { var k = roomTypeKey(r.type) || 'Deluxe Double'; c[k]++; }); return c; }
  /* "2 Deluxe Twin + 3 Deluxe Double" or "Deluxe Twin" × n → one type per room ([] for "Any") */
  function typeList(roomType, n) {
    var t = String(roomType || ''), out = [], m, re = /(\d+)\s*(?:x|×)?\s*(Deluxe Double|Deluxe Twin|Large Twin)/gi;
    while ((m = re.exec(t))) { var k = roomTypeKey(m[2]); for (var i = 0; i < Number(m[1]) && out.length < 11; i++) out.push(k); }
    n = Math.max(1, Math.round(Number(n) || out.length || 1));
    if (!out.length) { var k1 = roomTypeKey(t); if (!k1) return []; for (var j = 0; j < n; j++) out.push(k1); return out; }
    while (out.length < n) out.push('Deluxe Double');
    return out.slice(0, n);
  }
  /* never more rooms of a type than we have: the extra ones move to a type that still has room */
  function fitTypes(list) {
    var caps = typeCaps(), cnt = {}, out = [], over = 0, moved = false;
    list.forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > caps[k]) { cnt[k]--; over++; moved = true; } });
    DESK_TYPE_ORDER.forEach(function (k) { while (over > 0 && (cnt[k] || 0) < caps[k]) { cnt[k] = (cnt[k] || 0) + 1; over--; } });
    list.forEach(function (k) { if (out.indexOf(k) < 0 && cnt[k]) out.push(k); }); DESK_TYPE_ORDER.forEach(function (k) { if (out.indexOf(k) < 0 && cnt[k]) out.push(k); });
    var flat = []; out.forEach(function (k) { for (var i = 0; i < cnt[k]; i++) flat.push(k); });
    return { list: flat, moved: moved, text: out.length > 1 ? out.map(function (k) { return cnt[k] + ' ' + k; }).join(' + ') : '' };
  }
  function roomTypes(nums) { return nums.map(function (n) { return roomTypeKey((find('rooms', 'room', Number(n)) || {}).type) || 'Deluxe Double'; }); }
  function bookingTypes(b) { var l = roomList(b.rooms); return l.length ? roomTypes(l) : typeList(b.roomType, b.roomsNeeded); }
  /* usual price per room per night for these rooms: every night at its own date's price, averaged (the website prices a stay the same way) */
  function avgNight(type, cin, cout) { var n = Math.max(1, nightsBetween(cin, cout)), sum = 0; for (var i = 0; i < n; i++) sum += rateNow(type, addDays(cin, i)); return sum / n; }
  function stdRate(types, cin, cout) { if (!types.length) types = ['Deluxe Double']; return Math.round(types.reduce(function (a, k) { return a + avgNight(k, cin, cout); }, 0) / types.length); }
  function flatRate(types, cin, fn) { if (!types.length) types = ['Deluxe Double']; return Math.round(types.reduce(function (a, k) { return a + fn(k, cin); }, 0) / types.length); }
  function usualRates(types, cin, cout) { return [stdRate(types, cin, cout), flatRate(types, cin, rateNow), flatRate(types, cin, deskRateOn)]; }
  /* ---- A rate for each room type in one booking (e.g. 2 Deluxe Twin at 3,000 + 1 Deluxe Double at 3,500) ----
     bookings.rates = {"Deluxe Twin":3000,"Deluxe Double":3500}: rate per room per night for each type. The total is counted from these,
     never from a rounded average; bookings.rate then only holds the average for lists and reports. */
  function ratesOf(b) {
    var m = null; try { m = JSON.parse(b && b.rates || ''); } catch (e) { m = null; }
    if (!m || typeof m !== 'object') return null;
    var o = {}, n = 0; DESK_TYPE_ORDER.forEach(function (k) { var v = Number(m[k]); if (v > 0) { o[k] = v; n++; } });
    return n ? o : null;
  }
  function typeQuote(k, phone, cin, cout) { var st = Math.round(avgNight(k, cin, cout)), m = memPct(phone); return m ? Math.round(st * (100 - m.d) / 100) : st; }
  function kindsOf(list) { return DESK_TYPE_ORDER.filter(function (k) { return list.indexOf(k) >= 0; }); }
  function splitOf(b) {
    var m = ratesOf(b); if (!m || b.comp) return null;
    var list = bookingTypes(b), cnt = {}; if (!list.length) return null;
    list.forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; });
    return kindsOf(list).map(function (k) { return { type: k, n: cnt[k], rate: m[k] > 0 ? m[k] : typeQuote(k, b.phone, b.checkin, b.checkout) }; });
  }
  /* "2 × Deluxe Twin at ₹3,000 + 1 × Deluxe Double at ₹3,500 per night" for messages */
  function splitLines(b) {
    var sp = splitOf(b); if (!sp || sp.length < 2) return '';
    return sp.map(function (x) { return x.n + ' × ' + DESK_TYPE_INFO[x.type][0] + ': ' + rupees(x.rate) + ' per room per night'; }).join('\n');
  }
  function memNote(mem) { return mem.tier + ' member rate (' + Number(mem.discount) + '% off)'; }
  function isMemNote(n) { return /member rate \(\d+% off\)/i.test(String(n || '')); }
  function memPct(phone) { var mem = memberOf(phone), d = mem ? Number(mem.discount) || 0 : 0; return d > 0 ? { mem: mem, d: d } : null; }
  function quoteFor(phone, types, cin, cout) {
    var std = stdRate(types, cin, cout), m = memPct(phone);
    return { std: std, rate: m ? Math.round(std * (100 - m.d) / 100) : std, note: m ? memNote(m.mem) : '', member: m ? { tier: m.mem.tier, tierKey: m.mem.tierKey, discount: m.d, name: m.mem.name } : null };
  }
  /* is this booking still on the usual price (or the member price we set)? Then we may keep it right by ourselves. */
  function bookingAuto(b) {
    var sp = splitOf(b);
    if (sp && sp.length > 1) return isMemNote(b.rateNote) || sp.every(function (x) { return x.rate === Math.round(avgNight(x.type, b.checkin, b.checkout)); });
    return bookingAuto1(b);
  }
  function bookingAuto1(b) { return !b.comp && (isMemNote(b.rateNote) || usualRates(bookingTypes(b), b.checkin, b.checkout).indexOf(Number(b.rate)) >= 0); }
  /* the guest is (or has become) a member: give an open booking the member price. Negotiated rates stay as agreed. */
  function memberSync(b) {
    if (!b || b.comp || (b.status !== 'Pending' && b.status !== 'Confirmed') || isMemNote(b.rateNote)) return;
    var m = memPct(b.phone); if (!m || !bookingAuto(b)) return;
    var r0 = ratesOf(b), set = { rate: Math.round(Number(b.rate) * (100 - m.d) / 100), rateNote: memNote(m.mem) };
    if (r0) { Object.keys(r0).forEach(function (k) { r0[k] = Math.round(r0[k] * (100 - m.d) / 100); }); set.rates = JSON.stringify(r0); }
    db.set('bookings', b, set);
    recomputeBooking(b);
  }
  /* rate when the desk picks the real rooms: same deal, moved to the price of those room types */
  function confirmRate(b, rooms) {
    if (b.comp || !bookingAuto(b)) return Number(b.rate);
    var was = stdRate(typeList(b.roomType, b.roomsNeeded), b.checkin, b.checkout), now = stdRate(roomTypes(rooms), b.checkin, b.checkout);
    return was === now || !was ? Number(b.rate) : Math.round(Number(b.rate) * now / was);
  }
  /* The front desk asks: what is the price for this guest, these rooms, these dates? (fills the rate in the forms by itself) */
  function quoteApi(req) {
    var me = auth(req); needMgr(me);
    if (req.id) { var b0 = find('bookings', 'id', req.id) || fail('no_booking'); memberSync(b0); var rs = (req.rooms || []).map(Number).filter(Boolean);
      var rr = ratesOf(b0), rk = kindsOf(roomTypes(rs)), bt = {}; DESK_TYPE_ORDER.forEach(function (k) { bt[k] = typeQuote(k, b0.phone, b0.checkin, b0.checkout); });
      return { rate: rr && rk.length === 1 ? (rr[rk[0]] || bt[rk[0]]) : rs.length ? confirmRate(b0, rs) : Number(b0.rate), note: b0.rateNote || '', auto: bookingAuto(b0), rates: rr, byType: bt }; }
    var cin = String(req.checkin || today()), cout = String(req.checkout || '');
    if (!isYmd(cin) || !isYmd(cout) || dayNum(cout) <= dayNum(cin)) fail('bad_dates');
    var nums = (req.rooms || []).map(Number).filter(Boolean), fit = nums.length ? { list: roomTypes(nums), moved: false, text: '' } : fitTypes(typeList(req.roomType, req.roomsNeeded));
    var q = quoteFor(phoneOk(req.phone || ''), fit.list, cin, cout);
    q.caps = typeCaps(); q.moved = fit.moved; q.mix = fit.text;
    q.byType = {}; DESK_TYPE_ORDER.forEach(function (k) { q.byType[k] = typeQuote(k, phoneOk(req.phone || ''), cin, cout); }); // each type's own price, for a booking with different rooms
    return q;
  };
  /* The no-show statement lives online, like a bill: www.nikadiguesthouse.com/bill/?s=<secret key>. The key is made when the booking is marked
     as a no-show (or the first time the desk asks for the link) and kept in the settings, so the link in the WhatsApp message always works. */
  var DESK_STMT_URL = DESK_BILL_URL.replace('?id=', '?s=');
  function stmtKeys() { var m = {}; try { m = JSON.parse(cfgGet('stmtKeys') || '{}') || {}; } catch (e) { m = {}; } return m; }
  function stmtKey(b, make) {
    var m = stmtKeys(); if (m[b.id] || !make) return m[b.id] || '';
    var k = ''; while (k.length < 22) k += Math.random().toString(36).slice(2); k = k.slice(0, 22).toUpperCase();
    m[b.id] = k; cfgSet('stmtKeys', JSON.stringify(m)); return k;
  }
  /* a cancellation invoice exists for a no-show, and for a cancelled booking that had an advance */
  function stmtFor(b) { return b.status === 'No-show' || (b.status === 'Cancelled' && Number(b.advancePaid || 0) > 0); }
  function stmtData(b) {
    return { discount: Number(b.discount || 0), discText: discText(b), no: b.id, date: today(), closed: String(b.closedAt || '').slice(0, 10), guest: { name: b.guest, phone: b.phone ? '+91 ' + String(waPhone(b.phone)).slice(-10) : '', email: b.email || '' },
      checkin: b.checkin, checkout: b.checkout, nights: Number(b.nights), rooms: roomList(b.rooms), roomType: b.roomType, guests: Number(b.guests), rate: Number(b.rate || 0), total: Number(b.total || 0),
      paid: Number(b.advancePaid || 0), refunded: Number(b.refunded || 0), policy: DESK_POLICY.text, status: b.status, kind: b.status === 'No-show' ? 'noshow' : b.closeKind || '', roomsNeeded: Number(b.roomsNeeded || 0), split: splitOf(b), fest: festNoRefund(b), freeDays: DESK_POLICY.freeCancelDays,
      daysBefore: b.closedAt ? Math.round(dayNum(b.checkin) - dayNum(String(b.cancelAsk && b.closeKind === 'guest' ? b.cancelAsk : b.closedAt).slice(0, 10))) : '',
      payments: bookingPays(b.id).map(function (p) { return { date: String(p.at).slice(0, 10), method: p.method, ref: p.ref, amount: Number(p.amount) }; }) };
  }
  /* the booking confirmation (with the advance receipt) a guest gets: only for a confirmed booking whose advance is with us */
  function confFor(b) { return (b.status === 'Confirmed' || b.status === 'Checked in') && !b.comp && roomList(b.rooms).length > 0 && Number(b.advancePaid || 0) - Number(b.refunded || 0) > 0; }
  function confUrl(b) { return confFor(b) ? DESK_STMT_URL + stmtKey(b, true) : ''; }
  function confData(b) {
    var sp = splitOf(b), types = bookingTypes(b);
    if (!sp) sp = kindsOf(types).map(function (k) { return { type: k, n: types.filter(function (t) { return t === k; }).length, rate: Number(b.rate || 0) }; });
    return { discount: Number(b.discount || 0), discText: discText(b), no: b.id, confirmed: String(b.confirmedAt || b.created || today()).slice(0, 10), guest: { name: b.guest }, checkin: b.checkin, checkout: b.checkout, nights: Number(b.nights), guests: Number(b.guests),
      rooms: roomList(b.rooms), split: sp, total: Number(b.total || 0), fest: festNoRefund(b),
      payments: bookingPays(b.id).map(function (p) { return { date: String(p.at).slice(0, 10), method: p.method, ref: p.ref || '', amount: Number(p.amount) }; }).sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; }) };
  }
  /* WhatsApp text for a no-show: what was booked, what was paid, what was still due, and that the advance is kept under the policy */
  function noShowText(b, sal) {
    var paid = Number(b.advancePaid || 0), back = Number(b.refunded || 0), kept = Math.max(0, paid - back), total = Number(b.total || 0), bal = Math.max(0, total - paid), n = roomList(b.rooms).length || Number(b.roomsNeeded || 1);
    return sal + ', Hare Krishna! We kept ' + (n > 1 ? n + ' rooms' : 'your room') + ' ready at Nikadi Guest House for your booking ' + b.id + ' (' + dd(b.checkin) + ' to ' + dd(b.checkout) + '), but you did not arrive on the check-in day, so the booking has been closed as a no-show.\n\n' +
      'Booking statement\nBooking total: ' + rupees(total) + '\nAdvance received: ' + rupees(paid) + (back > 0 ? '\nRefunded to you: ' + rupees(back) : '') + '\nBalance that was due at check-in: ' + rupees(bal) + ' (no longer payable)\n\n' +
      (kept > 0 ? 'As per our cancellation policy, shared when you booked, the advance of ' + rupees(kept) + ' is not refundable for a no-show and cannot be moved to another date.\n' : '') +
      (stmtKey(b) ? '📄 See or download your cancellation invoice and advance receipt: ' + DESK_STMT_URL + stmtKey(b) + '\n' : '') + 'We are sorry to have missed you and trust that all is well. Whenever you plan your visit to Sri Dham Mayapur again, it would be our privilege to welcome you: simply message us here.\nTeam Nikadi · +91 75011 01137';
  }
  function quoteOf(type, ci, co, rooms) { var tot = 0, d = ci; for (var i = 0; i < nightsBetween(ci, co) && i < 60; i++) { tot += rateNow(type, d); d = addDays(d, 1); } return tot * Math.max(1, rooms || 1); }
  /* the guest's agreement to WhatsApp messages (owner's rule: no booking without it): YES / CANCEL links and the website page */
  function waAgreeAsk() {
    return '\n\nBefore we book: may we message you on WhatsApp about your booking, updates during your stay, your bill and a review request?\n✅ YES, I agree: https://wa.me/917501101137?text=YES\n❌ CANCEL: https://wa.me/917501101137?text=CANCEL\nOr choose on our website: ' + DESK_WA_SITE + '/agree\nYou can reply STOP any time.';
  }
  function enqMsgs(o) {
    var n = o.first || 'Dear Sir/Ma\'am', out = [];
    function add(kind, label, text) { out.push({ kind: kind, label: label, text: text }); }
    add('hello', 'Hello + ask dates', n + ', Hare Krishna! Thank you for contacting Nikadi Guest House, opposite ISKCON Gate No. 4, Mayapur.\nPlease send your check-in date, number of nights, number of guests and rooms, and we will reply with the available rooms and today\'s best price.\nRoom photos: ' + DESK_WA_SITE + '/#rooms' + waAgreeAsk());
    if (o.ci && o.co) {
      var nights = nightsBetween(o.ci, o.co), rooms = Math.max(1, o.rooms || 1), when = dd(o.ci) + ' to ' + dd(o.co) + ' · ' + nights + ' night' + (nights > 1 ? 's' : '') + ' · ' + rooms + ' room' + (rooms > 1 ? 's' : '');
      var av = api.availability({ _internal: true, checkin: o.ci, checkout: o.co }), lines = [], best = null, want = roomTypeKey(o.type);
      ['Deluxe Double', 'Deluxe Twin', 'Large Twin'].forEach(function (k) {
        var t = av.types.filter(function (x) { return x.type === k; })[0]; if (!t || t.free < rooms) return;
        var tot = quoteOf(k, o.ci, o.co, rooms), info = DESK_TYPE_INFO[k];
        lines.push('🛏️ ' + info[0] + ' (' + info[1] + '): ' + rupees(tot) + ' total · ' + rupees(Math.round(tot / nights / rooms)) + ' a night' + (t.free <= 2 ? ' · only ' + t.free + ' left' : ''));
        if (!best || k === want) best = { type: k, total: tot };
      });
      /* this guest already has a booking with us: every amount comes from THAT booking (the rate we agreed), never from the usual price list */
      var bk = o.booking && !o.booking.comp && Number(o.booking.total) > 0 ? o.booking : null;
      if (bk) {
        var bT = Number(bk.total), bDue = Number(bk.advanceDue) > 0 ? Number(bk.advanceDue) : Math.ceil(bT / 2), bLeft = Math.max(0, bDue - Number(bk.advancePaid || 0)), half = bDue === Math.ceil(bT / 2);
        var bRooms = roomList(bk.rooms), bWhat = fitTypes(bookingTypes(bk)).text || (rooms + ' × ' + (DESK_TYPE_INFO[roomTypeKey(bk.roomType) || (bRooms.length ? roomTypes(bRooms)[0] : '')] || ['room'])[0]);
        var bHow = splitLines(bk) || ('Rate: ' + rupees(bk.rate) + ' per room per night' + (rooms > 1 ? ' × ' + rooms + ' rooms' : ''));
        add('advance', 'Ask for ' + (half ? '50% ' : '') + 'advance (agreed price)', n + ', Hare Krishna! To hold your booking ' + bk.id + ' (' + bWhat + ') for ' + when + ':\n' + bHow + (Number(bk.discount) > 0 ? '\n' + discText(bk) + ': −' + rupees(bk.discount) : '') + '\nTotal for ' + nights + ' night' + (nights > 1 ? 's' : '') + ': ' + rupees(bT) + '\n' +
          (half ? '50% advance' : 'Advance') + ' to pay now: ' + rupees(bLeft) + (Number(bk.advancePaid) > 0 ? ' (already received ' + rupees(bk.advancePaid) + ')' : '') + '\nBalance at check-in: ' + rupees(Math.max(0, bT - Math.max(bDue, Number(bk.advancePaid || 0)))) + '\n💳 UPI ID: ' + DESK_UPI + '\nPaid to: ' + DESK_PAY_WHO + '\nYour payment page (QR and all details): ' + payLink(bk) + '\n' + DESK_BANK + '\nAfter paying, please enter the UPI reference number on that page or send the screenshot here, and we will confirm your booking right away.\n' + deskCancelLine(o.ci, o.co));
        add('paid', 'Advance received', n + ', Hare Krishna! Thank you 🙏 We gratefully acknowledge receipt of your advance of ' + rupees(Number(bk.advancePaid) > 0 ? bk.advancePaid : bDue) + ' for booking ' + bk.id + ' (total ' + rupees(bT) + '). Your accommodation is now reserved exclusively for you, and your confirmation with complete details will follow shortly.' + (deskFestDate(o.ci, o.co) ? '\nA gentle reminder: your dates are in our festival months (24 December to 31 March), so this advance is *non-refundable* and cannot be moved to another date.' : '') + '\nIt will be our pleasure to host you, and our entire team eagerly awaits your arrival in Sri Dham Mayapur. 🙏');
        best = null; lines = null;
      }
      if (bk) { /* no price list for a guest who already has an agreed price */ }
      else if (lines.length) add('rooms', 'Available rooms & price', n + ', Hare Krishna! Rooms available for ' + when + ':\n' + lines.join('\n') + '\nAll rooms are air-conditioned, with private bathroom, geyser, Wi-Fi and TV. Prices include GST. Check-in from 11:00 AM, check-out by 9:00 AM.\nA 50% advance confirms the booking. ' + deskCancelLine(o.ci, o.co) + '\nShall we hold a room for you?');
      else add('full', 'Sorry, we are full', n + ', Hare Krishna! Sorry, we are fully booked for ' + when + '. If your dates can change a little, tell us and we will check again. Thank you!');
      if (best) {
        var adv = Math.round(best.total / 2);
        add('advance', 'Ask for 50% advance', n + ', Hare Krishna! To hold your ' + DESK_TYPE_INFO[best.type][0] + ' for ' + when + ', please pay the 50% advance of ' + rupees(adv) + ' (total ' + rupees(best.total) + '). The balance is paid at check-in.\n💳 UPI ID: ' + DESK_UPI + '\nPaid to: ' + DESK_PAY_WHO + '\nYour payment page (QR and all details): ' + payLinkEnq(o.ci, o.co, rooms, best.type, adv) + '\n' + DESK_BANK + '\nAfter paying, please enter your name and the UPI reference number on that page or send the screenshot here, and we will confirm your booking right away.\n' + deskCancelLine(o.ci, o.co));
        add('paid', 'Advance received', n + ', Hare Krishna! Thank you 🙏 We gratefully acknowledge receipt of your advance' + (adv ? ' of ' + rupees(adv) : '') + '. Your accommodation is now reserved exclusively for you, and your confirmation with complete details will follow shortly.' + (deskFestDate(o.ci, o.co) ? '\nA gentle reminder: your dates are in our festival months (24 December to 31 March), so this advance is *non-refundable* and cannot be moved to another date.' : '') + '\nIt will be our pleasure to host you, and our entire team eagerly awaits your arrival in Sri Dham Mayapur. 🙏');
      }
    }
    add('reg', 'Registration form', n + ', Hare Krishna! Please fill our guest registration form before arrival, so check-in takes only a minute: ' + DESK_WA_SITE + '/#guest-registration');
    add('policy', 'Check-in & cancellation', n + ', Hare Krishna! Check-in from 11:00 AM, check-out by 9:00 AM. Please bring a photo ID for every guest.\nA 50% advance holds the room; the balance is paid at check-in.\n' + DESK_CANCEL_BOTH + '\nThe advance cannot be moved to another date. Full details: ' + DESK_WA_SITE + '/#cancellation');
    return out;
  }
  /* WE cancelled: an apology, never the cancellation policy; the whole advance goes back */
  function houseCancelText(b, sal) {
    var paid = Number(b.advancePaid || 0), back = Number(b.refunded || 0), due = Math.max(0, paid - back);
    return sal + ', Hare Krishna! 🙏 We are truly sorry. We have had to cancel your reservation ' + b.id + ' at Nikadi Guest House for ' + dd(b.checkin) + ' to ' + dd(b.checkout) + ' from our side. This was not your doing, and we apologise for the trouble it causes to your plans.' +
      (back > 0 ? '\nYour refund of ' + rupees(back) + ' has been processed. Kindly allow a few working days for it to reflect in your account.' : '') +
      (due > 0 ? '\n' + (back > 0 ? 'The remaining ' : 'Your full advance of ') + rupees(due) + ' will be returned to you. Kindly send your UPI QR code or UPI ID here so that we can send it.' : '') +
      (paid > 0 ? '\n📄 Your cancellation invoice with the advance receipt' + (back > 0 ? ' and refund details' : '') + ': ' + DESK_STMT_URL + stmtKey(b, true) : '') +
      '\nIf other dates suit you, please tell us and we will do our very best to host you. – Team Nikadi · +91 75011 01137';
  }
  function noPayText(b, sal) {
    return sal + ', Hare Krishna! We hope you are keeping well. We were happily holding booking ' + b.id + ' at Nikadi Guest House for ' + dd(b.checkin) + ' to ' + dd(b.checkout) + ' for you. ' +
      'As we have not received the advance or a reply from you, we have released the room, so this booking now stands cancelled.\n' +
      'No worries at all, plans change! Whenever you wish to come to Sri Dham Mayapur, just message us here and we will gladly book again for you at our best rate.\n' +
      'With warm wishes, Nikadi Guest House · opposite ISKCON Gate No. 4 · +91 75011 01137';
  }
  /* Pending booking: the full "advance pending" message with rooms, dates, total and the advance to pay */
  function advPendingText(b, sal) {
    var nights = nightsBetween(b.checkin, b.checkout), rooms = Math.max(1, Number(b.roomsNeeded || 1)), list = roomList(b.rooms);
    var type = roomTypeKey(b.roomType) || (list.length ? roomTypeKey((find('rooms', 'room', Number(list[0])) || {}).type) : '') || 'Deluxe Double';
    var total = Number(b.total) > 0 ? Number(b.total) : Number(b.rate) > 0 ? Number(b.rate) * nights * rooms : quoteOf(type, b.checkin, b.checkout, rooms);
    var due = Math.max(0, (Number(b.advanceDue) > 0 ? Number(b.advanceDue) : Math.ceil(total / 2)) - Number(b.advancePaid || 0));
    return sal + ', Hare Krishna! 🙏 Thank you for choosing Nikadi Guest House. It would be our privilege to host you in Sri Dham Mayapur. Your reservation details:\n' +
      'Booking no.: ' + b.id + '\n' +
      (list.length ? 'Room' + (list.length > 1 ? 's' : '') + ': ' + list.join(', ') + ' (' + (fitTypes(roomTypes(list)).text || DESK_TYPE_INFO[type][0]) + ')' : 'Room: ' + (fitTypes(typeList(b.roomType, rooms)).text || rooms + ' × ' + DESK_TYPE_INFO[type][0])) + '\n' +
      'Check-in: ' + dd(b.checkin) + ', from 11:00 AM\nCheck-out: ' + dd(b.checkout) + ', by 9:00 AM\n' +
      'Guests: ' + (b.guests || 2) + ' · ' + nights + ' night' + (nights > 1 ? 's' : '') + '\n' +
      (splitLines(b) ? splitLines(b) + '\n' : Number(b.rate) > 0 && !b.comp ? 'Rate: ' + rupees(b.rate) + ' per room per night' + (rooms > 1 ? ' × ' + rooms + ' rooms' : '') + '\n' : '') + (Number(b.discount) > 0 ? discText(b) + ': −' + rupees(b.discount) + '\n' : '') +
      'Total' + (nights > 1 ? ' for ' + nights + ' nights' : '') + ': ' + rupees(total) + (Number(b.advancePaid) > 0 ? '\nAdvance already received: ' + rupees(b.advancePaid) : '') + '\n\n' +
      'To confirm your booking, please pay the advance of ' + rupees(due) + '. The balance is paid at check-in.\n' +
      'UPI ID: ' + DESK_UPI + '\nPaid to: ' + DESK_PAY_WHO + '\nYour payment page (QR and all details): ' + payLink(b) + '\n' + DESK_BANK + '\n' +
      'After paying, please enter the UPI reference number on that page or send the screenshot here. Your room is held for you once the advance is received.\n' +
      deskCancelLine(b.checkin, b.checkout) + '\nWe look forward to welcoming you with warmth and care.';
  }
  /* General enquiry replies: no name or dates needed, send to anyone */
  function genMsgs() {
    var G = 'Dear Sir/Ma\'am, Hare Krishna!', t = today(), out = [];
    function add(kind, label, text) { out.push({ kind: kind, label: label, text: waSafe(text) }); }
    add('ghello', 'Thank you for contacting us', G + ' Thank you for contacting Nikadi Guest House, opposite ISKCON Gate No. 4, Mayapur. How can we help you?' + waAgreeAsk());
    add('gdates', 'Please share your dates', G + ' Please share your check-in date, check-out date, number of guests and rooms needed, and we will reply with the available rooms and today\'s best price.');
    add('gfind', 'How to find us', G + ' Here is how to reach Nikadi Guest House:\nBhaktisiddhanta Saraswati Marg, opposite ISKCON Gate No. 4 (Namahatta Bhavan), Mayapur. Look for our lit NIKADI GUEST HOUSE sign.\nEnter at the left corner of the building, beside the picture of Sri Chaitanya Mahaprabhu, and take the stairs up to our first-floor reception.\nGoogle Maps: ' + DESK_WA_MAPS + '\nCall us any time: +91 75011 01137.');
    add('grooms', 'Our rooms & prices', G + ' Our air-conditioned rooms (private bathroom with geyser, Wi-Fi and TV):\n• Deluxe Double (king bed, up to 2 adults): ' + rupees(rateNow('Deluxe Double', t)) + ' a night\n• Deluxe Twin (2 single beds, up to 2 adults): ' + rupees(rateNow('Deluxe Twin', t)) + ' a night\n• Large Twin (2 single beds, more space, up to 3 adults): ' + rupees(rateNow('Large Twin', t)) + ' a night\nPrices include GST and can change by date. Send us your dates for the exact price.\nA 50% advance confirms a booking. ' + DESK_CANCEL_BOTH);
    var fd = '2027-03-01';
    add('gfest', 'Festival season rates', G + ' Festival season in Sri Dham Mayapur: 24 December 2026 to 31 March 2027.\nOur festival season rates per night, GST included:\n• Deluxe Double (king bed, up to 2 adults): ' + rupees(deskRateOn('Deluxe Double', fd)) + '\n• Deluxe Twin (2 single beds, up to 2 adults): ' + rupees(deskRateOn('Deluxe Twin', fd)) + '\n• Large Twin (more space, up to 3 adults): ' + rupees(deskRateOn('Large Twin', fd)) + '\nRooms fill up fast in the festival season. Send us your dates and number of guests; a 50% advance confirms the booking.\n*NON-REFUNDABLE ADVANCE:* for festival season stays (24 December to 31 March) the advance is not refunded if you cancel and cannot be moved to another date, because we turn other guests away to hold your room.\nFestival details and booking: ' + DESK_WA_SITE + '/#gaura-purnima');
    add('gphotos', 'Photos & website', G + ' You can see our rooms and photos here: ' + DESK_WA_SITE + '/#rooms');
    add('gpay', 'Advance & payment', G + ' To confirm a booking we take a 50% advance; the balance is paid at check-in.\nYou can book online: choose your dates and room at ' + DESK_WA_SITE + '/#advance-booking and you get a booking ID. If the room is free, the payment details (UPI, QR and bank transfer) open with that ID. Or send us your dates here and we will help you.\n' + DESK_CANCEL_BOTH);
    add('grules', 'Check-in & house rules', G + ' Check-in from 11:00 AM, check-out by 9:00 AM. Please bring a photo ID for every guest.\nNikadi is a pure vegetarian home: no smoking, tobacco or alcohol. Quiet hours 10 PM to 6 AM. Rooms only; Govinda\'s and prasadam halls are a short walk away.\nA 50% advance confirms a booking. ' + DESK_CANCEL_BOTH + '\nFull terms: ' + DESK_WA_SITE + '/#cancellation');
    add('gcancel', 'Cancellation policy', G + ' Our cancellation policy:\n• Stays from 24 December to 31 March (festival months): *NON-REFUNDABLE ADVANCE.* Once the advance is paid it is not refunded if you cancel, because these are our busiest months and we turn other guests away to hold your room.\n• All other dates: *FULL REFUND* of the advance if you cancel 3 or more days before check-in. Less than 3 days before, on the day of arrival, or a no-show is not refunded.\n• The advance cannot be moved to another date.\nFull details: ' + DESK_WA_SITE + '/#cancellation');
    add('gcall', 'We will call you back', G + ' Thank you for your message. Our reception will call you back shortly. You can also call us on +91 75011 01137.');
    add('gthanks', 'Thank you, see you soon', G + ' Thank you for choosing Nikadi Guest House. We look forward to welcoming you in Sri Dham Mayapur!');
    return out;
  }
  function waKitList(light) {
    var mem = function (ph) { return light ? false : !!memberOf(ph); };
    var t = today(), sent = {}, folders = { in: [], out: [] };
    db.all('wa').forEach(function (m) { if (/^hand:/.test(m.kind) && m.status === 'Sent') sent[m.ref + '|' + m.kind.slice(5)] = m.info; });
    function ok(phone, waOk) { return phone && waOk !== 'No' && !waOptedOut(phone); }
    function push(folder, key, o) {
      var msgs = waKitMsgs(folder, o).map(function (m) { m.text = waSafe(m.text); m.sent = sent[key + '|' + m.kind] || ''; return m; });
      var done = sent[key + '|done' + folder] || '';
      folders[folder].push({ key: key, name: o.name, phone: waPhone(o.phone), room: o.room || '', sub: o.sub, msgs: msgs, done: done, todo: !done && msgs.some(function (m) { return !m.sent && (m.kind === 'welcome' || m.kind === 'bill' || m.kind === 'booking'); }) });
    }
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Confirmed' || !ok(b.phone, b.waOk) || b.checkin > addDays(t, 3) || b.checkout < t) return;
      var rooms = String(b.rooms || '').split(',').filter(function (x) { return x.trim(); }).length || Number(b.roomsNeeded || 1);
      push('in', b.id, { name: b.guest, first: salute(b.guest), phone: b.phone, checkin: b.checkin, checkout: b.checkout, rooms: rooms, advance: Number(b.advancePaid || 0) - Number(b.refunded || 0), booking: b,
        sub: 'Booking ' + b.id + ' · arrives ' + dd(b.checkin), member: mem(b.phone) });
    });
    folders.enq = [];
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Pending' || !b.phone || waOptedOut(b.phone) || b.checkout < t) return;
      var msgs = light ? [{ kind: 'advance' }] : enqMsgs({ first: salute(b.guest), ci: b.checkin, co: b.checkout, rooms: Number(b.roomsNeeded || 1), type: b.roomType, booking: b }).filter(function (m) { return m.kind !== 'hello'; });
      if (!light) msgs.unshift({ kind: 'advpending', label: 'Advance pending: confirm booking', text: advPendingText(b, salute(b.guest)) });
      if (!light) msgs.push({ kind: 'nopay', label: 'No advance received: booking released', text: noPayText(b, salute(b.guest)) });
      msgs.forEach(function (m) { if (m.text) m.text = waSafe(m.text); m.sent = sent[b.id + '|' + m.kind] || ''; });
      var done = sent[b.id + '|doneenq'] || '';
      folders.enq.push({ key: b.id, name: b.guest, phone: waPhone(b.phone), room: '', sub: 'Pending booking ' + b.id + ' · ' + dd(b.checkin) + ' to ' + dd(b.checkout) + ' · ' + (b.source || ''), msgs: msgs, booking: b.id, done: done,
        todo: !done && !msgs.some(function (m) { return m.sent; }) });
    });
    /* a message counts as sent only if it went out after the booking was last closed or corrected */
    var sentAt = {}; db.all('wa').forEach(function (m) { if (/^hand:/.test(m.kind) && m.status === 'Sent') sentAt[m.ref + '|' + m.kind.slice(5)] = String(m.at || ''); });
    function sentSince(b, k) { var key = b.id + '|' + k, since = String(b.closeEdited || (b.closeLog ? b.closedAt : '') || ''); return sent[key] && (!since || !sentAt[key] || sentAt[key] >= since) ? sent[key] : ''; }
    function closedOn(b) { return String(b.closeEdited || b.closedAt || '').slice(0, 10); }
    /* Cancelled in the last 7 days: the cancellation message with the refund details */
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Cancelled' || !b.phone || waOptedOut(b.phone) || closedOn(b) < addDays(t, -7)) return;
      var sal = salute(b.guest), paid = Number(b.advancePaid || 0), back = Number(b.refunded || 0), kept = Math.max(0, paid - back);
      var sUrl = paid > 0 && !light ? DESK_STMT_URL + stmtKey(b, true) : '';
      var ck = closeKindOf(b);
      var msgs = light ? [] : ck === 'house' ? [{ kind: 'cancelhouse', label: 'We cancelled: apology' + (paid > 0 ? ' and refund' : ''), text: houseCancelText(b, sal) }] : (paid > 0 ? [] : [{ kind: 'nopay', label: 'Cancelled: no advance or reply', text: noPayText(b, sal) }]).concat([
        { kind: 'cancelled', label: paid > 0 ? 'Booking cancelled' : 'Cancelled at the guest\'s request', text: sal + ', Hare Krishna! 🙏 Thank you for informing us. We sincerely regret that your plans have changed and that we will not have the pleasure of hosting you this time; we fully understand.\nAs requested, your reservation ' + b.id + ' at Nikadi Guest House for ' + dd(b.checkin) + ' to ' + dd(b.checkout) + ' has been cancelled.' +
          (back > 0 ? '\nYour refund of ' + rupees(back) + ' has been processed. Kindly allow a few working days for it to reflect in your account; should it not arrive, simply message us and we will attend to it immediately.' : '') +
          (kept > 0 ? (festNoRefund(b) ? '\nAs per our cancellation policy for the festival months (stays from 24 December to 31 March), shared when you booked, the advance of ' + rupees(kept) + ' is non-refundable and cannot be moved to another date.' : '\nAs per our cancellation policy, shared when you booked and published on our website, ' + rupees(kept) + ' of the advance is not refundable.') : '') +
          (sUrl ? '\n📄 Your cancellation invoice with the advance receipt' + (back > 0 ? ' and refund details' : '') + ': ' + sUrl : '') +
          '\nWhenever you plan your next visit to Sri Dham Mayapur, it would be our privilege to welcome you. Our entire team will be delighted to offer you a comfortable, serene and attentive stay. – Team Nikadi' },
        { kind: 'cancelagain', label: 'Book again another time', text: sal + ', Hare Krishna! 🙏 We missed the pleasure of hosting you this time. Whenever you plan your next visit to Sri Dham Mayapur, simply message us: we will gladly offer you our best rate and a warm, gracious stay. Nikadi Guest House, opposite ISKCON Gate No. 4 · +91 75011 01137' }

      ]);
      msgs.forEach(function (m) { m.text = waSafe(m.text); m.sent = sentSince(b, m.kind); });
      folders.enq.push({ done: sentSince(b, 'doneenq'), key: b.id, name: b.guest, phone: waPhone(b.phone), room: '', sub: 'Cancelled ' + dd(String(b.closedAt).slice(0, 10)) + ' · booking ' + b.id + ' · ' + dd(b.checkin) + ' to ' + dd(b.checkout), msgs: msgs, booking: b.id, cancelled: true,
        todo: !msgs.some(function (m) { return m.sent; }) && !light });
    });
    /* No-show in the last 14 days: the message that tells the guest the booking is closed and the advance is kept, with the figures */
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'No-show' || !b.phone || waOptedOut(b.phone) || closedOn(b) < addDays(t, -14)) return;
      var sal = salute(b.guest);
      var msgs = light ? [] : [{ kind: 'noshow', label: 'No-show: booking closed, advance not refundable', text: noShowText(b, sal) },
        { kind: 'cancelagain', label: 'Book again another time', text: sal + ', Hare Krishna! Whenever you plan your next visit to Sri Dham Mayapur, message us here and we will give you our best rate. Nikadi Guest House, opposite ISKCON Gate No. 4 · +91 75011 01137' }];
      msgs.forEach(function (m) { m.text = waSafe(m.text); m.sent = sentSince(b, m.kind); });
      folders.enq.push({ done: sentSince(b, 'doneenq'), key: b.id, name: b.guest, phone: waPhone(b.phone), room: '', sub: 'No-show ' + dd(String(b.closedAt).slice(0, 10)) + ' · booking ' + b.id + ' · ' + dd(b.checkin) + ' to ' + dd(b.checkout), msgs: msgs, booking: b.id, cancelled: true,
        todo: !msgs.some(function (m) { return m.sent; }) && !light });
    });
    folders.enq.reverse();
    db.all('stays').forEach(function (s) {
      if (!ok(s.phone, s.waOk)) return;
      if (s.status !== 'In house' && s.status !== 'Checked out') return;
      var member;
      if (s.status === 'In house') {
        member = mem(s.phone);
        push('in', s.id, { name: s.guest, first: salute(s.guest, s.title), phone: s.phone, room: s.room, checkin: s.checkin, checkout: s.checkout, member: member, sub: 'Room ' + s.room + ' · ' + dd(s.checkin) + ' to ' + dd(s.checkout) });
        if (s.checkout <= addDays(t, 1)) push('out', s.id, { name: s.guest, first: salute(s.guest, s.title), phone: s.phone, room: s.room, checkout: s.checkout, leaving: true, member: member, sub: 'Room ' + s.room + ' · leaves ' + dd(s.checkout) });
      } else if (s.status === 'Checked out' && String(s.outAt || s.checkout).slice(0, 10) >= addDays(t, -3)) {
        member = mem(s.phone);
        var b = billOfStay(s.id), bill = b ? { params: billParams(b), link: DESK_BILL_URL + b.id } : null;
        if (b && b.stays && b.stay !== s.id) return; // several rooms on one bill: one thank-you + bill message, under the first room
        push('out', s.id, { name: s.guest, first: salute(s.guest, s.title), phone: s.phone, room: s.room, checkout: s.checkout, bill: bill, member: member, sub: (b && b.rooms ? 'Rooms ' + b.rooms : 'Room ' + s.room) + ' · left ' + dd(String(s.outAt || s.checkout).slice(0, 10)) });
      }
    });
    folders.out.reverse();
    folders.out = folders.out.filter(function (g) { return !g.done; }); // guests marked Done leave the list
    folders.enq = folders.enq.filter(function (g) { return !g.done; });
    if (!light) folders.gen = genMsgs();
    return folders;
  }
  function waKitCount() { var f = waKitList(true); return ['in', 'out', 'enq'].reduce(function (n, k) { return n + f[k].filter(function (g) { return g.todo; }).length; }, 0); }
  function waHandCount() {
    if (waAutoOn()) return 0;
    return db.all('wa').filter(function (m) { return m.status === 'Waiting'; }).length + db.all('bills').filter(function (b) { return b.wa === 'Waiting' && b.phone && !/^(Stopped|On hold)/.test(String(b.status || '')); }).length;
  }
  function waSentToday(phone) {
    var t = today(), n = 0, mine = 0, ph = phone ? waPhone(phone) : '';
    db.all('wa').forEach(function (x) { if (x.status === 'Sent' && String(x.info || '').slice(0, 10) === t) { n++; if (ph && waPhone(x.to) === ph) mine++; } });
    db.all('bills').forEach(function (b) { if (/^Sent/.test(b.wa || '') && String(b.wa).slice(5, 15) === t) { n++; if (ph && waPhone(b.phone) === ph) mine++; } });
    return { all: n, mine: mine };
  }
  function waSendOne(m) {
    if (waOptedOut(m.to)) { db.set('wa', m, { status: 'Not sent', info: 'Guest said STOP' }); return; }
    var cnt = waSentToday(m.to);
    if (cnt.all >= DESK_WA_DAY_MAX || cnt.mine >= 2) { db.set('wa', m, { status: 'Not sent', info: 'Daily safety limit' }); return; }
    if (hooks.claim && !hooks.claim('wa-' + m.id)) return; // another run is already sending this one: never send twice
    try {
      var id1 = hooks.waSend(DESK_WA[m.kind], m.to, waParams(m), null, null);
      db.set('wa', m, { status: 'Sent', info: stamp() + (id1 ? ' · ' + String(id1).slice(-12) : '') });
    } catch (e) { db.set('wa', m, { status: 'Failed', info: String(e && e.message || e).slice(0, 120) }); raiseAlert('WhatsApp ' + m.kind + ' message not sent', 'To ' + m.to + ' (' + (m.name || '') + '): ' + String(e && e.message || e)); }
  }
  function raiseAlert(subject, detail) { if (/template|132001|does not exist|not approved/i.test(String(detail))) return; if (hooks.alert) try { hooks.alert(subject, detail); } catch (e) {} } // template still waiting for Meta: not an error to report
  function waBill(row) { return waBillWith(row, pdfOf(row.id)); }
  function waBillWith(row, pdf) {
    var d = JSON.parse(row.data), params = billParams(row);
    if (waOptedOut(row.phone)) throw new Error('wa_opted_out');
    waEnsureChat(row.phone, d.guest && d.guest.name);
    var mid = hooks.waSend(DESK_WA.bill, String(row.phone), params, pdf, 'Nikadi-Bill-' + String(d.no).replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf', DESK_BILL_URL + row.id);
    db.set('bills', row, { wa: 'Sent ' + stamp() });
    return mid;
  }
  /* Sends everything that is due: bill emails + WhatsApp bills (12 h after check-out) and WhatsApp welcome / membership / booking messages. */
  function sendDue(waOnly) {
    var now = stamp(), out = [], ready = waReady();
    if (!waOnly) db.all('bills').forEach(function (row) {
      if (!row.sendAt || row.sendAt > now) return;
      if (row.status === 'Scheduled' && row.email) {
        var d = JSON.parse(row.data); d.url = DESK_BILL_URL + row.id;
        try { sendBill({ row: row, data: d }, row.email, pdfOf(row.id)); out.push(row.no); }
        catch (e) { db.set('bills', row, { status: 'Failed: ' + String(e && e.message || e).slice(0, 60) }); raiseAlert('Bill email not sent: ' + row.no, row.guest + ' · ' + row.email + '\n' + String(e && e.message || e)); }
      }
      if (row.wa === 'Waiting' && !/^Stopped/.test(row.status || '')) {
        if (!waAutoOn()) { if (plusHours(row.sendAt, 72) < now) db.set('bills', row, { wa: 'Not sent (automatic WhatsApp paused)' }); }
        else if (!ready) db.set('bills', row, { wa: 'Not sent (WhatsApp not connected)' });
        else if (waSentToday(row.phone).all >= DESK_WA_DAY_MAX || waSentToday(row.phone).mine >= 2) { /* safety limit: try again tomorrow */ }
        else if (hooks.claim && !hooks.claim('billwa-' + row.id + '-' + String(row.sendAt).replace(/\D/g, ''))) { /* another run is sending it */ }
        else { try { waBill(row); out.push(row.no + ' (WhatsApp)'); } catch (e) { db.set('bills', row, { wa: 'Failed: ' + String(e && e.message || e).slice(0, 60) }); raiseAlert('WhatsApp bill not sent: ' + row.no, row.guest + ' · ' + row.phone + '\n' + String(e && e.message || e)); } }
      }
      if (row.pdf && row.status !== 'Scheduled' && row.wa !== 'Waiting' && (billArchived(row) || plusHours(row.pdf, 72) < now)) { pdfClear(row.id); db.set('bills', row, { pdf: '' }); }
    });
    db.all('wa').forEach(function (m) {
      if (m.status !== 'Waiting' || m.sendAt > now) return;
      if (!waAutoOn()) { if (plusHours(m.sendAt, 72) < now) db.set('wa', m, { status: 'Not sent', info: 'Not sent by hand within 3 days' }); return; }
      if (plusHours(m.sendAt, 24) < now) { db.set('wa', m, { status: 'Not sent', info: 'Too old to send' }); return; }
      if (!ready) { db.set('wa', m, { status: 'Not sent', info: 'WhatsApp not connected' }); return; }
      waSendOne(m); out.push(m.kind + ' → ' + m.to);
    });
    return out;
  }
  /* ================= Google Drive records =================
     Every stay is filed for good in Drive: Nikadi Guest House Records / 2026 / 11 November / 17 Nov 2026 / Room 3 · Guest · 5 nights
     with "Stay details" (PDF: dates, room, who gave the room, items, payments), the bill PDF and the ID copies.
     The other nights of the stay (18, 19, 20, 21 Nov) only get a short link back to the check-in day folder.
     Changes are marked here and saved to Drive by the 15-minute timer (hooks.archive). */
  function archiveMark(sid) {
    if (!sid) return;
    var a = find('archive', 'stay', sid);
    if (!a) db.add('archive', { stay: sid, cin: '', folder: '', details: '', key: '', bill: '', billAt: '', notes: '', dirty: stamp(), at: '', error: '' });
    else if (!a.dirty) db.set('archive', a, { dirty: stamp() });
  }
  function billArchived(row) { var a = find('archive', 'stay', row.stay); return !!(a && a.billAt && a.billAt === String(row.pdf)); }
  function hx(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tm(t) { t = String(t || ''); return t ? dd(t) + (t.length > 10 ? ', ' + t.slice(11, 16) : '') : ''; }
  function stayRecord(s) {
    var r0 = find('rooms', 'room', s.room) || {}, b = billOfStay(s.id), ch = chargesOf(s.id), pays = paymentsOf(s.id).slice();
    if (s.booking) bookingPays(s.booking).forEach(function (p) { if (Number(p.amount) > 0) pays.unshift({ at: p.at, amount: p.amount, method: p.method, ref: p.ref, by: p.by, note: 'Advance · booking ' + s.booking }); });
    var ids = db.all('guestids').filter(function (x) { return x.stay === s.id && !x.removed; });
    var row = function (k, v) { return v === '' || v == null ? '' : '<tr><th>' + hx(k) + '</th><td>' + hx(v) + '</td></tr>'; };
    var body = '<h1>Nikadi Guest House · Stay record</h1><p class="s">Room ' + hx(s.room) + ' · ' + hx(s.guest) + ' · ' + hx(s.status) + '</p>' +
      '<table>' + row('Room', s.room + (r0.type ? ' · ' + r0.type : '')) + row('Guest', [s.title, s.guest].filter(Boolean).join(' ')) + row('Phone', s.phone) + row('Email', s.email) + row('Address', s.address) +
      row('Company / GSTIN', [s.company, s.gstin].filter(Boolean).join(' · ')) + row('Guests in room', s.guests) + row('Other guests', companionsOut(s.companions).join(', ')) +
      row('Check-in', dd(s.checkin) + (s.inAt ? ' · arrived ' + tm(s.inAt) : '')) + row('Room given by', s.inBy) +
      row(s.status === 'Checked out' ? 'Check-out' : 'Check-out (planned)', dd(s.checkout) + (s.outAt ? ' · left ' + tm(s.outAt) : '')) + row('Checked out by', s.outBy) +
      (legsOf(s).length > 1 ? row('Rooms during the stay', legsOf(s).filter(function (g) { return g.nights > 0; }).map(function (g) { return 'Room ' + g.room + ': ' + dd(g.from) + ' to ' + dd(g.to) + ', ' + g.nights + ' × ' + rupees(g.rate) + (g.done ? '' : ' (planned)'); }).join(' · ')) : '') +
      row('Nights', s.nights) + row('Rate per night', rupees(s.rate) + (s.rateNote ? ' · ' + s.rateNote : '')) + row('From booking', s.booking) + row('Bill no.', b ? b.no : '') +
      row('ID copies', ids.length ? idCount(ids) + (idCount(ids) === 1 ? ' ID' : ' IDs') + ' saved in this folder (' + ids.map(function (x) { return x.label; }).join(', ') + ')' : 'None saved') + row('Notes', s.notes) + '</table>' +
      '<h2>Items given</h2>' + (ch.length ? '<table class="l"><tr><th>When</th><th>Item</th><th>Qty</th><th>Amount</th><th>By</th></tr>' + ch.map(function (c) {
        return '<tr><td>' + hx(tm(c.at)) + '</td><td>' + hx(c.item) + (c.free === 'Yes' ? ' (free' + (c.note ? ', ' + hx(c.note) : '') + ')' : '') + '</td><td>' + hx(Number(c.mats) > 0 ? c.mats + ' × ' + matNights(c) + (matNights(c) > 1 ? ' nights' : ' night') : c.qty) + '</td><td>' + (c.free === 'Yes' ? '₹0' : hx(rupees(c.total))) + '</td><td>' + hx(c.by) + '</td></tr>';
      }).join('') + '</table>' : '<p>None</p>') +
      '<h2>Payments</h2>' + (pays.length ? '<table class="l"><tr><th>When</th><th>Amount</th><th>Method</th><th>Ref. no.</th><th>Taken by</th></tr>' + pays.map(function (p) {
        return '<tr><td>' + hx(tm(p.at)) + '</td><td>' + (Number(p.amount) < 0 ? 'Refund ' + hx(rupees(-p.amount)) : hx(rupees(p.amount))) + '</td><td>' + hx(p.method) + (p.note ? ' · ' + hx(p.note) : '') + '</td><td>' + hx(p.ref) + '</td><td>' + hx(p.by) + '</td></tr>';
      }).join('') + '</table>' : '<p>None</p>') +
      '<table class="t">' + row('Room total', rupees(s.roomTotal)) + row('Extras', rupees(s.extras)) + row('Paid', rupees(s.paid)) + (boughtOf(s.id).length ? row('Purchased for the guest (no GST)', rupees(boughtOf(s.id).reduce(function (a, p) { return a + Number(p.amount || 0); }, 0)) + (buyDue(s.id) ? ', ' + rupees(buyDue(s.id)) + ' not paid' : ', paid')) : '') + (function (b) { return row(b < 0 ? 'Refund due' : 'Balance due', rupees(Math.abs(b))); })((Number(s.balance) || 0) + buyDue(s.id)) + '</table>';
    var html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:10.5pt;color:#222;margin:28px}h1{font-size:16pt;margin:0}h2{font-size:12pt;margin:18px 0 6px}.s{color:#666;margin:4px 0 14px}' +
      'table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:4px 6px;border-bottom:1px solid #ddd;vertical-align:top}th{width:32%;color:#555;font-weight:normal}.l th{width:auto;background:#f3f1ec}.t{margin-top:14px;width:50%}</style></head><body>' +
      body + '<p class="s" style="margin-top:20px">Saved by the Nikadi Staff app on ' + hx(tm(stamp())) + '.</p></body></html>';
    var nights = [], n = Number(s.nights) || nightsBetween(s.checkin, s.checkout);
    for (var i = 1; i < n; i++) nights.push({ date: addDays(s.checkin, i), name: 'Room ' + s.room + ' · ' + s.guest + ' · night ' + (i + 1) + ' of ' + n + ' → bill, IDs and details saved in ' + dd(s.checkin) });
    return { id: s.id, room: s.room, guest: s.guest, checkin: s.checkin, checkout: s.checkout, nights: n, status: s.status,
      folderName: 'Room ' + s.room + ' · ' + s.guest + ' · ' + n + (n > 1 ? ' nights' : ' night') + (s.status === 'Checked out' ? '' : ' (staying)'),
      html: html, key: body.length + ':' + hash(body), notes: nights };
  }
  function hash(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return String(h); }
  /* the stay's Drive folder (made now if it does not exist yet), for the ID copies */
  function stayFolder(s) {
    if (!hooks.stayFolder) return '';
    archiveMark(s.id);
    var a = find('archive', 'stay', s.id);
    if (a.folder && a.cin === s.checkin) return a.folder;
    var f = hooks.stayFolder(stayRecord(s), a.folder || '');
    db.set('archive', a, { folder: f, cin: s.checkin });
    return f;
  }
  function archiveRun(limit) {
    if (!hooks.archive) return [];
    var list = db.all('archive');
    if (!list.length) db.all('stays').forEach(function (s) { archiveMark(s.id); }); // first run: file every stay we already have
    var done = [];
    db.all('archive').filter(function (a) { return a.dirty; }).sort(function (x, y) { return x.dirty < y.dirty ? -1 : 1; }).slice(0, limit || 8).forEach(function (a) {
      var mark = a.dirty, s = find('stays', 'id', a.stay);
      if (!s) { db.set('archive', a, { dirty: '' }); return; }
      try {
        var rec = stayRecord(s), b = billOfStay(s.id);
        rec.billPdf = b && b.pdf && String(b.pdf) !== String(a.billAt) ? pdfOf(b.id) : null;
        rec.billName = b ? 'Bill ' + String(b.no).replace(/\//g, '-') + '.pdf' : '';
        rec.ids = db.all('guestids').filter(function (x) { return x.stay === s.id && !x.removed && x.file; });
        var out = hooks.archive(rec, { folder: a.folder, cin: a.cin, details: a.details, key: a.key, bill: a.bill, notes: a.notes ? JSON.parse(a.notes) : {} });
        rec.ids.forEach(function (x) { if (x.folder !== out.folder) db.set('guestids', x, { folder: out.folder }); });
        var p = { folder: out.folder, cin: s.checkin, details: out.details, key: rec.key, bill: out.bill || a.bill, notes: JSON.stringify(out.notes || {}), at: stamp(), error: '' };
        if (rec.billPdf) p.billAt = String(b.pdf);
        var now = find('archive', 'stay', s.id); if (now && now.dirty === mark) p.dirty = '';
        db.set('archive', a, p); done.push(s.id);
      } catch (e) { db.set('archive', a, { error: stamp() + ' ' + String(e && e.message || e).slice(0, 120) }); }
    });
    return done;
  }

  function billInfo(s, b) {
    if (!b) return null;
    return { stay: s.id, no: b.data.no, id: b.data.id, url: b.data.url, sent: b.row.sent, email: s.email || '', phone: s.phone, gstin: s.gstin || '', company: s.company || '', title: s.title || '',
      address: s.address || '', name: s.guest, status: b.row.status || '', sendAt: b.row.sendAt || '', hasPdf: !!b.row.pdf, edited: b.row.edited || '', wa: b.row.wa || '', data: b.data };
  }
  function billFields(s, req) {
    var p = {};
    if (req.email != null) { p.email = text(req.email, 80); if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) fail('invalid_email'); }
    if (req.gstin != null) { p.gstin = text(req.gstin, 15).toUpperCase(); if (p.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(p.gstin)) fail('invalid_gstin'); }
    if (req.company != null) p.company = text(req.company, 120);
    if (req.address != null) p.address = text(req.address, 240);
    if (req.name != null) { p.guest = personName(req.name, 80); if (!p.guest) fail('name_required'); }
    if (req.title != null) { p.title = String(req.title); if (['', 'Mr.', 'Ms.', 'Mrs.', 'Dr.'].indexOf(p.title) < 0) fail('bad_title'); }
    if (Object.keys(p).length) db.set('stays', s, p);
    return Object.keys(p).length > 0;
  }
  /* ---- GST number → company name and address (owner, 29 Dec 2026). Every number is looked up once and kept for 60 days, so repeat guests cost nothing. ---- */
  var GST_STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh' };
  function gstCheck(g) { // the 15th character is worked out from the first 14: finds typing mistakes without asking anyone
    var c = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', t = 0;
    for (var i = 0; i < 14; i++) { var n = c.indexOf(g[i]) * (i % 2 ? 2 : 1); t += Math.floor(n / 36) + n % 36; }
    return c[(36 - t % 36) % 36] === g[14];
  }
  function gstOwn(g) { var l = db.all('stays').filter(function (x) { return x.gstin === g && x.company; }), x = l[l.length - 1]; return x ? { gstin: g, name: x.company, other: '', address: x.address || '', status: '', state: GST_STATES[g.slice(0, 2)] || '', from: 'before' } : null; }
  function checkedOut(req) { var s = stay(req.id); if (s.status !== 'Checked out') fail('not_checked_out'); return s; }

  /* ---- staff attendance (log-in / log-out with location) ---- */
  function cfgGet(k) { var r = find('config', 'key', k); return r ? r.value : ''; }
  function cfgSet(k, v) { var r = find('config', 'key', k); if (r) db.set('config', r, { value: String(v) }); else db.add('config', { key: k, value: String(v) }); }
  function home() { var v = String(cfgGet('home') || '').split(','); return v.length >= 2 && !isNaN(+v[0]) && !isNaN(+v[1]) && v[0] !== '' ? { lat: +v[0], lng: +v[1], radius: +(v[2] || DESK_ATTEND_RADIUS) } : null; }
  function metres(a, b) {
    var R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(x)));
  }
  function readLoc(req) {
    var l = req.loc || {}, lat = Number(l.lat), lng = Number(l.lng), acc = Math.round(Number(l.acc) || 0);
    var dev = text(req.device, 80);
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) || (lat === 0 && lng === 0)) {
      var why = { denied: 'Location blocked', unavailable: 'Location not available', timeout: 'Location timed out' }[String(req.locErr || '')] || 'No location';
      return { place: why, lat: '', lng: '', acc: '', device: dev };
    }
    var h = home(), place;
    if (!h) place = 'Location saved (guest house spot not set)';
    else { var m = metres(h, { lat: lat, lng: lng }); place = m <= h.radius + Math.min(acc, 1500) ? 'At the guest house' : (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m') + ' away'; }
    return { place: place, lat: lat, lng: lng, acc: acc, device: dev };
  }
  function minutesBetween(a, b) { function ms(x) { x = String(x || ''); return new Date(x.slice(0, 10) + 'T' + (x.slice(11, 19) || '00:00:00')).getTime(); } var d = (ms(b) - ms(a)) / 60000; return isNaN(d) ? 9999 : Math.abs(d); }
  function tokenKey(t) { return String(t || '').slice(-14); }
  function openEntries(name) { return db.all('attendance').filter(function (a) { return a.name === name && !a.outAt; }); }
  function closeEntry(a, how, at, loc) {
    var p = { outAt: at || a.lastSeen || a.inAt, outHow: how };
    if (loc) { p.outPlace = loc.place; p.outLat = loc.lat; p.outLng = loc.lng; p.outAcc = loc.acc; p.outDevice = loc.device; }
    db.set('attendance', a, p);
  }
  function workdayEnd() { var d = ist(Date.now() + (ist().getUTCHours() < 4 ? 0 : 864e5)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' 04:00'; }
  function seen(me, token) { // keeps "last active" so a forgotten log-out still shows when they stopped
    if (DESK_ATTEND_ROLES.indexOf(me.role) < 0) return;
    try {
      var k = tokenKey(token), a = db.all('attendance').filter(function (x) { return x.session === k && !x.outAt; })[0];
      if (a && (!a.lastSeen || plusHours(a.lastSeen, 0.17) < stamp())) db.set('attendance', a, { lastSeen: stamp() });
    } catch (e) {}
  }

  var api = {};

  api.login = function (req) {
    var fails = Number(db.kvGet('pin_fails') || 0);
    if (fails >= 10) fail('too_many_attempts');
    var pin = String(req.pin || '').replace(/\D/g, '');
    var person = db.all('staff').filter(function (p) { return yes(p.active) && String(p.pin) === pin && pin.length >= 4; })[0];
    if (!person) { db.kvSet('pin_fails', String(fails + 1), 900); fail('wrong_pin'); }
    if (ROLES.indexOf(person.role) < 0) fail('bad_role');
    var token = id('T') + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    var d = ist(Date.now() + 30 * 864e5), attend = DESK_ATTEND_ROLES.indexOf(person.role) >= 0;
    db.add('sessions', { token: token, name: person.name, role: person.role,
      expires: attend ? workdayEnd() : d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' 00:00' });
    var where = null;
    if (attend) {
      openEntries(person.name).forEach(function (a) { closeEntry(a, 'No log-out (closed at next log-in)'); });
      var L = readLoc(req);
      db.add('attendance', { id: id('A'), name: person.name, role: person.role, inAt: stamp(), inPlace: L.place, inLat: L.lat, inLng: L.lng, inAcc: L.acc, inDevice: L.device,
        outAt: '', outPlace: '', outLat: '', outLng: '', outAcc: '', outDevice: '', outHow: '', lastSeen: stamp(), session: tokenKey(token) });
      where = L.place;
    }
    var lead = person.role2 && ROLES.indexOf(person.role2) >= 0 && ROLES.indexOf(person.role2) < ROLES.indexOf(person.role) ? person.role2 : person.role;
    var two = person.role2 && person.role2 !== person.role && ROLES.indexOf(person.role2) >= 0 ? [person.role, person.role2].sort(function (a, b) { return ROLES.indexOf(a) - ROLES.indexOf(b); }) : null;
    return { token: token, me: two ? { name: person.name, role: lead, two: two } : { name: person.name, role: lead }, attendance: where };
  };

  api.logout = function (req) {
    var s = find('sessions', 'token', req.token);
    if (s && DESK_ATTEND_ROLES.indexOf(s.role) >= 0) {
      var k = tokenKey(req.token), L = readLoc(req);
      db.all('attendance').filter(function (a) { return a.session === k && !a.outAt; }).forEach(function (a) { closeEntry(a, 'Logged out', stamp(), L); });
    }
    if (s) db.set('sessions', s, { expires: '2000-01-01 00:00' });
    return {};
  };

  /* one-time: toilet paper shows in Add item (owner's request, 26 Nov); it stays a stock item, ₹0 until the owner sets a price */
  function ensureToiletPaper() {
    if (cfgGet('toiletSell') === '1') return;
    cfgSet('toiletSell', '1');
    var it = find('items', 'item', 'Toilet roll');
    if (it) { if (it.sell !== 'Yes' || it.active !== 'Yes') db.set('items', it, { sell: 'Yes', active: 'Yes' }); }
    else db.add('items', { item: 'Toilet roll', price: 0, track: 'Yes', stock: 0, low: 20, active: 'Yes', sell: 'Yes' });
  }
  /* one-time: use-and-throw plates, glasses, spoons, forks (owner, 28 Dec 2026). Folder "Others" in Stock, free for the guest, counted. */
  var THROWAWAY = ['Paper plates', 'Paper glass', 'Wooden spoon', 'Wooden fork'];
  function ensureThrowaway() {
    if (cfgGet('throwaway') === '1') return;
    cfgSet('throwaway', '1');
    THROWAWAY.forEach(function (n) { if (!find('items', 'item', n)) db.add('items', { item: n, price: 0, track: 'Yes', stock: 0, low: 20, active: 'Yes', sell: 'Yes', group: 'Others' }); });
  }
  /* Others: what is gone today and this month (stock log, without counts and purchases), what each room has now, and the last ones given */
  function othersView() {
    var names = {}, t = today(), m = t.slice(0, 7), out = { gone: {}, rooms: [], recent: [] };
    db.all('items').forEach(function (i) { if (i.group === 'Others') { names[i.item] = 1; out.gone[i.item] = { today: 0, month: 0 }; } });
    db.all('stocklog').forEach(function (l) {
      if (!names[l.item] || String(l.at).slice(0, 7) !== m) return; var n = Number(l.change) || 0, why = String(l.reason);
      if (/^(Counted: |Expense removed)/.test(why) || (n > 0 && !/^(Charge removed|Charge corrected|Check-in reversed)/.test(why))) return;
      out.gone[l.item].month -= n; if (String(l.at).slice(0, 10) === t) out.gone[l.item].today -= n;
    });
    var cs = db.all('charges').filter(function (c) { return names[c.item] && !c.removed; });
    db.all('rooms').forEach(function (r) {
      if (r.status !== 'Occupied' || !r.stay) return; var q = {}, any = false;
      cs.forEach(function (c) { if (c.stay === r.stay) { q[c.item] = (q[c.item] || 0) + Number(c.qty); any = true; } });
      if (any) out.rooms.push({ room: r.room, items: q });
    });
    out.rooms.sort(function (a, b) { return a.room - b.room; });
    var by = {};
    cs.slice(-160).forEach(function (c) { var k = c.stay + '|' + c.at + '|' + c.by; if (!by[k]) { by[k] = { at: c.at, room: c.room, by: c.by, items: {} }; out.recent.push(by[k]); } by[k].items[c.item] = (by[k].items[c.item] || 0) + Number(c.qty); });
    out.recent = out.recent.slice(-20).reverse();
    return out;
  }
  /* one-time price changes asked by the owner (28 Nov 2026): extra mattress ₹500 → ₹1,000 */
  function priceFix() {
    if (cfgGet('priceFix') === '2026-11-28') return;
    var it = find('items', 'item', 'Extra mattress'); if (it && Number(it.price) === 500) db.set('items', it, { price: 1000 });
    cfgSet('priceFix', '2026-11-28');
  }
  /* items whose price any staff member can set when adding (extra mattress is negotiated; late check-out has steps up to the full room price) */
  var DESK_OPEN_PRICE = ['Extra mattress', 'Late checkout'];
  api.state = function (req) {
    var me = auth(req), mgr = isMgr(me), t = today();
    me.perm = me.role === 'Owner' ? PERM_AREAS.slice() : perms(me).slice(); delete me._perm; // the app shows only these pages
    ensureToiletPaper(); ensureThrowaway(); priceFix(); holdsTidy();
    if (me.role === 'Laundry') return { me: me, today: t, now: stamp(), rooms: [], items: [], toBuy: [], stocklog: [], arrivals: [], hk: { stay: [], out: [] }, methods: METHODS, pending: 0, approvals: 0, myRequests: 0, waNew: 0,
      laundryNew: db.all('laundry').filter(function (x) { return x.status === 'At laundry' || x.status === 'Part returned'; }).length + clothTodo(me) };
    var stays = {};
    db.all('stays').forEach(function (s) { if (s.status === 'In house') stays[s.id] = s; });
    var arriving = {};
    db.all('bookings').forEach(function (b) {
      if (b.status === 'Confirmed' && b.checkin <= t && b.checkout > t) roomList(b.rooms).forEach(function (n) { arriving[n] = b; });
    });
    /* who comes next into a room that is not free yet: today only (shown by a button on the Rooms page, owner 30 Dec 2026) */
    var nextIn = {};
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Confirmed' || b.checkin > t || b.checkout <= t) return;
      roomList(b.rooms).forEach(function (n) { var x = nextIn[n], late = b.checkin < t ? 1 : 0; if (!x || late < x.late || (late === x.late && b.checkin < x.b.checkin)) nextIn[n] = { b: b, late: late }; });
    });
    var owedBuy = buyDueMap(), seeGuest = can(me, 'guest'), shiftIn = {}, shiftOut = {};
    Object.keys(stays).forEach(function (k) { var g = legNext(stays[k]); if (!g) return; shiftOut[k] = { room: g.room, on: g.from }; if (g.from <= t) shiftIn[g.room] = { s: stays[k], g: g }; });
    var rooms = db.all('rooms').map(function (r) {
      var o = { room: r.room, type: r.type, beds: r.beds, status: r.status, updated: r.updated, by: r.by };
      var ab = arriving[r.room];
      if (ab && !(r.stay && stays[r.stay])) o.arriving = { id: ab.id, guest: !seeGuest ? '' : mgr ? ab.guest : String(ab.guest || '').split(/\s+/)[0], late: ab.checkin < t, comp: ab.comp || '' };
      if (mgr) o.rate = r.type ? rateNow(r.type, t) : r.rate;
      var s = r.stay && stays[r.stay], nx = nextIn[r.room] && nextIn[r.room].b;
      if (nx && (r.status === 'Needs cleaning' || (s && (s.checkout <= t || (shiftOut[s.id] && shiftOut[s.id].on <= t))))) o.next = { guest: !seeGuest ? '' : mgr ? nx.guest : String(nx.guest || '').split(/\s+/)[0], guests: nx.guests, late: nx.checkin < t, comp: nx.comp || '' };
      var si = shiftIn[r.room];
      if (si) o.shiftIn = { stay: si.s.id, from: Number(si.s.room), on: si.g.from, guest: !seeGuest ? '' : mgr ? si.s.guest : String(si.s.guest || '').split(/\s+/)[0], guests: si.s.guests };
      if (s) {
        o.stay = { id: s.id, guest: !seeGuest ? '' : mgr ? s.guest : String(s.guest || '').split(/\s+/)[0], guests: s.guests, checkin: s.checkin, checkout: s.checkout,
          leavesToday: s.checkout <= t, comp: s.comp || '', rate: Number(s.rate) || 0 }; // rate: for the late check-out step 'full room price'
        if (mgr) o.stay.balance = Number(s.balance || 0) + (owedBuy[s.id] || 0);
        if (shiftOut[s.id]) o.stay.shift = shiftOut[s.id];
        var sv = serviceView(s); if (sv) o.service = { day: sv.day, of: sv.of, done: sv.done ? { by: sv.done.by, at: sv.done.at } : null };
      }
      return o;
    }).sort(function (a, b) { return a.room - b.room; });
    var items = db.all('items').filter(function (i) { return yes(i.active); }).map(function (i) {
      var df = dailyFree().filter(function (d) { return d.item === i.item; })[0];
      var o = { item: i.item, track: yes(i.track), stock: i.stock, low: i.low, sell: sellable(i), group: i.group || '' };
      o.daily = df ? df.qty : 0;
      if (mgr) o.price = i.price;
      o.charged = Number(i.price) > 0; // staff don't see prices, but must know what goes on the bill (owner, 8 Dec 2026)
      return o;
    });
    var bks = db.all('bookings');
    var reqs = db.all('requests');
    me.canApprove = canApprove(me);
    var out = { typeRates: true, cancelEdit: true, me: me, today: t, now: stamp(), hk: { stay: DESK_HK_STAY, out: DESK_HK_OUT }, compHosts: DESK_COMP_HOSTS, lateOut: DESK_LATE_OUT, fine: { item: DESK_FINE_ITEM, amount: DESK_FINE_AMOUNT, text: DESK_FINE_TEXT }, rooms: rooms, items: items, methods: METHODS, policy: DESK_POLICY,
      pinWarn: pinWarnings(me),
      approvals: canApprove(me) ? reqs.filter(function (r) { return r.status === 'Pending'; }).length : 0,
      backToReady: true, waAuto: waAutoOn(), waConsent: true, waToSend: mgr ? waKitCount() : 0,
      laundryOpen: laundryPending(me), couponsOpen: isMgr(me) ? couponsOpen() : [], owes: isMgr(me) ? owesNow().filter(function (x) { return x.owed; }).map(function (x) { return { shop: x.shop, owed: x.owed }; }) : [],
      laundryNew: (mgr ? db.all('laundry').filter(function (x) { return x.status === 'Waiting for approval' || x.status === 'Return to check'; }).length : 0) + clothTodo(me),
      myRequests: me.role === 'Receptionist' ? reqs.filter(function (r) { return r.status === 'Pending' && r.by === me.name; }).length : 0,
      stocklog: db.all('stocklog').slice(-15).reverse(), others: othersView(),
      linen: linenAll().filter(function (i) { return yes(i.active); }).map(function (i) { return linenView(i, me); }), linenGroups: DESK_LINEN_GROUPS,
      toBuy: items.filter(function (i) { return i.track && Number(i.stock) < Number(i.low); }).map(function (i) { return { item: i.item, stock: i.stock, low: i.low, buy: Math.max(1, Number(i.low) * 2 - Number(i.stock)) }; }),
      pending: bks.filter(function (b) { return b.status === 'Pending'; }).length,
      online: mgr ? bks.filter(function (b) { return b.cancelAsk && (b.status === 'Pending' || b.status === 'Confirmed') || b.status === 'Pending' && b.checkout > t && (b.payRef || (isOnline(b) && String(b.created).slice(0, 10) >= addDays(t, -1))); }).map(function (b) { return { id: b.id, guest: b.guest, checkin: b.checkin, checkout: b.checkout, rooms: b.roomsNeeded, full: b.payFull === 'Yes', cancel: !!b.cancelAsk, paid: b.payRef && b.status === 'Pending' ? Number(b.payAmt || 0) : 0, at: b.cancelAsk || (b.payRef ? b.payAt : b.created) }; }).sort(function (a, b) { return b.cancel - a.cancel || (b.paid > 0) - (a.paid > 0) || (a.at < b.at ? 1 : -1); }) : [],
      dummy: dummyGet(),
      regNew: mgr ? db.all('regs').filter(function (r) { return r.status === 'New'; }).length : 0,
      waNew: mgr ? db.all('wachats').filter(function (c) { return Number(c.unread) > 0 || c.important; }).length : 0,
      arrivals: bks.filter(function (b) { return b.status === 'Confirmed' && b.checkin <= t; }).map(function (b) { return bookingView(b, me); }) };
    if (mgr) {
      var pays = db.all('payments').filter(function (p) { return String(p.at).slice(0, 10) === t && p.method !== FROM_ADV && !p.voided; });
      var byMethod = {};
      METHODS.forEach(function (m) { byMethod[m] = 0; });
      pays.forEach(function (p) { byMethod[p.method] = (byMethod[p.method] || 0) + Number(p.amount || 0); });
      var inHouse = Object.keys(stays).map(function (k) { return stays[k]; }), buyIn = 0;
      db.all('purchases').forEach(function (p) { if (!p.removed) buyPays(p).forEach(function (x) { if (String(x.at).slice(0, 10) === t) { buyIn += Number(x.amount || 0); byMethod[x.method] = (byMethod[x.method] || 0) + Number(x.amount || 0); } }); });
      out.summary = {
        collected: pays.reduce(function (a, p) { return a + Number(p.amount || 0); }, 0) + buyIn, byMethod: byMethod,
        bought: buyIn,
        outstanding: parties(inHouse).reduce(function (a, g) { return a + Math.max(0, g.reduce(function (n, s) { return n + Number(s.balance || 0) + (owedBuy[s.id] || 0); }, 0)); }, 0), // one guest with several rooms counts as one
        guests: inHouse.reduce(function (a, s) { return a + Number(s.guests || 0); }, 0)
      };
      out.cash = cashSums(me);
      out.recent = db.all('stays').filter(function (s) { return s.status === 'Checked out'; }).slice(-15).reverse().map(function (s) {
        return { id: s.id, room: s.room, guest: s.guest, checkin: s.checkin, checkout: s.checkout, roomTotal: s.roomTotal, extras: s.extras, paid: s.paid, balance: Number(s.balance || 0) + (owedBuy[s.id] || 0) };
      });
    }
    return out;
  };

  /* Is this phone number a Nikadi member? (shows the level, member rates and perks at check-in) */
  api.member = function (req) {
    auth(req);
    var ph = phoneNorm(req.phone);
    if (!ph) return { member: null };
    return { member: memberOf(ph) };
  };

  api.stay = function (req) {
    var me = auth(req);
    return { stay: stayView(stay(req.id), me) };
  };

  api.checkIn = function (req) {
    var me = auth(req); needMgr(me);
    var r = room(req.room);
    if (r.status !== 'Ready') fail(r.status === 'Occupied' ? 'room_occupied' : 'room_not_clean');
    var guest = personName(req.guest, 80); if (!guest) fail('name_required');
    var guests = Math.round(Number(req.guests)); if (!(guests >= 1 && guests <= DESK_MAX_GUESTS)) fail('max_guests');
    var cin = String(req.checkin || today()), cout = String(req.checkout || '');
    if (!isYmd(cin) || !isYmd(cout)) fail('bad_dates');
    if (dayNum(cout) <= dayNum(cin)) fail('bad_dates');
    var comp = req.comp ? String(req.comp) : '';
    if (comp && DESK_COMP_HOSTS.indexOf(comp) < 0) fail('comp_host');
    var rate = comp ? 0 : money(req.rate); if (!comp && !(rate > 0)) fail('rate_required');
    var adv = comp || req.advance === '' || req.advance == null ? 0 : money(req.advance); if (isNaN(adv)) fail('invalid_amount');
    var advL = adv > 0 ? payList(req, adv) : [];
    var disc = comp ? { discKind: '', discVal: 0 } : discIn(req, null);
    if (!req.newOk) { var sm = sameAs({ guest: guest, phone: phoneOk(req.phone), checkin: cin, checkout: cout }, '', '').filter(function (x) { return x.status !== 'Checked in'; }); if (sm.length) return { same: sm }; }
    var clash = roomClash(r.room, cin, cout); if (clash) clashFail(r.room, clash);
    var rnote = text(req.rateNote, 160), mm = comp || isMemNote(rnote) ? null : memPct(phoneOk(req.phone)); // a member on the usual price gets the member price
    if (mm && usualRates(roomTypes([r.room]), cin, cout).concat([Number(r.rate)]).indexOf(rate) >= 0) { rate = Math.round(rate * (100 - mm.d) / 100); rnote = memNote(mm.mem); }
    var s = db.add('stays', { id: id('S'), room: r.room, guest: guest, phone: phoneOk(req.phone), guests: guests, checkin: cin, checkout: cout,
      nights: nightsBetween(cin, cout), rate: rate, discKind: disc.discKind, discVal: disc.discVal, rateNote: rnote, status: 'In house', roomTotal: 0, extras: 0, paid: 0, balance: 0,
      notes: text(req.notes, 300), inBy: me.name, inAt: stamp(), outBy: '', outAt: '', booking: '', companions: companionsIn(req.companions, guests), comp: comp, compRef: comp ? text(req.compRef, 120) : '',
      waOk: consent(req.waOk), waOffers: consent(req.waOk) === 'Yes' ? consent(req.waOffers) : 'No' });
    if (adv > 0) {
      advL.forEach(function (x) { db.add('payments', { id: id('P'), at: stamp(), stay: s.id, room: r.room, amount: x.amount, method: x.method, note: 'Paid at check-in', by: me.name, booking: '', ref: x.ref }); });
    }
    recompute(s);
    db.set('rooms', r, { status: 'Occupied', stay: s.id, updated: stamp(), by: me.name });
    freeWater(r.room, me.name, s.id);
    if (req.kit && KITS[req.kit]) giveKit(s, req.kit, req.kitQty || (req.kit === 'Morning kit' ? 1 : guests), me.name);
    welcomeMsgs(s);
    return { stay: stayView(s, me) };
  };

  api.updateStay = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id), rt0 = s.roomTotal;
    lockedOut(me, s);
    var p = {};
    if (req.guest != null) { p.guest = personName(req.guest, 80); if (!p.guest) fail('name_required'); }
    if (req.phone != null) p.phone = phoneOk(req.phone);
    if (req.guests != null) { p.guests = Math.round(Number(req.guests)); if (!(p.guests >= 1 && p.guests <= DESK_MAX_GUESTS)) fail('max_guests'); }
    if (req.rate != null && !s.comp) { p.rate = money(req.rate); if (!(p.rate > 0)) fail('rate_required'); }
    if (req.compRef != null && s.comp) p.compRef = text(req.compRef, 120);
    if (req.rateNote != null) p.rateNote = text(req.rateNote, 160);
    if (req.notes != null) p.notes = text(req.notes, 300);
    var askedNow = false;
    if (req.waOk != null) { p.waOk = consent(req.waOk); askedNow = p.waOk === 'Yes' && s.waOk !== 'Yes'; if (p.waOk !== 'Yes') p.waOffers = 'No'; }
    if (req.waOffers != null && (p.waOk || s.waOk) === 'Yes') p.waOffers = consent(req.waOffers);
    if (req.companions != null) p.companions = companionsIn(req.companions, p.guests != null ? p.guests : s.guests);
    var cin = req.checkin != null ? String(req.checkin) : s.checkin, cout = req.checkout != null ? String(req.checkout) : s.checkout;
    if (!isYmd(cin) || !isYmd(cout) || dayNum(cout) <= dayNum(cin)) fail('bad_dates');
    p.checkin = cin; p.checkout = cout; p.nights = nightsBetween(cin, cout);
    if (req.discKind != null && !s.comp) { var ds = discIn(req, s); p.discKind = ds.discKind; p.discVal = ds.discVal; }
    var discNew = p.discKind != null && !discSame(p, s);
    /* a stay in more than one room: the rate belongs to a room (legRates = one rate for each, in order; a plain rate = the room they are in now) */
    var raw = legsRaw(s), many = raw.length > 1, legSay = '';
    if (many && !s.comp) {
      raw.forEach(function (g, i) {
        var v = Array.isArray(req.legRates) ? money(req.legRates[i]) : i === legNow(raw) && p.rate != null ? p.rate : Number(g.p);
        if (!(v > 0)) fail('rate_required');
        if (v !== Number(g.p)) { legSay += (legSay ? ', ' : '') + 'room ' + g.r + ' from ₹' + g.p + ' to ₹' + v; g.p = v; }
      });
      p.rate = Number(raw[legNow(raw)].p);
    }
    if (discNew || legSay || p.rate != null && Number(p.rate) !== Number(s.rate)) {
      var g0 = gate(me, 'updateStay', req, 'Room ' + s.room + ' · ' + s.guest + ': ' + (discNew ? 'discount from ' + discSay(s) + ' to ' + discSay(p) : legSay ? 'change rate per night: ' + legSay : 'change rate from ₹' + s.rate + ' to ₹' + p.rate + ' per night'));
      if (g0) return g0;
    }
    /* the phone number was added or changed and it is a member's: the usual price becomes the member price by itself */
    if (p.phone && p.phone !== s.phone && !s.comp && !many && s.status === 'In house' && p.rate == null && !isMemNote(p.rateNote != null ? p.rateNote : s.rateNote)) {
      var mu = memPct(p.phone);
      if (mu && usualRates(roomTypes([s.room]), s.checkin, s.checkout).concat([Number(room(s.room).rate)]).indexOf(Number(s.rate)) >= 0) { p.rate = Math.round(Number(s.rate) * (100 - mu.d) / 100); p.rateNote = memNote(mu.mem); }
    }
    var targetRoom = req.room != null ? Number(req.room) : Number(s.room);
    if (s.status === 'Checked out' && cout !== s.checkout && dayNum(cout) > dayNum(today())) fail('checkout_future');
    if (s.status === 'In house' || (s.status === 'Checked out' && (cin !== s.checkin || cout !== s.checkout))) { if (many) {
        raw = raw.filter(function (g) { return g.d || (g.f < cout && g.f >= cin); }); // leaving before a planned shift: no shift any more
        raw[0].f = cin; if (targetRoom !== Number(s.room)) raw[legNow(raw)].r = targetRoom;
      }
      legsClash(s, cin, cout, many ? raw : [{ r: targetRoom, f: cin, p: 0, d: 1 }]);
    }
    if (many) p.legs = legsPack(raw);
    if (req.room != null && Number(req.room) !== Number(s.room)) {
      if (s.status !== 'In house') fail('not_in_house');
      var to = room(req.room); if (to.status !== 'Ready') fail(to.status === 'Occupied' ? 'room_occupied' : 'room_not_clean');
      var from = room(s.room);
      db.set('rooms', from, { status: req.fromReady ? 'Ready' : 'Needs cleaning', stay: '', updated: stamp(), by: me.name }); // "back to ready": the old room was not used
      db.set('rooms', to, { status: 'Occupied', stay: s.id, updated: stamp(), by: me.name });
      p.room = to.room;
      p.notes = text((p.notes != null ? p.notes : s.notes) + ' · Moved from room ' + from.room + ' on ' + today(), 300);
    }
    var bf = {}; ['gstin', 'company', 'address', 'email'].forEach(function (k) { if (req[k] != null) bf[k] = req[k]; });
    if (!s.comp && Object.keys(bf).length) billFields(s, bf); // company / GST details added while the guest is staying
    if (!s.comp && bf.gstin != null && String(s.gstin || '')) partyOf(s).forEach(function (o) { if (o.id !== s.id && o.status === 'In house' && !o.gstin) billFields(o, { gstin: s.gstin, company: s.company || '', address: s.address || '' }); }); // one bill for several rooms: the same company on all of them
    db.set('stays', s, p);
    recompute(s);
    afterChange(s, me, rt0);
    if (askedNow && s.status === 'In house') welcomeMsgs(s); // the guest agreed later: welcome now
    return { stay: stayView(s, me) };
  };

  /* ---- Extend a stay or shift the guest to another room (owner, 30 Dec 2026) ----
     mode 'extend': `nights` more, in the same room, or in `room`. mode 'shift': from the night `from` till check-out in `room`.
     same = keep the price the guest pays now, otherwise `rate`. now = the guest moves at once (the room must be Ready). */
  function shiftUsual(s, type, from, to) {
    var std = Math.round(avgNight(roomTypeKey(type) || 'Deluxe Double', from, to)), mm = isMemNote(s.rateNote) ? memPct(s.phone) : null;
    return mm ? Math.round(std * (100 - mm.d) / 100) : std;
  }
  function shiftRange(s, req) {
    var a, b;
    if (req.mode === 'extend') { var n = Math.round(Number(req.nights)); if (!(n >= 1 && n <= 60)) fail('bad_nights'); a = s.checkout; b = addDays(s.checkout, n); }
    else { a = String(req.from || ''); b = s.checkout; if (!isYmd(a) || a < s.checkin || a >= b) fail('shift_date'); }
    return { from: a, to: b };
  }
  api.shiftRooms = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id), w = shiftRange(s, req), last = legsOf(s).filter(function (g) { return g.from < w.from || (g.from === s.checkin && g.nights > 0); }).pop() || legsOf(s)[0];
    return { from: w.from, to: w.to, room: last.room, rate: last.rate, rooms: db.all('rooms').map(function (r) {
      var c = roomClash(r.room, w.from, w.to, { stay: s.id, booking: s.booking });
      return { room: Number(r.room), type: r.type, beds: r.beds, status: r.status, free: !c, why: c ? (c.kind === 'booking' ? 'Booked' : 'Staying') + ': ' + c.guest : '', usual: s.comp ? 0 : shiftUsual(s, r.type, w.from, w.to) };
    }).sort(function (a, b) { return a.room - b.room; }) };
  };
  function shiftMove(s, me, fromReady) { // the guest really moves now, into the next planned room
    var L = legsRaw(s), i = legNow(L) + 1, g = L[i]; if (!g) fail('no_shift');
    if (g.f > today()) fail('shift_early');
    var from = room(s.room), to = room(g.r);
    if (to.status !== 'Ready') fail(to.status === 'Occupied' ? 'room_occupied' : 'room_not_clean');
    g.d = 1;
    db.set('rooms', from, { status: fromReady ? 'Ready' : 'Needs cleaning', stay: '', updated: stamp(), by: me.name });
    db.set('rooms', to, { status: 'Occupied', stay: s.id, updated: stamp(), by: me.name });
    db.set('stays', s, { room: to.room, rate: s.comp ? 0 : Number(g.p), legs: legsPack(L), notes: text((s.notes ? s.notes + ' · ' : '') + 'Moved from room ' + from.room + ' to room ' + to.room + ' on ' + today(), 300) });
    recompute(s);
  }
  api.shift = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id); if (s.status !== 'In house') fail('not_in_house');
    var ext = req.mode === 'extend', w = shiftRange(s, req), L = legsRaw(s), k = legNow(L);
    if (!ext) { // a new plan replaces what was planned from that night on
      if (k > 0 && w.from < L[k].f) fail('shift_before');
      L = L.filter(function (g, i) { return i <= k || g.f < w.from; });
    }
    var last = L[L.length - 1], n = req.room ? Number(req.room) : Number(last.r);
    if (n === Number(last.r)) { if (!ext) fail('same_room'); }
    else {
      var r = room(n), rate = s.comp ? 0 : req.same ? Number(last.p) : money(req.rate);
      if (!s.comp && !(rate > 0)) fail('rate_required');
      if (!s.comp && rate !== Number(last.p) && rate !== shiftUsual(s, r.type, w.from, w.to)) {
        var g0 = gate(me, 'shift', req, 'Room ' + s.room + ' · ' + s.guest + ': ' + (ext ? 'extend' : 'shift') + ' to room ' + n + ' from ' + dd(w.from) + ' at ₹' + rate + ' per night (now ₹' + last.p + ')');
        if (g0) return g0;
      }
      L.push(ext ? { r: n, f: w.from, p: rate, x: 1 } : { r: n, f: w.from, p: rate });
    }
    legsClash(s, s.checkin, w.to, L);
    db.set('stays', s, { checkout: w.to, nights: nightsBetween(s.checkin, w.to), legs: legsPack(L) });
    recompute(s);
    var x = legNext(s), moved = false;
    if (req.now && x && x.from <= today()) { shiftMove(s, me, !!req.fromReady); moved = true; }
    return { stay: stayView(s, me), moved: moved };
  };
  api.shiftNow = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id); if (s.status !== 'In house') fail('not_in_house');
    shiftMove(s, me, !!req.fromReady);
    return { stay: stayView(s, me) };
  };
  /* the guest does not shift after all: stays where they are till check-out; nights that were added in the other room are taken off again */
  api.shiftCancel = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id); if (s.status !== 'In house') fail('not_in_house');
    var x = legNext(s); if (!x) fail('no_shift');
    var L = legsRaw(s).filter(function (g) { return g.d; }), out = x.ext ? x.from : s.checkout;
    legsClash(s, s.checkin, out, L);
    db.set('stays', s, { checkout: out, nights: nightsBetween(s.checkin, out), legs: legsPack(L) });
    recompute(s);
    return { stay: stayView(s, me) };
  };

  api.kit = function (req) {
    var me = auth(req), s = stay(req.id);
    if (s.status !== 'In house') fail('not_in_house');
    giveKit(s, req.kit || '', req.qty, me.name);
    recompute(s);
    return { stay: stayView(s, me) };
  };

  api.charge = function (req) {
    var me = auth(req), mgr = isMgr(me), r, s;
    if (req.id) { // add to a guest who already checked out (bill correction)
      s = stay(req.id); if (s.status !== 'Checked out') fail('room_not_occupied'); needApprover(me); r = { room: s.room };
    } else {
      r = room(req.room);
      if (r.status !== 'Occupied' || !r.stay) fail('room_not_occupied');
      s = stay(r.stay);
    }
    if (req.items) { // several use-and-throw things at once: { 'Paper plates': 2, 'Wooden spoon': 2 }
      var list = Object.keys(req.items).map(function (k) { var i = item(k), n = Math.round(Number(req.items[k])); if (i.group !== 'Others' || !yes(i.active)) fail('no_item'); if (!(n >= 0 && n <= 50)) fail('bad_qty'); return { it: i, n: n }; }).filter(function (x) { return x.n > 0; });
      if (!list.length) fail('nothing_chosen');
      list.forEach(function (x) {
        var pr = s.comp || req.free ? 0 : Number(x.it.price) || 0;
        db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: r.room, item: x.it.item, qty: x.n, price: pr, total: pr * x.n, free: pr ? 'No' : 'Yes', note: text(req.note, 120), by: me.name, removed: '' });
        moveStock(x.it, -x.n, pr ? 'Charged to room' : 'Free to room', r.room, me.name);
      });
      recompute(s); afterChange(s, me, s.roomTotal);
      return { room: r.room, given: list.map(function (x) { return { item: x.it.item, qty: x.n, left: x.it.stock }; }) };
    }
    var it = item(req.item);
    var open = mgr || DESK_OPEN_PRICE.indexOf(it.item) >= 0;
    var free = !!req.free || !!s.comp || (!Number(it.price) && !(open && Number(req.price) > 0)); // ₹0 things (toilet roll…) go on the room, never on the bill
    if (!sellable(it) && !free) fail('no_item'); // free-only items (morning kit…) can still be given free
    var qty = Math.round(Number(req.qty || 1)); if (!(qty >= 1 && qty <= 50)) fail('bad_qty');
    var mat = it.item === PER_NIGHT && req.nights != null ? matIn(req, s) : null; if (mat) qty = mat.qty;
    var price = Number(it.price || 0), tot = null;
    if (open && req.price != null && req.price !== '') { price = money(req.price); if (isNaN(price)) fail('invalid_amount'); }
    if (mgr && req.total != null && req.total !== '' && !free) { // what the guest actually paid for all of them (e.g. ₹30 for 2 bottles)
      tot = money(req.total); if (isNaN(tot)) fail('invalid_amount'); price = Math.round(tot / qty * 100) / 100;
    }
    var note = text(req.note, 120);
    if (open && price !== Number(it.price) && !free && !(it.item === DESK_LATE_ITEM && /^(Till |After 12|Full day)/.test(note))) note = text((note ? note + ' · ' : '') + 'Price changed from ₹' + it.price, 160);
    var c = db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: r.room, item: it.item, qty: qty, price: free ? 0 : price,
      total: free ? 0 : tot != null ? tot : price * qty, free: free ? 'Yes' : 'No', note: note, by: me.name, removed: '', mats: mat ? mat.mats : '', till: mat ? mat.till : '', off: mat ? mat.off : '' });
    moveStock(it, -qty, free ? 'Free to room' : (req.id ? 'Added to bill after check-out' : 'Charged to room'), r.room, me.name);
    recompute(s);
    afterChange(s, me, s.roomTotal);
    return { stay: req.id ? stayView(s, me) : undefined, added: { item: it.item, qty: qty, mats: mat ? mat.mats : undefined, nights: mat ? mat.qty / mat.mats : undefined, room: r.room, free: free, total: mgr ? c.total : undefined }, stock: yes(it.track) ? it.stock : null };
  };

  api.editCharge = function (req) {
    var me = auth(req); needMgr(me);
    var c = find('charges', 'id', req.id) || fail('no_charge');
    if (c.removed) fail('no_charge');
    var s = stay(c.stay), it = find('items', 'item', c.item);
    lockedOut(me, s);
    var back = req.remove && req.refundAmount ? money(req.refundAmount) : 0;
    if (isNaN(back)) fail('invalid_amount');
    if (back > 0) {
      if (back > Number(s.paid || 0)) fail('refund_too_much');
      if (METHODS.indexOf(req.method) < 0) fail('method_required');
      if ((req.method === 'UPI' || req.method === 'Bank transfer') && !text(req.ref, 40)) fail('ref_required');
    }
    var g = deskEdit(c) && s.status === 'In house' && !(back > 0) ? null : gate(me, 'editCharge', req, 'Room ' + c.room + ' · ' + c.item + ' × ' + c.qty + ' (₹' + c.total + '): ' +
      (req.remove ? 'remove from the bill' + (back > 0 ? ' and refund ₹' + back + ' by ' + req.method : '') : 'change to ' + req.qty + (req.nights != null ? ' for ' + req.nights + ' night' + (Number(req.nights) > 1 ? 's' : '') : '') + (req.free ? ' (free)' : req.total != null && req.total !== '' ? ' for ₹' + req.total + ' in total' : ' × ₹' + req.price)));
    if (g) return g;
    if (req.remove) {
      db.set('charges', c, { removed: 'Removed by ' + who(me, req) + ' ' + stamp() + (req.reason ? ' · ' + text(req.reason, 120) : '') });
      if (it) moveStock(it, Number(c.qty), 'Charge removed', c.room, me.name);
      if (c.note === DESK_EXTRA_NOTE) { var li = linenItem(c.item); if (li) linenMove(li, Number(c.qty), 'rooms', 'store', 'Extra removed from the room list', c.room, me.name); }
      if (back > 0) db.add('payments', { id: id('P'), at: stamp(), stay: s.id, room: s.room, amount: -back, method: req.method, note: 'Refund: ' + c.item + ' removed' + (req.reason ? ' · ' + text(req.reason, 100) : ''),
        by: who(me, req), booking: s.booking || '', ref: text(req.ref, 40), voided: '' });
    } else {
      var mat2 = c.item === PER_NIGHT && req.nights != null ? matIn(req, s) : null;
      var qty = mat2 ? mat2.qty : Math.round(Number(req.qty)); if (!mat2 && !(qty >= 1 && qty <= 50) && qty !== Number(c.qty)) fail('bad_qty');
      var free = !!req.free, tot2 = null;
      var price = free ? 0 : money(req.price); if (isNaN(price)) fail('invalid_amount');
      if (!free && req.total != null && req.total !== '') { tot2 = money(req.total); if (isNaN(tot2)) fail('invalid_amount'); price = Math.round(tot2 / qty * 100) / 100; }
      if (it && qty !== Number(c.qty)) moveStock(it, Number(c.qty) - qty, 'Charge corrected', c.room, me.name);
      if (mat2) db.set('charges', c, { mats: mat2.mats, till: mat2.till, off: mat2.off });
      else if (Number(c.mats) > 0 && (qty !== Number(c.qty) || tot2 != null)) db.set('charges', c, { till: '', off: '', mats: qty % Number(c.mats) ? '' : c.mats }); // corrected by hand on the bill: it stays as written
      db.set('charges', c, { net: '', gst: '', qty: qty, price: price, total: free ? 0 : tot2 != null ? tot2 : price * qty, free: free ? 'Yes' : 'No',
        note: text((c.note ? c.note + ' · ' : '') + 'Edited by ' + who(me, req) + (req.reason ? ': ' + text(req.reason, 80) : ''), 200) });
    }
    recompute(s);
    afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };

  /* Paid partly in cash and partly by UPI, written in one go (owner, 2 Jan 2027): req.split = [{method, amount, ref}]. Each part is its own payment entry. */
  function payList(req, total) {
    if (!Array.isArray(req.split) || !req.split.length) { if (METHODS.indexOf(req.method) < 0) fail('method_required'); return [{ method: req.method, amount: total, ref: text(req.ref, 40) }]; }
    var L = req.split.slice(0, 4).map(function (x) { return { method: String(x && x.method || ''), amount: money(x && x.amount), ref: text(x && x.ref, 40) }; }), seen = {};
    L.forEach(function (x) { if (METHODS.indexOf(x.method) < 0) fail('method_required'); if (!(x.amount > 0) || seen[x.method]) fail('split_bad'); seen[x.method] = 1; });
    if (total != null && L.reduce(function (a, x) { return a + x.amount; }, 0) !== total) fail('split_bad');
    return L;
  }
  api.pay = function (req) {
    var me = auth(req); needMgr(me);
    if (Array.isArray(req.split) && req.split.length) {
      var SL = payList(req, money(req.amount)), left = req.buy != null && req.buy !== '' ? Math.max(0, money(req.amount) - (money(req.buy) || 0)) : null, got = 0, res = null; // left = the part for the room
      SL.forEach(function (x) { var q = Object.assign({}, req, { split: null, method: x.method, amount: x.amount, ref: x.ref }); if (left !== null) { q.buy = Math.max(0, x.amount - left); left = Math.max(0, left - x.amount); } res = api.pay(q); got += res.buy || 0; });
      res.shared = null; res.buy = got; return res;
    }
    var s = stay(req.id);
    if (s.comp) fail('comp_no_money');
    lockedOut(me, s);
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    /* One payment for one guest's several rooms (same rule as one bill; separate-bill rooms are left alone): this room takes what it still owes, the rest goes to the other rooms that still owe. */
    /* the room first, then what we purchased for the guest (the check-out screen says itself how much of it is for the purchases) */
    var bd = buyDue(s.id), buy = req.buy != null && req.buy !== '' ? Math.min(amt, bd, Math.max(0, money(req.buy) || 0)) : Math.min(bd, Math.max(0, amt - Math.max(0, Number(s.balance) || 0)));
    var whole0 = amt, f = { method: req.method, ref: text(req.ref, 40), paidAt: stamp(), paidTo: me.name }; if (buy > 0) { applyBuy(s.id, buy, f); amt -= buy; }
    var parts = [{ s: s, amt: amt }], over = amt - Math.max(0, Number(s.balance) || 0);
    if (over > 0 && s.status === 'In house') {
      partyOf(s).forEach(function (x) {
        var due = Number(x.balance) || 0; if (x.id === s.id || x.status !== 'In house' || !(due > 0) || !(over > 0)) return;
        var a = Math.min(over, due); over -= a; parts[0].amt -= a; parts.push({ s: x, amt: a });
      });
      if (over > 0) partyOf(s).forEach(function (x) { // and what was purchased for the same guest's other rooms
        if (x.id === s.id || x.status !== 'In house' || !(over > 0)) return; var a = Math.min(over, buyDue(x.id)); if (!(a > 0)) return; applyBuy(x.id, a, f); over -= a; parts[0].amt -= a; buy += a; afterChange(x, me, x.roomTotal);
      });
    }
    parts = parts.filter(function (p) { return p.amt > 0; });
    if (!parts.length) { afterChange(s, me, s.roomTotal); if (!s.comp) ensureReceipt(s, me); return { stay: stayView(s, me), shared: null, buy: buy }; }
    var many = parts.length > 1 || parts[0].s !== s, whole = many ? 'Part of ₹' + whole0 + ' paid for rooms ' + parts.map(function (p) { return p.s.room; }).join(', ') : '';
    parts.forEach(function (p) {
      db.add('payments', { id: id('P'), at: stamp(), stay: p.s.id, room: p.s.room, amount: p.amt, method: req.method, note: text([text(req.note, 120), whole].filter(Boolean).join(' · '), 160) || (s.status === 'Checked out' ? 'Paid after check-out' : ''), by: me.name, booking: p.s.booking || '', ref: text(req.ref, 40) });
      recompute(p.s);
      afterChange(p.s, me, p.s.roomTotal);
      ensureReceipt(p.s, me); // the payment receipt fills itself in
    });
    if (buy > 0 && !parts.some(function (p) { return p.s.id === s.id; })) afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me), shared: many ? parts.map(function (p) { return { room: p.s.room, amount: p.amt }; }) : null, buy: buy };
  };

  /* Give money back to a guest from a room bill (overpaid, item cancelled, …). Receptionists: needs approval. */
  api.refund = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id);
    lockedOut(me, s);
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    if (amt > Number(s.paid || 0)) fail('refund_too_much');
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var ref = text(req.ref, 40);
    if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
    if (!text(req.reason, 200)) fail('reason_required');
    var g = gate(me, 'refund', req, 'Room ' + s.room + ' · ' + s.guest + ': refund ₹' + amt + ' by ' + req.method + (ref ? ' (' + ref + ')' : ''));
    if (g) return g;
    db.add('payments', { id: id('P'), at: stamp(), stay: s.id, room: s.room, amount: -amt, method: req.method, note: 'Refund: ' + text(req.reason, 120), by: who(me, req), booking: s.booking || '', ref: ref, voided: '' });
    recompute(s);
    afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };

  /* ---- Wi-Fi attendance ---- */
  function wifiList() { try { return JSON.parse(cfgGet('wifi') || '[]'); } catch (e) { return []; } }
  function otherNets() { try { return JSON.parse(cfgGet('otherNets') || '[]'); } catch (e) { return []; } }
  function cleanIp(v) { v = String(v || '').trim(); return /^[0-9a-fA-F:.]{3,45}$/.test(v) ? v : ''; }
  function wifiRecent(w) { try { var a = JSON.parse(w.recent || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  var VISIT_GAP_MIN = 60; // a gap of an hour or more = a new visit the same day (owner, 9 Dec 2026)
  function wifiVisits(w) { try { var a = JSON.parse(w.visits || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function staffPhone(name) { var p = db.all('staff').filter(function (x) { return x.name === name; })[0]; return p ? digits(p.phone) : ''; }
  function digits(s) { return String(s || '').replace(/\D/g, '').slice(0, 15); }
  function wifiLogs(w) { try { var a = JSON.parse(w.logs || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  /* last 3 log-ins / log-outs on the guest house PC that day (on any device if there were none on the PC), newest first */
  function lastLogs(w, ev) {
    var all = wifiLogs(w).filter(function (x) { return x.ev === ev; }), pc = all.filter(function (x) { return isDesk(x.dev); });
    return (pc.length ? pc : all).slice(-3).reverse().map(function (x) { return { at: x.at, dev: (ev === 'login' ? 'Logged in · ' : 'Logged out · ') + (x.dev || '') }; });
  }
  function isDesk(dev) { return /PC|Mac/.test(String(dev || '')); } // the guest house desktop / laptop (not a phone)
  /* The owner picks the real exit from the person's last 3 records that day: app opens on the guest house desktop
     and the work they entered (check-ins, check-outs, payments, items, housekeeping, expenses, ID copies…), newest first. */
  var EXIT_SOURCES = [['charges', 'Added ', function (x) { return x.qty + ' × ' + x.item + ' · room ' + x.room; }], ['payments', 'Payment ', function (x) { return '₹' + x.amount + ' · ' + (x.room ? 'room ' + x.room : 'booking'); }],
    ['service', 'Housekeeping ', function (x) { return 'room ' + x.room; }], ['stocklog', 'Stock ', function (x) { return x.item + ' ' + x.change; }], ['expenses', 'Expense ', function (x) { return x.item || x.category; }],
    ['guestids', 'ID copy ', function (x) { return 'room ' + x.room; }], ['requests', 'Request ', function (x) { return x.type; }]];
  function exitChoices(w) {
    var day = String(w.date), who = w.name, out = [];
    function add(at, what) { at = String(at || ''); if (at.slice(0, 10) === day && (!w.first || at >= w.first)) out.push({ at: at, dev: what }); }
    wifiRecent(w).forEach(function (x) { add(x.at, 'App opened · ' + (x.dev || '')); });
    if (w.last) add(w.last, 'Last app open · ' + (w.lastDevice || ''));
    db.all('stays').forEach(function (x) { if (x.inBy === who) add(x.inAt, 'Checked in room ' + x.room); if (x.outBy === who) add(x.outAt, 'Checked out room ' + x.room); });
    EXIT_SOURCES.forEach(function (src) { try { db.all(src[0]).forEach(function (x) { if (x.by === who && !x.removed) add(x.at, src[1] + src[2](x)); }); } catch (e) {} });
    out.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
    var seen = {}, pick = [];
    out.forEach(function (c) { if (!seen[c.at] && pick.length < 3) { seen[c.at] = 1; pick.push(c); } });
    return pick;
  }
  /* Called by the app each time it is opened / comes back to the screen (and every 10 minutes while open). */
  api.presence = function (req) {
    var me = auth(req);
    if (DESK_WIFI_ROLES.indexOf(me.role) < 0) return { counted: false };
    var ip = cleanIp(req.ip), dev = text(req.device, 80);
    if (!ip) return { counted: false, atHouse: false };
    if (wifiList().indexOf(ip) < 0) { // remember other networks briefly, so the owner can add a new guest house IP if it changes
      var o = otherNets().filter(function (x) { return !(x.ip === ip && x.name === me.name); });
      o.unshift({ ip: ip, name: me.name, at: stamp() }); cfgSet('otherNets', JSON.stringify(o.slice(0, 12)));
      return { counted: false, atHouse: false };
    }
    var d = today(), row = db.all('wifi').filter(function (w) { return w.date === d && w.name === me.name; })[0];
    var now = stamp(), rec = row ? wifiRecent(row) : [];
    if (rec.length && rec[rec.length - 1].at === now) rec[rec.length - 1].dev = dev; else rec.push({ at: now, dev: dev });
    rec = JSON.stringify(rec.slice(-15));
    var vis = row ? wifiVisits(row) : [], lastV = vis[vis.length - 1]; // split the day into visits: a gap of an hour starts a new one
    if (lastV && minutesBetween(lastV.out, now) < VISIT_GAP_MIN) lastV.out = now; else vis.push({ in: now, out: now });
    var visJson = JSON.stringify(vis.slice(-20));
    var ev = req.ev === 'login' || req.ev === 'logout' ? req.ev : '', logs = row ? wifiLogs(row) : [];
    if (ev) logs.push({ at: now, ev: ev, dev: dev });
    logs = JSON.stringify(logs.slice(-30));
    if (!row) db.add('wifi', { date: d, name: me.name, role: me.role, first: now, last: now, opens: 1, device: dev, lastDevice: dev, exitSet: '', exitBy: '', recent: rec, logs: logs, visits: visJson });
    else db.set('wifi', row, ev ? { last: now, opens: Number(row.opens || 0) + 1, lastDevice: dev, recent: rec, logs: logs, visits: visJson } : { last: now, opens: Number(row.opens || 0) + 1, lastDevice: dev, recent: rec, visits: visJson });
    return { counted: true, atHouse: true };
  };
  /* Housekeeping checklist: rooms with guests staying (2nd day onwards) and the free things to give today. Everyone can see it. */
  api.housekeeping = function (req) {
    var me = auth(req), list = [];
    db.all('rooms').forEach(function (r) {
      if (r.status !== 'Occupied' || !r.stay) return;
      var s = find('stays', 'id', r.stay); if (!s) return;
      var sv = serviceView(s);
      list.push({ room: r.room, type: r.type, guest: String(s.guest || '').split(/\s+/)[0], guests: Number(s.guests), checkin: s.checkin, checkout: s.checkout,
        due: !!sv, day: sv ? sv.day : 1, of: Number(s.nights), items: sv ? sv.items : [], done: sv && sv.done ? sv.done : null, firstDay: s.checkin >= today(), leaves: s.checkout <= today() });
    });
    list.sort(function (a, b) { return a.room - b.room; });
    return { date: today(), rooms: list, daily: dailyFree() };
  };
  /* Housekeeping done for a room today: gives the free items (they show on the room as free, stock goes down). */
  api.serviceDone = function (req) {
    var me = auth(req), r = room(req.room);
    if (r.status !== 'Occupied' || !r.stay) fail('room_not_occupied');
    var s = stay(r.stay);
    if (!serviceDue(s)) fail('no_service_today');
    if (serviceOf(s.id)) fail('already_done');
    if (req.check && req.check.water === true) req.check.water = '2 given'; // an app not yet updated still sends a plain tick
    if (req.check && req.check.morning == null) req.check.morning = 'Not needed'; // an app not yet updated does not ask about the morning kit
    var checks = hkCheck(DESK_HK_STAY, req.check);
    hkLinen(DESK_HK_STAY, req.check, r.room, me.name);
    var day = nightsBetween(s.checkin, today()) + 1, ids = [], given = [];
    var dk = parseInt(req.check.dental, 10) || 0, extra = dk ? [{ item: 'Dental kit', qty: dk }] : [];
    var mk = parseInt(req.check.morning, 10) || 0, mkItem = KITS['Morning kit'].filter(function (n) { return find('items', 'item', n); })[0] || 'Morning kit';
    if (mk) extra.push({ item: mkItem, qty: mk });
    var wq = parseInt(req.check.water, 10) || 0; // how many bottles were really given (0 = guest did not need water): only these leave the stock
    if (wq) extra.unshift({ item: 'Water bottle', qty: wq });
    dailyFree().filter(function (d) { return d.item !== 'Water bottle' && KITS['Morning kit'].indexOf(d.item) < 0; }).concat(extra).forEach(function (d) {
      var it = find('items', 'item', d.item), cid = id('C');
      db.add('charges', { id: cid, at: stamp(), stay: s.id, room: r.room, item: d.item, qty: d.qty, price: 0, total: 0, free: 'Yes', note: 'Daily housekeeping (day ' + day + ')', by: me.name, removed: '' });
      if (it && yes(it.track)) moveStock(it, -d.qty, 'Free daily housekeeping', r.room, me.name);
      ids.push(cid); given.push(d.qty + ' × ' + d.item);
    });
    db.add('service', { id: id('H'), date: today(), room: r.room, stay: s.id, items: (given.join(', ') || 'Room serviced') + ' · Checked: ' + checks.join(', '), by: me.name, at: stamp(), charges: ids.join(','), undone: '' });
    recompute(s);
    return api.housekeeping(req);
  };
  /* ---- Extra bedding and towels for a staying guest (everyone, housekeeping included) ----
     A towel, hand towel, bath mat, bedsheet, pillow, pillow cover or blanket, and the bedding for an extra mattress
     (the mattress itself, pillow, pillow cover, single bedsheet, single blanket cover, single blanket).
     Each piece comes from the clean store or, for washable ones, from the pieces kept for reuse. It is written on the room's list
     (never on the bill: the extra mattress is charged separately with Add item). Taking it back: pillows, blankets and mattresses
     go back to the clean store; washable ones go to the wash or are kept for reuse, as the staff member chooses.
     At check-out the washable ones go to the wash; if they are still clean, move them to reuse from the Bedding & towels screen. */
  var DESK_EXTRA_MATTRESS = /^Extra mattress\b/i;
  function extrasOf(sid) { return chargesOf(sid).filter(function (c) { return c.note === DESK_EXTRA_NOTE; }); }
  function backPlace(it, to) { return !it || it.wash === 'No' ? 'store' : to === 'reuse' ? 'reuse' : to === 'store' ? 'store' : 'dirty'; }
  function extraBack(c, by, why, to) {
    var it = linenItem(c.item), pl = backPlace(it, to);
    if (it) linenMove(it, Number(c.qty), 'rooms', pl, why + (pl === 'reuse' ? ' · kept for reuse' : pl === 'dirty' ? ' · to wash' : ' · back to the store'), c.room, by);
    db.set('charges', c, { removed: why + (pl === 'reuse' ? ' (kept for reuse)' : pl === 'dirty' ? ' (to wash)' : ' (back to the store)') + ' · ' + by + ' ' + stamp() });
  }
  /* ---- Bedding & towels in a room (everyone, housekeeping included) ----
     Take out (how many to the wash, how many kept for reuse; pillows / blankets / mattresses back to the store),
     put in (from the clean store or from reuse), or correct what is really in the room. */
  api.roomLinen = function (req) {
    var me = auth(req);
    if (req.room != null && (req.out || req.put || req.set)) {
      var r = room(req.room), have = roomLinenOf(r);
      if (req.out) {
        var any = 0;
        Object.keys(req.out).forEach(function (k) {
          var it = linenItem(k); if (!it) fail('no_item');
          var o = req.out[k] || {}, w = Math.round(Number(o.wash) || 0), u = Math.round(Number(o.reuse) || 0), st = Math.round(Number(o.store) || 0);
          if (w < 0 || u < 0 || st < 0 || w + u + st > 50) fail('bad_qty');
          if (it.wash === 'No') { st += w + u; w = 0; u = 0; }
          if (w + u + st > Number(have[k] || 0)) fail('more_than_in_room');
          if (w) linenMove(it, w, 'rooms', 'dirty', 'Taken out of the room · to wash', r.room, me.name);
          if (u) linenMove(it, u, 'rooms', 'reuse', 'Taken out of the room · kept for reuse', r.room, me.name);
          if (st) linenMove(it, st, 'rooms', 'store', 'Taken out of the room · back to the store', r.room, me.name);
          any += w + u + st;
        });
        if (!any) fail('bad_qty');
      } else if (req.put) {
        var n = linenCounts(req.put), from = req.from && typeof req.from === 'object' ? req.from : {};
        if (!linenSum(n)) fail('bad_qty');
        Object.keys(n).forEach(function (k) { var it = linenItem(k); if (n[k] > 50) fail('bad_qty'); if (from[k] === 'reuse' && (it.wash === 'No' || Number(it.reuse || 0) < n[k])) fail('not_enough_reuse'); });
        Object.keys(n).forEach(function (k) { var it = linenItem(k), src = from[k] === 'reuse' ? 'reuse' : 'store'; linenMove(it, n[k], src, 'rooms', 'Put in the room' + (src === 'reuse' ? ' (from reuse)' : ' (from the clean store)'), r.room, me.name); });
      } else { // the real count in the room: difference comes from the clean store, or is written off as missing
        Object.keys(req.set).forEach(function (k) {
          var it = linenItem(k); if (!it) fail('no_item');
          var q = Math.round(Number(req.set[k])); if (!(q >= 0 && q <= 50)) fail('bad_qty');
          var d = q - Number(have[k] || 0);
          if (d > 0) linenMove(it, d, 'store', 'rooms', 'Room counted: ' + q + ' in the room', r.room, me.name);
          if (d < 0) linenMove(it, -d, 'rooms', '', 'Room counted: ' + q + ' in the room (missing)', r.room, me.name);
        });
      }
    }
    return { rooms: db.all('rooms').map(function (x) { return { room: Number(x.room), type: x.type, status: x.status, linen: roomLinenOf(x) }; }).sort(function (a, b) { return a.room - b.room; }),
      items: linenAll().filter(function (i) { return yes(i.active); }).map(function (i) { return { item: i.item, group: i.group || 'Other', store: Number(i.store || 0), reuse: Number(i.reuse || 0), wash: i.wash !== 'No' }; }) };
  };
  api.linenExtra = function (req) {
    var me = auth(req);
    var to = req.unused ? 'store' : req.to === 'reuse' ? 'reuse' : 'wash';
    if (req.back) { // take one back from the room
      var c = find('charges', 'id', String(req.back)); if (!c || c.removed || c.note !== DESK_EXTRA_NOTE) fail('no_charge');
      extraBack(c, me.name, req.unused ? 'Taken back unused' : 'Taken back from the room', to);
    } else if (req.backAll != null) { // take back everything given to that room
      var rb = room(req.backAll); if (!rb.stay) fail('room_not_occupied');
      var all = extrasOf(rb.stay); if (!all.length) fail('no_charge');
      all.forEach(function (x) { extraBack(x, me.name, 'Taken back from the room', to); });
    } else if (req.room != null && req.items) {
      var r = room(req.room); if (r.status !== 'Occupied' || !r.stay) fail('room_not_occupied');
      var s = stay(r.stay), n = linenCounts(req.items), from = req.from && typeof req.from === 'object' ? req.from : {};
      if (!linenSum(n)) fail('bad_qty');
      Object.keys(n).forEach(function (k) {
        if (n[k] > 20 || (/mattress/i.test(k) && !DESK_EXTRA_MATTRESS.test(k))) fail('bad_qty'); // room mattresses are never given out as extras
        var it = linenItem(k);
        if (from[k] === 'reuse' && (it.wash === 'No' || Number(it.reuse || 0) < n[k])) fail('not_enough_reuse');
      });
      Object.keys(n).forEach(function (k) {
        var it = linenItem(k), src = from[k] === 'reuse' ? 'reuse' : 'store';
        linenMove(it, n[k], src, 'rooms', (DESK_EXTRA_MATTRESS.test(k) || req.mattress ? 'Extra mattress for the guest' : 'Extra for the guest') + (src === 'reuse' ? ' (from reuse)' : ' (from the clean store)'), r.room, me.name);
        db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: r.room, item: k, qty: n[k], price: 0, total: 0, free: 'Yes', note: DESK_EXTRA_NOTE, by: me.name, removed: '', from: src === 'reuse' ? 'Reuse' : 'Clean store' });
      });
    } else if (req.reuse && req.item) { // used pieces that are still clean: keep them for reuse, or send them to the wash after all
      var li = linenItem(String(req.item)) || fail('no_item'), q = Math.round(Number(req.qty));
      if (li.wash === 'No') fail('bad_item');
      if (req.reuse === 'keep') { if (!(q >= 1 && q <= Number(li.dirty || 0))) fail('bad_qty'); linenMove(li, q, 'dirty', 'reuse', 'Still clean: kept for reuse', '', me.name); }
      else if (req.reuse === 'wash') { if (!(q >= 1 && q <= Number(li.reuse || 0))) fail('bad_qty'); linenMove(li, q, 'reuse', 'dirty', 'From reuse to the wash', '', me.name); }
      else fail('bad_mode');
    }
    var rooms = [];
    db.all('rooms').forEach(function (r) {
      if (r.status !== 'Occupied' || !r.stay) return;
      var s = find('stays', 'id', r.stay); if (!s) return;
      var charged = chargesOf(s.id).filter(function (c) { return c.note !== DESK_EXTRA_NOTE && /mattress/i.test(c.item); }).reduce(function (a, c) { return a + Number(c.mats || c.qty || 0); }, 0);
      rooms.push({ room: r.room, guest: String(s.guest || '').split(/\s+/)[0], comp: !!s.comp, mattressCharged: charged,
        given: extrasOf(s.id).map(function (c) { var it = linenItem(c.item); return { id: c.id, item: c.item, qty: Number(c.qty), by: c.by, at: c.at, from: c.from || 'Clean store', wash: !it || it.wash !== 'No' }; }) });
    });
    rooms.sort(function (a, b) { return a.room - b.room; });
    return { rooms: rooms, items: linenAll().filter(function (i) { return yes(i.active) && (!/mattress/i.test(i.item) || DESK_EXTRA_MATTRESS.test(i.item)); }).map(function (i) {
      return { item: i.item, group: i.group || 'Other', store: Number(i.store || 0), reuse: Number(i.reuse || 0), dirty: Number(i.dirty || 0), wash: i.wash !== 'No' }; }) };
  };
  /* Undo a mistaken "done" (the same person the same day, or a manager / owner). Puts the items back in stock. */
  api.serviceUndo = function (req) {
    var me = auth(req), r = room(req.room);
    var s = r.stay ? stay(r.stay) : fail('room_not_occupied'), x = serviceOf(s.id) || fail('not_done');
    if (x.by !== me.name && !isMgr(me)) fail('not_allowed');
    String(x.charges || '').split(',').filter(Boolean).forEach(function (cid) {
      var c = find('charges', 'id', cid); if (!c || c.removed) return;
      var it = find('items', 'item', c.item);
      db.set('charges', c, { removed: 'Undone by ' + me.name + ' · ' + stamp() });
      if (it && yes(it.track)) moveStock(it, Number(c.qty), 'Housekeeping undone', r.room, me.name);
    });
    db.set('service', x, { undone: stamp() + ' · ' + me.name });
    recompute(s);
    return api.housekeeping(req);
  };

  /* ================= Expenses and commission (front desk: Owner, Manager, Receptionist) =================
     Reception can add entries and fix their own entries the same day; a Manager or the Owner can change or remove any entry. */
  /* ---- lists the owner edits in the app (28 Dec 2026): free-stay names, commission types, expense types, simple housekeeping ticks.
     Kept in config 'lists'; anything not edited uses the list in this file. */
  var LISTS0 = { hosts: DESK_COMP_HOSTS, types: DESK_COMMISSION_TYPES, cats: DESK_EXPENSE_CATS, stay: DESK_HK_STAY, out: DESK_HK_OUT };
  function listsGet() { try { return JSON.parse(cfgGet('lists') || '{}') || {}; } catch (e) { return {}; } }
  function catOpts(name) { for (var g = 0; g < LISTS0.cats.length; g++) for (var i = 0; i < LISTS0.cats[g][1].length; i++) if (LISTS0.cats[g][1][i][0] === name) return LISTS0.cats[g][1][i][1] || null; return null; }
  function ticks(base, own) {
    if (!own) return base;
    var out = base.filter(function (l) { return l[2] || own.indexOf(l[1]) >= 0; }), have = out.map(function (l) { return l[1]; });
    own.forEach(function (n) { if (have.indexOf(n) < 0) { var h = 7; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; out.push(['own_' + h.toString(36), n]); } });
    return out;
  }
  function applyLists() {
    var L = listsGet();
    DESK_COMP_HOSTS = L.hosts || LISTS0.hosts; DESK_COMMISSION_TYPES = L.types || LISTS0.types;
    DESK_EXPENSE_CATS = L.cats ? LISTS0.cats.map(function (g) { return [g[0], (L.cats[g[0]] || g[1].map(function (c) { return c[0]; })).map(function (n) { var o = catOpts(n); return o ? [n, o] : [n]; })]; }) : LISTS0.cats;
    DESK_HK_STAY = ticks(LISTS0.stay, L.stay); DESK_HK_OUT = ticks(LISTS0.out, L.out);
  }
  function listsView() {
    var simple = function (l) { return l.filter(function (x) { return !x[2]; }).map(function (x) { return x[1]; }); }, cats = {};
    DESK_EXPENSE_CATS.forEach(function (g) { cats[g[0]] = g[1].map(function (c) { return c[0]; }); });
    return { hosts: DESK_COMP_HOSTS, types: DESK_COMMISSION_TYPES, cats: cats, stay: simple(DESK_HK_STAY), out: simple(DESK_HK_OUT),
      itemsOff: db.all('items').filter(function (i) { return !yes(i.active); }).map(function (i) { return i.item; }) };
  }
  api.lists = function (req) {
    var me = auth(req); needOwner(me);
    if (!req.key) return { lists: listsView() };
    if (['hosts', 'types', 'cats', 'stay', 'out'].indexOf(req.key) < 0) fail('bad_mode');
    var clean = function (a, min) {
      var seenN = {}, o = (Array.isArray(a) ? a : []).map(function (x) { return text(x, 60); }).filter(function (x) { var k = x.toLowerCase(); if (!x || seenN[k]) return false; seenN[k] = 1; return true; });
      if (o.length < min) fail('list_empty'); return o.slice(0, 60);
    };
    var L = listsGet(), v;
    if (req.key === 'cats') { v = {}; LISTS0.cats.forEach(function (g) { v[g[0]] = clean((req.value || {})[g[0]], 1); }); }
    else v = clean(req.value, 1);
    if (req.key === 'types' && v.indexOf('Other') < 0) v.push('Other'); // the app falls back on it
    L[req.key] = v; cfgSet('lists', JSON.stringify(L)); applyLists();
    return { lists: listsView() };
  };
  /* ================= Cash: Reception and Office (owner, 30 Dec 2026) =================
     Guests pay cash at reception. On certain days a manager collects it for the main Nikadi Office, always from another manager, never from
     reception staff. Cash spent (expenses, commission, laundry, things bought for guests) says which cash it came from.
     Each cash starts from a real count (config cashBase); everything written after that count is added or taken off. */
  var POTS = ['Reception cash', 'Office cash'];
  function potOf(req, old) { // which cash was used; an entry from before this existed keeps none
    if (req.method !== 'Cash') return '';
    if (POTS.indexOf(req.pot) >= 0) return req.pot;
    if (old && old.method === 'Cash' && !old.pot) return '';
    fail('cash_pot');
  }
  function shopPot(req) { return POTS.indexOf(req.shopPot) >= 0 ? req.shopPot : req.shopPot === 'UPI / bank' || req.shopPot === SHOP_LATER ? req.shopPot : fail('cash_shop'); }
  var SHOP_LATER = 'Not paid yet';
  function cashBase() { return jget(cfgGet('cashBase'), {}); }
  function cashRows() {
    var out = [];
    function add(key, at, pot, amt, what, by, more) { if (POTS.indexOf(pot) >= 0 && Number(amt)) out.push(Object.assign({ key: key, at: String(at || ''), pot: pot, amount: Number(amt), what: what, by: by || '' }, more || {})); }
    db.all('payments').forEach(function (p) { if (p.method === 'Cash' && !p.voided) add(p.id, p.at, POTS[0], p.amount, Number(p.amount) < 0 ? 'Refund to guest' : 'Guest paid', p.by, { sub: [p.room ? 'Room ' + p.room : '', p.note].filter(Boolean).join(' · ') }); });
    db.all('purchases').forEach(function (p) {
      if (p.removed) return;
      add(p.id + '-', p.at, p.pot, -p.amount, 'Bought for a guest', p.by, { sub: 'Room ' + p.room + ' · ' + p.what });
      buyPays(p).forEach(function (x, i) { if (x.method === 'Cash') add(p.id + '+' + (i || ''), x.at, POTS[0], x.amount, 'Guest paid for a purchase', x.by, { sub: 'Room ' + p.room + ' · ' + p.what }); });
    });
    db.all('expenses').forEach(function (e) { if (!e.removed && e.method === 'Cash') add(e.id, e.at, e.pot, -e.amount, 'Expense', e.by, { sub: e.category + (e.item && e.item !== e.category ? ' · ' + e.item : ''), exp: e }); });
    db.all('shoppays').forEach(function (c) { if (!c.removed) add(c.id, c.at, c.pot, -c.amount, 'Paid to ' + c.shop, c.by, { sub: c.note }); });
    db.all('commissions').forEach(function (c) { if (!c.removed && c.method === 'Cash') add(c.id, c.at, c.pot, -c.amount, 'Commission', c.by, { sub: c.name }); });
    db.all('cash').forEach(function (c) {
      if (c.removed || c.kind === 'count') return;
      var w = { collect: 'Collected for the office', back: 'Change given to reception', out: 'Taken out of the office', spent: 'Paid' }[c.kind], sub = c.kind === 'collect' ? c.gave + ' gave, ' + c.took + ' collected' + (c.note ? ' · ' + c.note : '') : c.note;
      add(c.id + '-', c.at, c.pot, -c.amount, w, c.by, { sub: sub, move: c.id }); if (c.to) add(c.id + '+', c.at, c.to, c.amount, w, c.by, { sub: sub, move: c.id });
    });
    return out;
  }
  function cashCounts(b, r) { return !!b && (r.at > b.at || (r.at === b.at && (b.seen || []).indexOf(r.key) < 0)); }
  function cashBal(pot, rows) { // null = not counted yet
    var b = cashBase()[pot]; if (!b) return null;
    return (rows || cashRows()).reduce(function (a, r) { return r.pot === pot && cashCounts(b, r) ? a + r.amount : a; }, Number(b.amt) || 0);
  }
  function cashSetBase(pot, amt, rows) {
    var all = cashBase(), at = stamp(), o = all[pot];
    var seen = rows.filter(function (r) { return r.pot === pot && r.at >= at; }).map(function (r) { return r.key; }); // already written in this same minute
    all[pot] = { amt: amt, at: at, seen: seen, first: o ? o.first : at, fseen: o ? o.fseen : seen };
    cfgSet('cashBase', JSON.stringify(all));
  }
  function cashFold(moving) { // records going to the archive: their amounts move into the base; the count date stays, so a later correction of a newer entry still counts
    var all = cashBase(), rows = cashRows(), gone = {}, hit = false; Object.keys(moving).forEach(function (t) { moving[t].forEach(function (x) { if (x.id) gone[x.id] = 1; }); });
    rows.forEach(function (r) { var b = all[r.pot]; if (gone[String(r.key).replace(/[+-]\d*$/, '')] && cashCounts(b, r)) { b.amt = (Number(b.amt) || 0) + r.amount; hit = true; } });
    if (hit) cfgSet('cashBase', JSON.stringify(all));
  }
  function seeOffice(me) { return me.role !== 'Receptionist'; } // the office total is for managers, directors and the owner
  function cashSums(me) { var rows = cashRows(); return { rec: cashBal(POTS[0], rows), off: seeOffice(me) ? cashBal(POTS[1], rows) : undefined }; }
  function cashManagers() { return db.all('staff').filter(function (s) { return yes(s.active) && (s.role === 'Manager' || s.role2 === 'Manager'); }).map(function (s) { return s.name; }); }
  function cashCan(me) { return me.role === 'Manager' || me.role === 'Owner'; }
  api.cash = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var r = monthRange(req), rows = cashRows(), base = cashBase(), list = [];
    var started = POTS.map(function (p) { return base[p] ? base[p].first : ''; });
    rows.forEach(function (x) {
      var i = POTS.indexOf(x.pot), d = x.at.slice(0, 10); if (!started[i] || !cashCounts({ at: started[i], seen: base[x.pot].fseen }, x) || d < r.from || d > r.to || (i === 1 && !seeOffice(me))) return;
      var hide = x.exp && !seeExp(me, x.exp), c = x.move && find('cash', 'id', x.move);
      list.push({ at: x.at, pot: x.pot, amount: x.amount, what: x.what, sub: hide ? '' : x.sub || '', by: x.by, move: x.move || '', fix: !!(c && c.kind !== 'spent' && (me.role === 'Owner' || (cashCan(me) && c.by === me.name && String(c.at).slice(0, 10) === today()))) });
    });
    db.all('cash').forEach(function (c) { var d = String(c.at).slice(0, 10); if (c.kind === 'count' && !c.removed && d >= r.from && d <= r.to && (c.pot === POTS[0] || seeOffice(me))) list.push({ at: c.at, pot: c.pot, count: Number(c.amount), diff: Number(c.diff) || 0, amount: 0, what: c.note === 'start' ? 'Starting cash' : 'Cash counted', sub: c.note === 'start' ? '' : c.note, by: c.by, move: '', fix: false }); });
    list.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
    return { month: r.month, sums: cashSums(me), office: seeOffice(me), list: list.slice(0, 600), managers: cashManagers(), can: cashCan(me), owner: me.role === 'Owner', me: me.name };
  };
  api.cashMove = function (req) {
    var me = auth(req); if (!cashCan(me)) fail('cash_managers');
    var kind = String(req.kind || ''), amt = money(req.amount), M = cashManagers(), gave = '', took = ''; if (['collect', 'back', 'out'].indexOf(kind) < 0) fail('bad_request'); if (!(amt > 0)) fail('invalid_amount');
    var from = kind === 'collect' ? POTS[0] : POTS[1], to = kind === 'collect' ? POTS[1] : kind === 'back' ? POTS[0] : '', note = text(req.note, 160), rows = cashRows();
    if (cashBal(POTS[0], rows) === null || cashBal(POTS[1], rows) === null) fail('cash_start');
    if (kind === 'collect') { // manager to manager only
      gave = String(req.gave || ''); took = me.role === 'Owner' ? String(req.took || '') : me.name;
      if (M.indexOf(gave) < 0 || M.indexOf(took) < 0) fail('cash_managers'); if (gave === took) fail('cash_two');
    }
    if (kind === 'out' && !note) fail('cash_note');
    if (amt > cashBal(from, rows)) fail('cash_short');
    db.add('cash', { id: id('C'), at: stamp(), kind: kind, pot: from, to: to, amount: amt, gave: gave, took: took, note: note, by: me.name, diff: 0, removed: '' });
    return { sums: cashSums(me) };
  };
  /* the real cash was counted: the start (a manager or the Owner, once); later only the Owner sets it right, and the difference stays in the list */
  api.cashCount = function (req) {
    var me = auth(req); if (!cashCan(me)) fail('cash_managers'); if (POTS.indexOf(req.pot) < 0) fail('cash_pot');
    var raw = String(req.amount == null ? '' : req.amount).trim(); if (!/^\d{1,8}$/.test(raw)) fail('invalid_amount');
    var amt = Number(raw), rows = cashRows(), was = cashBal(req.pot, rows); if (was !== null && me.role !== 'Owner') fail('not_allowed');
    cashSetBase(req.pot, amt, rows);
    db.add('cash', { id: id('C'), at: stamp(), kind: 'count', pot: req.pot, to: '', amount: amt, gave: '', took: '', note: was === null ? 'start' : text(req.note, 160), by: me.name, diff: was === null ? 0 : amt - was, removed: '' });
    return { sums: cashSums(me) };
  };
  api.cashRemove = function (req) {
    var me = auth(req); if (!cashCan(me)) fail('cash_managers');
    var c = find('cash', 'id', req.id) || fail('not_found'); if (c.removed || ['collect', 'back', 'out'].indexOf(c.kind) < 0) fail('not_found');
    if (me.role !== 'Owner' && !(c.by === me.name && String(c.at).slice(0, 10) === today())) fail('not_allowed');
    db.set('cash', c, { removed: stamp() + ' · ' + me.name }); return { sums: cashSums(me) };
  };
  function catInfo(name) {
    for (var g = 0; g < DESK_EXPENSE_CATS.length; g++) for (var i = 0; i < DESK_EXPENSE_CATS[g][1].length; i++) {
      var c = DESK_EXPENSE_CATS[g][1][i]; if (c[0] === name) return { group: DESK_EXPENSE_CATS[g][0], opts: c[1] || {} };
    }
    return null;
  }
  function monthRange(req) { var m = /^\d{4}-\d\d$/.test(String(req.month || '')) ? req.month : today().slice(0, 7); return { month: m, from: m + '-01', to: m + '-31' }; }
  function canFix(me, row) { return canApprove(me) || (row.by === me.name && String(row.at).slice(0, 10) === today()); }
  function expView(e) {
    return { id: e.id, date: e.date, group: e.group, category: e.category, item: e.item, qty: Number(e.qty || 0), amount: Number(e.amount || 0), method: e.method, pot: e.pot || '', ref: e.ref, shop: e.shop, note: e.note,
      photos: String(e.photos || '').split(',').filter(Boolean).length, stockItem: e.stockItem, stockQty: Number(e.stockQty || 0), by: e.by, at: e.at, edited: e.edited, shared: yes(e.shared) };
  }
  /* The Owner sees every expense; everyone else sees only the expenses they entered (owner, 8 Dec 2026). */
  function seeExp(me, e) { return me.role === 'Owner' || String(e.by || '') === me.name || yes(e.shared); } // the Owner can choose to show his own entries
  api.expenses = function (req) {
    var me = auth(req); needMgr(me);
    var r = monthRange(req), list = db.all('expenses').filter(function (e) { return !e.removed && e.date >= r.from && e.date <= r.to && seeExp(me, e); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.at < b.at ? 1 : -1); });
    var shops = {}; db.all('expenses').forEach(function (e) { if (e.shop && seeExp(me, e)) shops[e.shop] = 1; });
    return { month: r.month, list: list.map(expView), cats: DESK_EXPENSE_CATS, methods: METHODS, shops: Object.keys(shops).slice(0, 80),
      stockItems: db.all('items').filter(function (i) { return yes(i.active) && yes(i.track); }).map(function (i) { return i.item; }), canApprove: canApprove(me), me: me.name };
  };
  api.expenseSave = function (req) {
    var me = auth(req); needMgr(me);
    var old = req.id ? find('expenses', 'id', req.id) || fail('not_found') : null;
    if (old && !seeExp(me, old)) fail('not_found');
    if (old && me.role !== 'Owner' && old.by !== me.name) fail('not_allowed'); // shown, not editable
    if (old && (old.removed || !canFix(me, old))) fail('not_allowed');
    var date = isYmd(req.date) ? req.date : today(); if (date > today()) fail('date_future');
    var oldX = req.id ? find('expenses', 'id', req.id) : null; // an old entry keeps its type even when that type was taken off the list
    var info = catInfo(String(req.category || '')) || (oldX && oldX.category === req.category ? { group: oldX.group, opts: {} } : null) || fail('category_required');
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var p = { date: date, group: info.group, category: req.category, item: text(req.item, 120) || req.category, qty: Math.max(0, Math.round(Number(req.qty) || 0)), amount: amt,
      method: req.method, ref: text(req.ref, 40), shop: text(req.shop, 120) || info.opts.shop || '', note: text(req.note, 300), pot: potOf(req, old) };
    /* bill photos: keep the ones still listed, add new uploads (max 4) */
    var keep = old ? String(old.photos || '').split(',').filter(Boolean).filter(function (fid) { return (req.keepPhotos || []).indexOf(fid) >= 0; }) : [];
    (req.photos || []).slice(0, 4).forEach(function (ph, i) {
      if (!hooks.savePhoto) fail('photos_unavailable');
      if (!/^[A-Za-z0-9+\/=]+$/.test(String(ph.data || '')) || String(ph.data).length > 4000000) fail('bad_photo');
      keep.push(hooks.savePhoto(ph.data, date + ' ' + p.category + ' ' + (i + 1) + '.jpg', date.slice(0, 7)));
    });
    p.photos = keep.slice(0, 6).join(',');
    /* add to stock (only when the entry is first saved, so stock is not counted twice) */
    if (!old && req.stockItem) {
      var it = find('items', 'item', req.stockItem) || fail('no_item'), q = Math.round(Number(req.stockQty) || 0);
      if (q > 0) { moveStock(it, q, 'Bought (expense ' + p.category + ')', '', me.name); p.stockItem = it.item; p.stockQty = q; }
    }
    if (me.role === 'Owner') p.shared = req.shared ? 'Yes' : 'No'; // owner, 8 Dec 2026: his entries are private unless he shows them
    if (old) { p.edited = stamp() + ' · ' + me.name; db.set('expenses', old, p); return { expense: expView(old) }; }
    p.id = id('E'); p.by = me.name; p.at = stamp(); p.removed = ''; if (!p.stockItem) { p.stockItem = ''; p.stockQty = 0; } p.edited = '';
    return { expense: expView(db.add('expenses', p)) };
  };
  api.expenseRemove = function (req) {
    var me = auth(req); needMgr(me);
    var e = find('expenses', 'id', req.id) || fail('not_found'); if (!seeExp(me, e)) fail('not_found');
    if (e.removed || !canFix(me, e) || (me.role !== 'Owner' && e.by !== me.name)) fail('not_allowed');
    if (e.stockItem && Number(e.stockQty) > 0) { var it = find('items', 'item', e.stockItem); if (it) moveStock(it, -Number(e.stockQty), 'Expense removed', '', me.name); }
    db.set('expenses', e, { removed: stamp() + ' · ' + me.name });
    return {};
  };
  /* GST details from the supplier's bill (for input credit). Entered on the admin page: typed in, or read from the bill photo and then checked. Owner and Manager. */
  api.expenseGst = function (req) {
    var me = auth(req); if (!canApprove(me)) fail('not_allowed');
    var e = find('expenses', 'id', req.id) || fail('not_found'); if (e.removed || !seeExp(me, e)) fail('not_found');
    var g = String(req.gstin || '').toUpperCase().replace(/\s/g, ''); if (g && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(g)) fail('bad_gstin');
    function amt(v) { v = Math.round((Number(v) || 0) * 100) / 100; if (v < 0 || v > 1e8) fail('invalid_amount'); return v; }
    var p = { gstin: g, billNo: text(req.billNo, 40), taxable: amt(req.taxable), cgst: amt(req.cgst), sgst: amt(req.sgst), igst: amt(req.igst) };
    if (p.cgst + p.sgst + p.igst > Number(e.amount || 0) + 1) fail('gst_too_big');
    p.gstBy = (req.auto ? 'Read from the bill photo, not checked yet' : 'Checked by ' + me.name) + ' · ' + stamp();
    if (req.clear) p = { gstin: '', billNo: '', taxable: 0, cgst: 0, sgst: 0, igst: 0, gstBy: '' };
    db.set('expenses', e, p);
    return { id: e.id, gstin: p.gstin, billNo: p.billNo, taxable: p.taxable, cgst: p.cgst, sgst: p.sgst, igst: p.igst, gstBy: p.gstBy };
  };
  api.expensePhoto = function (req) {
    var me = auth(req); needMgr(me);
    var e = find('expenses', 'id', req.id) || fail('not_found'); if (!seeExp(me, e)) fail('not_found');
    var ids = String(e.photos || '').split(',').filter(Boolean);
    if (!hooks.getPhoto) fail('photos_unavailable');
    return { photos: ids.map(function (fid) { return { id: fid, data: hooks.getPhoto(fid) }; }) };
  };
  /* ================= Guest ID copies (front desk) =================
     The cropped, straightened ID photos for each stay are kept in Google Drive ("Nikadi Guest IDs" / month), listed in the 'Guest ID copies' sheet.
     Page 'id': 3 people × front/back (Aadhaar / driving licence size). Page 'pp': passport front, passport back, visa. */
  var ID_SLOTS = { id: ['Person 1 · front', 'Person 1 · back', 'Person 2 · front', 'Person 2 · back', 'Person 3 · front', 'Person 3 · back'],
    pp: ['Passport · front (photo page)', 'Passport · back (last page)', 'Visa'] };
  var ID_MAX = { id: 40, pp: 30 }; // more A4 pages can be added: up to 20 people, 10 passports
  function idLabel(kind, slot) { return kind === 'id' ? 'Person ' + (Math.floor(slot / 2) + 1) + ' · ' + (slot % 2 ? 'back' : 'front') : ID_SLOTS.pp[slot % 3] + (slot > 2 ? ' · guest ' + (Math.floor(slot / 3) + 1) : ''); }
  function idsOf(sid) { return db.all('guestids').filter(function (x) { return x.stay === sid && !x.removed; }); }
  /* one person's ID = front + back (or passport + visa), so count IDs, not photos */
  function idCount(rows) {
    var seen = {};
    rows.forEach(function (x) { seen[x.kind === 'pp' ? 'pp' + Math.floor(Number(x.slot) / 3) : 'id' + Math.floor(Number(x.slot) / 2)] = 1; });
    return Object.keys(seen).length;
  }
  function idView(x) { return { id: x.id, kind: x.kind, slot: Number(x.slot), label: x.label, by: x.by, at: x.at }; }
  function idStayView(s) { return { id: s.id, room: s.room, guest: s.guest, guests: s.guests, checkin: s.checkin, checkout: s.checkout, status: s.status, ids: idCount(idsOf(s.id)) }; }
  api.idStays = function (req) {
    var me = auth(req); needMgr(me);
    var since = addDays(today(), -45), q = String(req.q || '').toLowerCase().trim();
    var list = db.all('stays').filter(function (s) {
      if (q) return (String(s.guest).toLowerCase().indexOf(q) >= 0 || String(s.phone).indexOf(q) >= 0 || String(s.room) === q);
      return s.status === 'In house' || (s.checkout >= since);
    }).filter(function (s) { return s.status !== 'Reversed';
    }).sort(function (a, b) { return (a.status === 'In house') !== (b.status === 'In house') ? (a.status === 'In house' ? -1 : 1) : a.status === 'In house' ? Number(a.room) - Number(b.room) : (a.checkout < b.checkout ? 1 : -1); });
    return { list: list.slice(0, 80).map(idStayView), slots: ID_SLOTS };
  };
  api.idList = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.stay);
    return { stay: idStayView(s), list: idsOf(s.id).map(idView), slots: ID_SLOTS };
  };
  api.idGet = function (req) {
    var me = auth(req); needMgr(me);
    var x = find('guestids', 'id', req.id) || fail('not_found');
    if (x.removed) fail('not_found');
    if (!hooks.getPhoto) fail('photos_unavailable');
    return { id: x.id, data: hooks.getPhoto(x.file) };
  };
  api.idSave = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.stay), kind = ID_SLOTS[req.kind] ? req.kind : fail('bad_kind'), slot = Math.round(Number(req.slot));
    if (!(slot >= 0 && slot < ID_MAX[kind])) fail('bad_slot');
    if (!hooks.savePhoto) fail('photos_unavailable');
    var data = String(req.data || '').replace(/^data:image\/\w+;base64,/, '');
    if (!/^[A-Za-z0-9+\/=]+$/.test(data) || data.length > 4000000) fail('bad_photo');
    var day = today(), label = idLabel(kind, slot);
    var folder = '';
    try { folder = stayFolder(s); } catch (e) { folder = ''; }
    var file = hooks.savePhoto(data, 'ID · ' + label.replace(/[^\w ()]+/g, ' ').replace(/\s+/g, ' ') + ' · ' + String(s.guest).replace(/[^\w .-]+/g, '') + '.jpg', day.slice(0, 7), 'Nikadi Guest IDs', folder);
    idsOf(s.id).forEach(function (x) { if (x.kind === kind && Number(x.slot) === slot) { db.set('guestids', x, { removed: 'Replaced ' + stamp() + ' · ' + me.name }); if (hooks.trashFile) try { hooks.trashFile(x.file); } catch (e) {} } });
    var row = db.add('guestids', { id: id('G'), at: stamp(), stay: s.id, room: s.room, guest: s.guest, kind: kind, slot: slot, label: label, file: file, by: me.name, removed: '', folder: folder });
    archiveMark(s.id);
    return { saved: idView(row), list: idsOf(s.id).map(idView) };
  };
  api.idRemove = function (req) {
    var me = auth(req); needMgr(me);
    var x = find('guestids', 'id', req.id) || fail('not_found');
    if (!x.removed) { db.set('guestids', x, { removed: stamp() + ' · ' + me.name }); if (hooks.trashFile) try { hooks.trashFile(x.file); } catch (e) {} archiveMark(x.stay); }
    return { list: idsOf(x.stay).map(idView) };
  };
  /* an ID taken in the wrong room goes to the right stay (owner, 31 Dec 2026). The photo itself is kept: only its stay and box change, nothing already there is replaced. */
  api.idMove = function (req) {
    var me = auth(req); needMgr(me);
    var want = (Array.isArray(req.ids) ? req.ids : []).map(String).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 80), to = stay(req.to); if (!want.length) fail('bad_request');
    if (to.status === 'Reversed') fail('not_found');
    var rows = want.map(function (i) { var x = find('guestids', 'id', i); if (!x || x.removed) fail('not_found'); return x; }), from = rows[0].stay;
    if (from === to.id || rows.some(function (x) { return x.stay !== from; })) fail('bad_request');
    var there = idsOf(to.id), names = [];
    ['id', 'pp'].forEach(function (kind) {
      var per = kind === 'id' ? 2 : 3, used = {}, groups = {};
      there.forEach(function (x) { if (x.kind === kind) used[Number(x.slot)] = 1; });
      rows.forEach(function (x) { if (x.kind === kind) { var g = Math.floor(Number(x.slot) / per); (groups[g] = groups[g] || []).push(x); } });
      Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (g) { // one person stays together: front and back
        var L = groups[g], t = -1, max = ID_MAX[kind] / per, i, k;
        if (kind === 'id' && L.length === 1) { // only a front or a back: it completes the one person there who misses exactly that side
          var side = Number(L[0].slot) % 2, half = []; for (i = 0; i < max; i++) if (used[i * 2 + 1 - side] && !used[i * 2 + side]) half.push(i);
          if (half.length === 1) t = half[0];
        }
        for (i = 0; t < 0 && i < max; i++) { var free = true; for (k = 0; k < per; k++) if (used[i * per + k]) free = false; if (free) t = i; }
        if (t < 0) fail('id_full');
        L.forEach(function (x) {
          var slot = t * per + Number(x.slot) % per, label = idLabel(kind, slot); used[slot] = 1; names.push(label);
          db.set('guestids', x, { stay: to.id, room: to.room, guest: to.guest, slot: slot, label: label, moved: 'Room ' + x.room + ' · ' + x.guest + ' · ' + stamp() + ' · ' + me.name });
        });
      });
    });
    archiveMark(from); archiveMark(to.id); // the photos go to the right folder in Drive with the next save
    return { room: to.room, guest: to.guest, moved: names, list: idsOf(from).map(idView) };
  };
  function comView(c) {
    return { id: c.id, date: c.date, name: c.name, type: c.type, phone: c.phone, vehicle: c.vehicle, guest: c.guest, room: c.room, amount: Number(c.amount || 0), method: c.method, pot: c.pot || '', ref: c.ref, note: c.note, by: c.by, at: c.at, edited: c.edited };
  }
  api.commissions = function (req) {
    var me = auth(req); needMgr(me);
    var r = monthRange(req), all = db.all('commissions').filter(function (c) { return !c.removed; });
    var list = all.filter(function (c) { return c.date >= r.from && c.date <= r.to; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.at < b.at ? 1 : -1); });
    var people = {}; all.forEach(function (c) { var k = c.phone || c.name; var p = people[k] || (people[k] = { name: c.name, type: c.type, phone: c.phone, vehicle: c.vehicle, total: 0, times: 0, last: '' }); p.total += Number(c.amount || 0); p.times++; if (c.date > p.last) { p.last = c.date; p.name = c.name; p.type = c.type; p.vehicle = c.vehicle || p.vehicle; } });
    return { month: r.month, list: list.map(comView), people: Object.keys(people).map(function (k) { return people[k]; }).sort(function (a, b) { return b.last < a.last ? -1 : 1; }),
      types: DESK_COMMISSION_TYPES, methods: METHODS, canApprove: canApprove(me), me: me.name };
  };
  api.commissionSave = function (req) {
    var me = auth(req); needMgr(me);
    var old = req.id ? find('commissions', 'id', req.id) || fail('not_found') : null;
    if (old && (old.removed || !canFix(me, old))) fail('not_allowed');
    var name = text(req.name, 80); if (!name) fail('name_required');
    var phone = phoneOk(req.phone); if (!phone) fail('phone_required');
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var date = isYmd(req.date) ? req.date : today(); if (date > today()) fail('date_future');
    var p = { date: date, name: name, type: DESK_COMMISSION_TYPES.indexOf(req.type) >= 0 ? req.type : 'Other', phone: phone, vehicle: text(req.vehicle, 20).toUpperCase(),
      guest: text(req.guest, 80), room: text(req.room, 40), amount: amt, method: req.method, ref: text(req.ref, 40), note: text(req.note, 300), pot: potOf(req, old) };
    if (old) { p.edited = stamp() + ' · ' + me.name; db.set('commissions', old, p); return { commission: comView(old) }; }
    p.id = id('K'); p.by = me.name; p.at = stamp(); p.edited = ''; p.removed = '';
    return { commission: comView(db.add('commissions', p)) };
  };
  api.commissionRemove = function (req) {
    var me = auth(req); needMgr(me);
    var c = find('commissions', 'id', req.id) || fail('not_found');
    if (c.removed || !canFix(me, c)) fail('not_allowed');
    db.set('commissions', c, { removed: stamp() + ' · ' + me.name });
    return {};
  };

  /* Owner: WhatsApp connection. The access token is kept in the script's private settings and never sent back to the app. */
  api.waStatus = function (req) {
    var me = auth(req); needOwner(me);
    var info = hooks.waInfo ? hooks.waInfo() : {};
    return { connected: waReady(), phoneId: info.phoneId || '', hasToken: !!info.hasToken, templates: DESK_WA,
      recent: db.all('wa').slice(-25).reverse().map(function (m) { return { at: m.at, to: m.to, name: m.name, kind: m.kind, status: m.status, info: m.info }; }),
      bills: db.all('bills').slice(-10).reverse().map(function (b) { return { no: b.no, guest: b.guest, wa: b.wa || '' }; }) };
  };
  api.waSave = function (req) {
    var me = auth(req); needOwner(me);
    if (!hooks.waSave) fail('not_available');
    hooks.waSave({ phoneId: text(req.phoneId, 40), token: req.waToken ? String(req.waToken).trim() : null, clear: !!req.clear });
    return api.waStatus(req);
  };
  api.waTest = function (req) {
    var me = auth(req); needOwner(me);
    if (!waReady()) fail('wa_not_connected');
    var to = phoneOk(req.phone); if (!to) fail('phone_required');
    var mid = hooks.waSend('hello_world', to, [], null, null, null, 'en_US');
    return { sent: true, id: mid };
  };

  /* Owner only: entry and exit per person per day. */
  api.attendance = function (req) {
    var me = auth(req); needArea(me, 'attendance');
    var from = isYmd(req.from) ? req.from : addDays(today(), -6), to = isYmd(req.to) ? req.to : today(), soon = plusHours(stamp(), -0.25);
    var rows = db.all('wifi').filter(function (w) { return w.date >= from && w.date <= to && (!req.name || w.name === req.name); })
      .map(function (w) { var vs = wifiVisits(w); return { date: w.date, name: w.name, role: w.role, first: w.first, last: w.exitSet || w.last, autoLast: w.last, exitSet: w.exitSet || '', exitBy: w.exitBy || '', choices: exitChoices(w),
        outs: lastLogs(w, 'logout'), ins: lastLogs(w, 'login'), phone: staffPhone(w.name),
        visits: vs.map(function (v, i) { return { in: v.in, out: v.out, mins: Math.round(minutesBetween(v.in, v.out)), last: i === vs.length - 1 }; }),
        opens: Number(w.opens || 0), device: w.device, lastDevice: w.lastDevice, now: !w.exitSet && w.date === today() && w.last >= soon }; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.first < b.first ? -1 : 1); });
    var people = db.all('staff').filter(function (p) { return DESK_WIFI_ROLES.indexOf(p.role) >= 0; }).map(function (p) { return { name: p.name, role: p.role, active: yes(p.active) }; });
    var noPhone = db.all('staff').filter(function (p) { return yes(p.active) && DESK_WIFI_ROLES.indexOf(p.role) >= 0 && !digits(p.phone); }).map(function (p) { return p.name; });
    return { spot: !!home(), from: from, to: to, rows: rows, people: people, noPhone: noPhone, wifi: wifiList(), others: otherNets().filter(function (x) { return wifiList().indexOf(x.ip) < 0; }) };
  };
  /* Live: every open copy of the app sends a small "still open" signal each minute. The owner sees if the app is open on the guest house PC. */
  function liveList() { try { var a = JSON.parse(db.kvGet('live') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  api.beat = function (req) {
    var me = auth(Object.assign({}, req, { _noSeen: true })), dev = text(req.device, 80), now = Date.now();
    var a = liveList().filter(function (x) { return now - x.t < 600000 && !(x.name === me.name && x.dev === dev); });
    /* At the guest house: on its Wi-Fi, or the phone's location within 50 m of the guest house spot (owner, 9 Dec 2026) */
    var how = req.wifi ? 'wifi' : '', l = req.loc || {}, h = home(), lat = Number(l.lat), lng = Number(l.lng), acc = Math.max(0, Number(l.acc) || 0);
    if (!how && h && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat === 0 && lng === 0) && metres(h, { lat: lat, lng: lng }) <= DESK_HERE_RADIUS + Math.min(acc, 50)) how = 'near';
    var since = ''; if (how) { var hs = {}; try { hs = JSON.parse(db.kvGet('herenow') || '{}') || {}; } catch (e) { hs = {}; }
      var prev = hs[me.name]; since = prev && now - prev.t < 900000 ? prev.since : stamp(); hs[me.name] = { since: since, t: now };
      Object.keys(hs).forEach(function (k) { if (now - hs[k].t > 900000) delete hs[k]; }); db.kvSet('herenow', JSON.stringify(hs), 43200);
      db.kvSet('herelast', JSON.stringify({ name: me.name, role: me.role, how: how, at: stamp() }), 2592000); } // shown when no one is there now
    a.push({ name: me.name, role: me.role, dev: dev, wifi: !!req.wifi, shown: !!req.shown, t: now, at: stamp(), how: how, since: since });
    db.kvSet('live', JSON.stringify(a.slice(-30)), 21600);
    if (req.wifi && isDesk(dev)) db.kvSet('pclast', JSON.stringify({ name: me.name, dev: dev, at: stamp() }), 21600);
    return { ok: true };
  };
  /* Today page: who is at the guest house now (app open on its Wi-Fi or within 50 m), seen in the last 3 minutes */
  api.here = function (req) {
    var me = auth(req); // shown to every staff member (owner, 9 Dec 2026): reception always, plus who is here now
    var now = Date.now(), seen = {}, out = [];
    liveList().filter(function (x) { return x.how && now - x.t < 180000; }).sort(function (a, b) { return b.t - a.t; }).forEach(function (x) {
      if (seen[x.name]) return; seen[x.name] = 1; out.push({ name: x.name, role: x.role, how: x.how, since: x.since || x.at, dev: x.dev, phone: staffPhone(x.name) }); });
    var res = { people: out.sort(function (a, b) { return String(a.since) < String(b.since) ? -1 : 1; }), at: stamp(), spot: !!home() };
    if (me.role === 'Owner' && !out.length) { // only the owner sees who was last here; others get the reception number only
      var last = null; try { last = JSON.parse(db.kvGet('herelast') || 'null'); } catch (e) { last = null; }
      var w = db.all('wifi').filter(function (x) { return x.last; }).sort(function (a, b) { return a.last < b.last ? 1 : -1; })[0];
      if (w && (!last || String(w.last) > String(last.at || ''))) last = { name: w.name, role: w.role, how: 'wifi', at: w.last };
      if (last) { last.phone = staffPhone(last.name); res.last = last; }
    }
    return res;
  };
  api.live = function (req) {
    var me = auth(req); needArea(me, 'attendance');
    var now = Date.now(), all = liveList().filter(function (x) { return now - x.t < 150000; });
    var pc = all.filter(function (x) { return x.wifi && isDesk(x.dev); }).map(function (x) { return { name: x.name, role: x.role, dev: x.dev, shown: x.shown, ago: Math.round((now - x.t) / 1000) }; });
    var last = null; try { last = JSON.parse(db.kvGet('pclast') || 'null'); } catch (e) {}
    return { pc: pc, last: last, others: all.filter(function (x) { return !(x.wifi && isDesk(x.dev)) && x.name !== me.name; }).map(function (x) { return { name: x.name, role: x.role, dev: x.dev, wifi: x.wifi, ago: Math.round((now - x.t) / 1000) }; }) };
  };

  /* Owner: who changed what (new server only: every change is written in the database's change log) */
  api.changeLog = function (req) {
    var me = auth(req); needArea(me, 'changelog');
    if (!hooks.changeLog) fail('changelog_unavailable');
    var rows = hooks.changeLog({ lim: 80, before: req.before ? Number(req.before) : null, who: req.who ? text(req.who, 60) : null }) || [];
    var names = {}; Object.keys(DESK_SCHEMA).forEach(function (t) { names[t] = DESK_SCHEMA[t].sheet; });
    return { rows: rows.map(function (r) { return { id: r.id, at: r.at, who: r.who || '', action: r.action || '', tab: names[r.tbl] || String(r.tbl || '').replace(/^sheet:/, ''), tbl: r.tbl, after: r.after, before: r.before }; }),
      people: db.all('staff').map(function (p) { return p.name; }) };
  };

  /* Owner: choose the real exit time for a person's day (one of their last 3 app opens on the desk computer), or go back to automatic. */
  api.attendanceExit = function (req) {
    var me = auth(req); needArea(me, 'attendance');
    var w = db.all('wifi').filter(function (x) { return x.date === req.date && x.name === req.name; })[0] || fail('not_found');
    var at = String(req.at || '');
    if (at && !exitChoices(w).concat(wifiLogs(w)).some(function (c) { return c.at === at; }) && at !== w.first) fail('bad_time');
    if (at && at < w.first) fail('bad_time');
    db.set('wifi', w, { exitSet: at, exitBy: at ? me.name + ' · ' + stamp() : '' });
    return { ok: true };
  };
  /* Owner: "I am at the guest house" — saves the phone's spot; "At the guest house now" counts 50 m around it. */
  api.attendancePlace = function (req) {
    var me = auth(req); needOwner(me);
    var l = req.loc || {}, lat = Number(l.lat), lng = Number(l.lng);
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) || (lat === 0 && lng === 0)) fail('bad_location');
    cfgSet('home', lat.toFixed(6) + ',' + lng.toFixed(6) + ',' + DESK_ATTEND_RADIUS);
    return { spot: true };
  };
  /* Owner: save / remove the guest house Wi-Fi (its internet address). */
  api.attendanceWifi = function (req) {
    var me = auth(req); needArea(me, 'attendance');
    var ip = cleanIp(req.ip); if (!ip) fail('bad_network');
    var list = wifiList().filter(function (x) { return x !== ip; });
    if (!req.remove) list.unshift(ip);
    cfgSet('wifi', JSON.stringify(list.slice(0, 6)));
    return { wifi: list.slice(0, 6) };
  };

  /* Add or correct the transaction / reference number of a payment (no money changes). After check-out: Manager / Owner only. */
  api.paymentRef = function (req) {
    var me = auth(req); needMgr(me);
    var p = find('payments', 'id', req.id) || fail('no_payment');
    if (p.voided || p.method === FROM_ADV) fail('no_payment');
    var stays = p.stay ? [stay(p.stay)] : db.all('stays').filter(function (x) { return p.booking && x.booking === p.booking; });
    stays.forEach(function (x) { lockedOut(me, x); });
    db.set('payments', p, { ref: text(req.ref, 40) });
    stays.forEach(function (x) { afterChange(x, me, x.roomTotal); });
    if (p.stay) return { stay: stayView(stays[0], me) };
    var b = find('bookings', 'id', p.booking); return b ? { booking: bookingView(b, me) } : {};
  };

  /* Cancel a payment that was entered by mistake (wrong amount, entered twice). It stays visible in the sheet as voided. */
  api.voidPayment = function (req) {
    var me = auth(req); needMgr(me);
    var p = find('payments', 'id', req.id) || fail('no_payment');
    if (p.voided || p.method === FROM_ADV) fail('no_payment');
    if (!text(req.reason, 200)) fail('reason_required');
    if (p.stay) lockedOut(me, stay(p.stay));
    var g = gate(me, 'voidPayment', req, (p.stay ? 'Room ' + p.room : 'Booking ' + p.booking) + ': cancel ' + (Number(p.amount) < 0 ? 'refund' : 'payment') + ' of ₹' + Math.abs(p.amount) + ' (' + p.method + (p.ref ? ' ' + p.ref : '') + ', ' + p.at + ', by ' + p.by + ')');
    if (g) return g;
    db.set('payments', p, { voided: 'Voided by ' + who(me, req) + ' ' + stamp() + ': ' + text(req.reason, 120) });
    if (p.stay) { var s = stay(p.stay); recompute(s); afterChange(s, me, s.roomTotal); return { stay: stayView(s, me) }; }
    var b = find('bookings', 'id', p.booking); if (b) { recomputeBooking(b); return { booking: bookingView(b, me) }; }
    return {};
  };

  /* change the amount of a recorded payment (the old entry is kept as voided, a corrected one is added) */
  api.payAmount = function (req) {
    var me = auth(req); needMgr(me);
    var p = find('payments', 'id', req.id) || fail('no_payment');
    if (p.voided || p.method === FROM_ADV) fail('no_payment');
    var neg = Number(p.amount) < 0, a = money(req.amount); if (!(a > 0)) fail('invalid_amount');
    if (a === Math.abs(Number(p.amount))) fail('same_amount');
    if (!text(req.reason, 200)) fail('reason_required');
    if (p.stay) lockedOut(me, stay(p.stay));
    var g = gate(me, 'payAmount', req, (p.stay ? 'Room ' + p.room : 'Booking ' + p.booking) + ': change ' + (neg ? 'refund' : 'payment') + ' of ₹' + Math.abs(p.amount) + ' to ₹' + a + ' (' + p.method + (p.ref ? ' ' + p.ref : '') + ', ' + p.at + ')');
    if (g) return g;
    db.set('payments', p, { voided: 'Corrected to ₹' + a + ' by ' + who(me, req) + ' ' + stamp() + ': ' + text(req.reason, 120) });
    db.add('payments', { id: id('P'), at: p.at, stay: p.stay, room: p.room, amount: neg ? -a : a, method: p.method, note: text((p.note ? p.note + ' · ' : '') + 'corrected from ₹' + Math.abs(p.amount), 120), by: p.by, booking: p.booking, ref: p.ref });
    if (p.stay) { var s = stay(p.stay); recompute(s); afterChange(s, me, s.roomTotal); return { stay: stayView(s, me) }; }
    var b = find('bookings', 'id', p.booking);
    if (b) { recomputeBooking(b); db.all('stays').forEach(function (x) { if (x.booking === b.id) recompute(x); }); return { booking: bookingView(b, me) }; }
    return {};
  };

  /* Edit a recorded payment: the amount, how it was paid, or this much cash and this much UPI (owner, 2 Jan 2027). The old entry is kept as voided; the date and time stay. */
  api.payEdit = function (req) {
    var me = auth(req); needMgr(me);
    var p = find('payments', 'id', req.id) || fail('no_payment');
    if (p.voided || p.method === FROM_ADV) fail('no_payment');
    var neg = Number(p.amount) < 0, L = payList(Array.isArray(req.split) && req.split.length ? req : fail('split_bad'), null), tx = function (x) { return x.method + ' ₹' + x.amount + (x.ref ? ' (' + x.ref + ')' : ''); };
    if (L.length === 1 && L[0].amount === Math.abs(Number(p.amount)) && L[0].method === p.method) fail('same_amount');
    if (!text(req.reason, 200)) fail('reason_required');
    if (p.stay) lockedOut(me, stay(p.stay));
    var now = L.map(tx).join(' + '), was = p.method + ' ₹' + Math.abs(p.amount);
    var g = gate(me, 'payEdit', req, (p.stay ? 'Room ' + p.room : 'Booking ' + p.booking) + ': change ' + (neg ? 'refund' : 'payment') + ' of ' + was + (p.ref ? ' (' + p.ref + ')' : '') + ', ' + p.at + ' to ' + now);
    if (g) return g;
    db.set('payments', p, { voided: 'Corrected to ' + now + ' by ' + who(me, req) + ' ' + stamp() + ': ' + text(req.reason, 120) });
    L.forEach(function (x) { db.add('payments', { id: id('P'), at: p.at, stay: p.stay, room: p.room, amount: neg ? -x.amount : x.amount, method: x.method, note: text((p.note ? p.note + ' · ' : '') + 'corrected from ' + was, 120), by: p.by, booking: p.booking, ref: x.ref }); });
    if (p.stay) { var s = stay(p.stay); recompute(s); afterChange(s, me, s.roomTotal); return { stay: stayView(s, me) }; }
    var b = find('bookings', 'id', p.booking);
    if (b) { recomputeBooking(b); db.all('stays').forEach(function (x) { if (x.booking === b.id) recompute(x); }); return { booking: bookingView(b, me) }; }
    return {};
  };

  api.checkOut = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id);
    if (s.status !== 'In house') fail('not_in_house');
    var nights = Math.round(Number(req.nights)); if (!(nights >= 1 && nights <= 365)) fail('bad_nights');
    if (me.role === 'Receptionist' && nights < Math.max(1, Math.round(dayNum(today()) - dayNum(s.checkin)))) fail('ask_manager_nights');
    var pend = legNext(s);
    if (pend && pend.from < today()) fail('shift_pending'); // should have shifted already: the desk says first if it happened
    if (pend) db.set('stays', s, { legs: legsPack(legsRaw(s).filter(function (g) { return g.d; })) }); // leaves before the planned shift
    db.set('stays', s, { nights: nights, checkout: addDays(s.checkin, nights), status: 'Checked out', outBy: me.name, outAt: stamp() });
    recompute(s);
    var r = find('rooms', 'room', s.room);
    if (r && r.stay === s.id) db.set('rooms', r, { status: 'Needs cleaning', stay: '', updated: stamp(), by: me.name });
    extrasOf(s.id).forEach(function (c) { var li = linenItem(c.item); if (li) linenMove(li, Number(c.qty), 'rooms', backPlace(li, 'wash'), 'Guest checked out (extra given during the stay)', s.room, me.name); db.set('charges', c, { note: DESK_EXTRA_NOTE + ' (returned at check-out)' }); });
    if (s.comp) return { stay: stayView(s, me), member: null, bill: null, comp: true }; // free stay: no bill, no points
    var member = null, memBefore = memberOf(s.phone);
    if (hooks.onCheckout && s.phone) {
      try { member = hooks.onCheckout({ id: s.id, phone: s.phone, guest: s.guest, room: s.room, nights: nights, roomTotal: Number(s.roomTotal || 0), checkin: s.checkin, checkout: s.checkout }); } catch (e) { member = null; }
    }
    billFields(s, req);
    if (!s.email && memBefore && memBefore.email) db.set('stays', s, { email: memBefore.email });
    var bm = memBefore ? { level: memBefore.tier, earned: member ? member.points : null, balance: member ? member.balance : memBefore.points } : null;
    if (bm) { var sv0 = legSaved(s); if (sv0 > 0) bm.saved = sv0; }
    var b = saveBill(s, me, bm); // emailed automatically DESK_BILL_DELAY_HOURS after check-out
    /* the check-out was reversed earlier: same invoice number, dated today, sending switched back on */
    if (/^On hold/.test(String(b.row.status || ''))) {
      pdfClear(b.row.id);
      db.set('bills', b.row, { at: stamp(), status: s.email ? 'Scheduled' : 'No email', sendAt: plusHours(stamp(), DESK_BILL_DELAY_HOURS), wa: !s.phone ? 'No phone' : s.waOk === 'Yes' ? 'Waiting' : 'No WhatsApp consent', pdf: '' });
    }
    return { stay: stayView(s, me), member: member, bill: billInfo(s, b), emailed: '' };
  };

  /* A guest was checked out by mistake and is still staying. Manager / Owner reverse it at once; a receptionist's
     reverse goes to them as a request. The stay is In house again, the room Occupied, the bill is put on hold
     (nothing is emailed or sent; the same invoice number is used at the real check-out) and the member points
     given for the stay are taken back until then. Possible within DESK_UNDO_DAYS of the check-out. */
  var DESK_UNDO_DAYS = 7;
  function undoBlock(s) {
    if (s.status !== 'Checked out') return 'not_checked_out';
    if (s.outAt && plusHours(s.outAt, DESK_UNDO_DAYS * 24) < stamp()) return 'undo_too_late';
    var r = find('rooms', 'room', s.room);
    if (!r) return 'no_room';
    if (r.stay && r.stay !== s.id) return 'room_taken';
    if (db.all('stays').some(function (x) { return x.id !== s.id && Number(x.room) === Number(s.room) && x.status === 'In house'; })) return 'room_taken';
    return '';
  }
  /* ---- Reverse a check-in made by mistake (e.g. an advance booking checked in before the guest came) ----
     From a room, or from the booking. A booking's rooms always go back together: every room becomes Ready again, the booking is Confirmed again
     (its advance stays on the booking), and the free welcome items go back to stock. The mistaken stays are kept as "Reversed" for the record.
     Not allowed once money has been taken in the room or anything has been put on the bill: those must be corrected first. */
  function checkinUndoList(sOrB, isBooking) {
    var b = isBooking ? sOrB : (sOrB.booking ? find('bookings', 'id', sOrB.booking) : null);
    var list = b ? db.all('stays').filter(function (x) { return x.booking === b.id && x.status === 'In house'; }) : [sOrB];
    return { b: b, list: list };
  }
  function checkinUndoBlock(u) {
    if (!u.list.length || u.list.some(function (x) { return x.status !== 'In house'; })) return 'not_in_house';
    if (u.b && u.b.status !== 'Checked in') return 'not_checked_in';
    if (u.b && db.all('stays').some(function (x) { return x.booking === u.b.id && x.status === 'Checked out'; })) return 'undo_some_left';
    if (u.list.some(function (x) { return paymentsOf(x.id).some(function (p) { return p.method !== FROM_ADV; }); })) return 'undo_has_money';
    if (u.list.some(function (x) { return chargesOf(x.id).some(function (c) { return c.free !== 'Yes'; }) || boughtOf(x.id).length; })) return 'undo_has_items';
    return '';
  }
  api.undoCheckin = function (req) {
    var me = auth(req); needMgr(me);
    var u = req.booking ? checkinUndoList(find('bookings', 'id', String(req.booking)) || fail('no_booking'), true) : checkinUndoList(stay(req.id), false);
    var why = checkinUndoBlock(u); if (why) fail(why);
    var reason = text(req.reason, 200); if (!reason) fail('reason_required');
    var rooms = u.list.map(function (x) { return Number(x.room); }).sort(function (a, c) { return a - c; });
    var g = gate(me, 'undoCheckin', req, (u.b ? 'Booking ' + u.b.id + ' · ' + u.b.guest : u.list[0].guest) + ': reverse the check-in, room ' + rooms.join(', ') + ' back to Ready');
    if (g) return g;
    var by = who(me, req), mark = 'Check-in reversed by ' + by + ' ' + stamp();
    u.list.forEach(function (x) {
      chargesOf(x.id).forEach(function (c) { // only free lines can be here: water, welcome kit, extra bedding
        var it = find('items', 'item', c.item); if (it) moveStock(it, Number(c.qty), 'Check-in reversed', x.room, me.name);
        if (c.note === DESK_EXTRA_NOTE) { var li = linenItem(c.item); if (li) linenMove(li, Number(c.qty), 'rooms', 'store', 'Check-in reversed', x.room, me.name); }
        db.set('charges', c, { removed: mark });
      });
      paymentsOf(x.id).forEach(function (p) { db.set('payments', p, { voided: mark }); }); // only the advance carried over from the booking: it stays on the booking
      db.all('wa').forEach(function (m) { if (m.ref === x.id && m.status === 'Waiting') db.set('wa', m, { status: 'Cancelled', info: 'Check-in reversed' }); });
      db.set('stays', x, { status: 'Reversed', legs: '', booking: '', outBy: me.name, outAt: stamp(), roomTotal: 0, extras: 0, paid: 0, balance: 0,
        notes: text((x.notes ? x.notes + ' · ' : '') + mark + (u.b ? ' (booking ' + u.b.id + ')' : '') + ': ' + reason, 1000) });
      var r = find('rooms', 'room', x.room); if (r && r.stay === x.id) db.set('rooms', r, { status: 'Ready', stay: '', updated: stamp(), by: me.name });
    });
    if (u.b) { db.set('bookings', u.b, { status: 'Confirmed', closedBy: '', closedAt: '', closeNote: '', notes: text((u.b.notes ? u.b.notes + ' · ' : '') + mark + ': ' + reason, 1000) }); recomputeBooking(u.b); }
    return { rooms: rooms, booking: u.b ? bookingView(u.b, me) : null };
  };
  api.undoCheckout = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id), why = undoBlock(s);
    if (why) fail(why);
    var until = isYmd(req.checkout) ? req.checkout : (s.checkout > today() ? s.checkout : addDays(today(), 1));
    if (until < today()) fail('bad_checkout_date');
    var nights = Math.round(dayNum(until) - dayNum(s.checkin));
    if (!(nights >= 1 && nights <= 365)) fail('bad_nights');
    var clash = db.all('bookings').filter(function (b) { return b.status === 'Confirmed' && roomList(b.rooms).indexOf(Number(s.room)) >= 0 && overlaps(b.checkin, b.checkout, today(), until); })[0];
    if (clash) fail('room_booked');
    var reason = text(req.reason, 200); if (!reason) fail('reason_required');
    var g = gate(me, 'undoCheckout', req, 'Room ' + s.room + ' · ' + s.guest + ': reverse the check-out (guest is still staying, now leaving ' + until + ')');
    if (g) return g;
    var rt0 = Number(s.roomTotal || 0);
    var note = 'Check-out by ' + (s.outBy || '?') + ' at ' + (s.outAt || '?') + ' reversed by ' + who(me, req) + ' ' + stamp() + ': ' + reason;
    db.set('stays', s, { status: 'In house', nights: nights, checkout: until, outBy: '', outAt: '', notes: text((s.notes ? s.notes + ' · ' : '') + note, 1000) });
    recompute(s);
    db.set('rooms', find('rooms', 'room', s.room), { status: 'Occupied', stay: s.id, updated: stamp(), by: me.name });
    if (s.phone && rt0 > 0) {
      try {
        if (hooks.onCheckoutUndo) hooks.onCheckoutUndo({ id: s.id, phone: s.phone, room: s.room, roomTotal: rt0, checkin: s.checkin });
        else if (hooks.onStayChange) hooks.onStayChange({ id: s.id, phone: s.phone, room: s.room, nights: 0, checkin: s.checkin, checkout: s.checkin, roomTotal: 0, before: rt0 });
      } catch (e) {}
    }
    var row = billOfStay(s.id);
    if (row) {
      pdfClear(row.id);
      var rest = String(row.stays || '').split(',').filter(function (x) { return x && x !== s.id; }).map(function (x) { return find('stays', 'id', x); }).filter(function (x) { return x && x.status === 'Checked out'; });
      if (rest.length) { // other rooms of the guest stay on the invoice; this room comes back on it at its real check-out
        db.set('bills', row, { stay: rest[0].id, stays: rest.map(function (x) { return x.id; }).join(','), pdf: '' }); db.set('stays', s, { bill: '' });
        saveBill(rest[0], me, null, true);
      } else db.set('bills', row, { status: 'On hold · check-out reversed', wa: row.wa === 'Waiting' ? 'On hold' : row.wa, pdf: '', edited: stamp() + ' · ' + me.name + ' · check-out reversed' });
    }
    archiveMark(s.id);
    return { stay: stayView(s, me) };
  };

  /* a bill for several rooms belongs to its first room: changes and sending always go through that one */
  function billLead(s) { var row = billOfStay(s.id), l = row && row.stays && row.stay !== s.id ? find('stays', 'id', row.stay) : null; return l && l.status === 'Checked out' ? l : s; }
  /* Reception: this room gets its own bill (someone else pays for it), or goes back on the guest's one bill. Only while the guest is in house. */
  api.billSolo = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id); if (s.status !== 'In house') fail('not_in_house');
    db.set('stays', s, { billSolo: req.solo ? 'Yes' : '' });
    return { stay: stayView(s, me) };
  };
  /* Bills. Front desk can see, download, WhatsApp and email them; only a Manager or the Owner can change them. */
  api.bill = function (req) {
    var me = auth(req); needMgr(me);
    var s = billLead(checkedOut(req)), keys = ['name', 'title', 'address', 'email', 'company', 'gstin'], change = {};
    keys.forEach(function (k) { if (req[k] != null) change[k] = req[k]; });
    if (Object.keys(change).length) needApprover(me);
    var edited = billFields(s, change);
    var b = saveBill(s, me, null, edited);
    return { bill: billInfo(s, b) };
  };
  /* The staff app uploads the PDF once at check-out; after that only a Manager or the Owner can replace it (after a change). */
  api.billPdf = function (req) {
    var me = auth(req); needMgr(me);
    var s = billLead(checkedOut(req)), b = saveBill(s, me, null);
    if (b.row.pdf && !canApprove(me)) fail('not_allowed');
    if (b.row.status === 'Sent' && !canApprove(me)) fail('not_allowed');
    pdfStore(b, req.pdf);
    return { bill: billInfo(s, b) };
  };
  /* Manager / Owner: email now, stop the automatic email, or switch it back on. */
  api.billSchedule = function (req) {
    var me = auth(req); needApprover(me);
    var s = billLead(checkedOut(req)), b = saveBill(s, me, null), what = String(req.what || '');
    if (what === 'stop') db.set('bills', b.row, { status: 'Stopped by ' + me.name, wa: b.row.wa === 'Waiting' ? 'Stopped' : b.row.wa });
    else if (what === 'resume') { if (!s.email && !s.phone) fail('invalid_email'); db.set('bills', b.row, { status: s.email ? 'Scheduled' : 'No email', wa: b.row.wa === 'Stopped' ? 'Waiting' : b.row.wa, sendAt: b.row.sendAt > stamp() ? b.row.sendAt : stamp() }); }
    else if (what === 'now') sendBill(b, String(s.email || ''), req.pdf || pdfOf(b.row.id));
    else fail('bad_request');
    return { bill: billInfo(s, b) };
  };
  api.billSend = function (req) {
    var me = auth(req); needMgr(me);
    var s = billLead(checkedOut(req));
    if (req.email != null && String(req.email).trim() !== String(s.email || '')) { needApprover(me); billFields(s, { email: req.email }); }
    var b = saveBill(s, me, null);
    sendBill(b, String(s.email || ''), req.pdf || pdfOf(b.row.id));
    return { bill: billInfo(s, b), emailed: s.email };
  };
  /* "Send on WhatsApp" in the bill panel: sends the PDF bill straight to the guest from +91 75011 01137 (no need to attach anything). */
  api.billWhatsApp = function (req) {
    var me = auth(req); needMgr(me);
    if (!waReady()) fail('wa_not_connected');
    if (!waAutoOn()) fail('wa_paused'); // sent by hand from this phone instead (the app opens WhatsApp with the text and the bill link)
    var s = billLead(checkedOut(req)), b = saveBill(s, me, null);
    var ph = phoneOk(req.phone || s.phone || ''); if (!ph) fail('phone_required');
    if (s.waOk !== 'Yes') { if (!req.agreed) fail('wa_no_consent'); db.set('stays', s, { waOk: 'Yes' }); } // reception asked the guest just now
    if (waOptedOut(ph)) fail('wa_opted_out');
    var pdf = req.pdf || pdfOf(b.row.id); if (!pdf) fail('no_pdf');
    var row = b.row, keep = row.phone;
    row.phone = ph;
    try { waBillWith(row, pdf); }
    catch (e) { row.phone = keep; var m = String(e && e.message || e); throw new Error(/template|132001|does not exist|not approved|Template/i.test(m) ? 'wa_template_pending' : /^[a-z_]+$/.test(m) ? m : 'wa_send_failed'); }
    row.phone = keep;
    db.set('bills', row, { wa: 'Sent ' + stamp() + ' by ' + me.name });
    return { bill: billInfo(s, b), sentTo: ph };
  };
  /* Runs the automatic emails (called by a timer in Google, and when the app is used). */
  api.driveInfo = function (req) {
    var me = auth(req); needMgr(me);
    var a = find('archive', 'stay', req.stay);
    return { folder: a && a.folder ? a.folder : '', at: a ? a.at : '', waiting: !!(a && a.dirty) };
  };
  /* ================= Keeping the app fast for years =================
     Once a day (night timer) records older than the cut-off are MOVED (never deleted) to the archive Sheet
     "Nikadi Records Archive", same tab names. Whole months only, so the yearly report stays exact: before a month
     leaves, its totals are added to "Monthly totals (old records)". Old bills still open from their QR code. */
  var KEEP_MONTHS = 13, KEEP_MONTHS_FAST = 3, KEEP_MONTHS_BILLS = 4; // bills: 4 months (the full bill stays in the archive and opens from its QR code)
  // money records: 13 months · stock log, WhatsApp inbox, sessions: 3 months
  function monthsBack(n) { var y = +today().slice(0, 4), m = +today().slice(5, 7) - n; while (m < 1) { m += 12; y--; } return y + '-' + pad(m) + '-01'; }
  function archivePlan() {
    var cut = monthsBack(KEEP_MONTHS), cutFast = monthsBack(KEEP_MONTHS_FAST), cutBills = monthsBack(KEEP_MONTHS_BILLS), now = stamp();
    function before(v, c) { v = String(v || ''); return !!v && v.slice(0, 10) < (c || cut); }
    var inHouse = {}; db.all('stays').forEach(function (x) { if (x.status === 'In house') inHouse[x.id] = 1; });
    var oldStay = {}; db.all('stays').forEach(function (x) { if (x.status === 'Checked out' && before(x.checkout)) oldStay[x.id] = 1; });
    var openBk = { Pending: 1, Confirmed: 1 };
    return {
      cut: cut,
      stays: function (x) { return !!oldStay[x.id]; },
      charges: function (x) { return before(x.at) && !inHouse[x.stay]; },
      payments: function (x) { return before(x.at) && !inHouse[x.stay]; },
      bookings: function (x) { return !openBk[x.status] && before(x.checkout); },
      bills: function (x) { return before(x.at, cutBills) && !inHouse[x.stay] && x.wa !== 'Waiting' && x.status !== 'Scheduled' && !/^On hold/.test(String(x.status || '')); },
      requests: function (x) { return x.status !== 'Pending' && before(x.at); },
      service: function (x) { return before(x.date); },
      expenses: function (x) { return before(x.date); },
      commissions: function (x) { return before(x.date); },
      guestids: function (x) { return before(x.at) && !inHouse[x.stay]; },
      archive: function (x) { return !!oldStay[x.stay]; },
      wa: function (x) { return x.status !== 'Waiting' && before(x.at); },
      wifi: function (x) { return before(x.date); },
      attendance: function (x) { return before(x.inAt); },
      stocklog: function (x) { return before(x.at, cutFast); },
      wamsgs: function (x) { return before(x.at, cutFast); },
      sessions: function (x) { return String(x.expires || '') < now && before(x.expires, cutFast); }
    };
  }
  /* add the totals of the records that are leaving to "Monthly totals" (per month, added to what is already there) */
  function summarize(moving) {
    var add = {};
    function mo(k) { return add[k] || (add[k] = { rooms: 0, extras: 0, nights: 0, stays: 0, guests: 0, collected: 0, refunds: 0, byMethod: {}, items: {} }); }
    (moving.stays || []).forEach(function (st) { var m = mo(String(st.checkout).slice(0, 7)); m.rooms += Number(st.roomTotal || 0); m.extras += Number(st.extras || 0); m.nights += Number(st.nights || 0); m.stays++; m.guests += Number(st.guests || 0); });
    (moving.charges || []).forEach(function (c) {
      if (c.removed) return; var it = mo(String(c.at).slice(0, 7)).items, k = c.item; it[k] = it[k] || { qty: 0, free: 0, amount: 0 };
      if (c.free === 'Yes') it[k].free += Number(c.qty || 0); else { it[k].qty += Number(c.qty || 0); it[k].amount += Number(c.total || 0); }
    });
    (moving.payments || []).forEach(function (p) {
      if (p.voided || p.method === FROM_ADV || !p.at) return; var m = mo(String(p.at).slice(0, 7)), a = Number(p.amount || 0);
      if (a >= 0) m.collected += a; else m.refunds += -a; m.byMethod[p.method] = (m.byMethod[p.method] || 0) + a;
    });
    Object.keys(add).sort().forEach(function (k) {
      var a = add[k], row = find('summary', 'month', k), o = row ? { rooms: +row.rooms, extras: +row.extras, nights: +row.nights, stays: +row.stays, guests: +row.guests, collected: +row.collected, refunds: +row.refunds,
        byMethod: jsonOr(row.byMethod, {}), items: jsonOr(row.items, {}) } : { rooms: 0, extras: 0, nights: 0, stays: 0, guests: 0, collected: 0, refunds: 0, byMethod: {}, items: {} };
      ['rooms', 'extras', 'nights', 'stays', 'guests', 'collected', 'refunds'].forEach(function (f) { o[f] += a[f]; });
      Object.keys(a.byMethod).forEach(function (m) { o.byMethod[m] = (o.byMethod[m] || 0) + a.byMethod[m]; });
      Object.keys(a.items).forEach(function (i) { var t = o.items[i] = o.items[i] || { qty: 0, free: 0, amount: 0 }; t.qty += a.items[i].qty; t.free += a.items[i].free; t.amount += a.items[i].amount; });
      var rec = { rooms: o.rooms, extras: o.extras, nights: o.nights, stays: o.stays, guests: o.guests, collected: o.collected, refunds: o.refunds, byMethod: JSON.stringify(o.byMethod), items: JSON.stringify(o.items) };
      if (row) db.set('summary', row, rec); else db.add('summary', Object.assign({ month: k }, rec));
    });
  }
  function jsonOr(v, d) { try { return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function archiveOld() {
    if (!db.moveOut) return { moved: {} };
    var plan = archivePlan(), moving = {}, moved = {};
    Object.keys(plan).forEach(function (t) { if (t === 'cut') return; var a = db.all(t).filter(plan[t]); if (a.length) moving[t] = a; });
    if (!Object.keys(moving).length) return { moved: {}, cut: plan.cut };
    (moving.bills || []).forEach(function (b) { // remember the highest invoice number of each year, so numbering carries on
      var m = /^(.*\/)(\d+)$/.exec(String(b.no)); if (!m) return;
      if (Number(m[2]) > (Number(cfgGet('billMax ' + m[1])) || 0)) cfgSet('billMax ' + m[1], m[2]);
    });
    cashFold(moving); // the cash totals no longer need the old records
    summarize(moving); // totals first: if anything fails after this, the records are still in the main Sheet (nothing lost)
    Object.keys(moving).forEach(function (t) { db.moveOut(t, moving[t]); moved[t] = moving[t].length; });
    return { moved: moved, cut: plan.cut };
  }
  api._archiveOld = function (opt) {
    var d = today();
    if (!(opt && opt.force) && cfgGet('lastArchive') === d) return { skipped: true };
    var r = archiveOld(); cfgSet('lastArchive', d); return r;
  };

  /* Timer (every 10 minutes): guests still in the room after 9:30 AM on check-out day get ₹500 late check-out on the bill, once.
     Never added again for that stay, even if the front desk removed it. Free stays (comp) get nothing; Platinum members get it free (their perk). */
  function lateCheckoutRun() {
    var t = today(), now = stamp(), hm = now.slice(11), out = [];
    if (cfgGet('lateAuto') !== 'on') return out; // owner, 8 Dec 2026: switched off (front desk adds late check-out by hand). Set config lateAuto = on to bring it back.
    if (hm < DESK_LATE_GRACE) return out;
    var it = find('items', 'item', DESK_LATE_ITEM), full = hm >= DESK_LATE_FULL_TIME;
    db.all('stays').forEach(function (s) {
      if (s.status !== 'In house' || s.checkout !== t || s.comp) return;
      var mine = db.all('charges').filter(function (c) { return c.stay === s.id; });
      if (full) { // after 12 noon: one more day at the room price
        if (mine.some(function (c) { return c.item === DESK_LATE_FULL_ITEM; })) return; // already on (or taken off) the bill
        mine.forEach(function (c) { if (c.item === DESK_LATE_ITEM && !c.removed) db.set('charges', c, { removed: 'Replaced by the full-day charge at 12 noon ' + now }); });
        var rate = Number(s.rate || 0); if (!(rate > 0)) return;
        db.add('charges', { id: id('C'), at: now, stay: s.id, room: s.room, item: DESK_LATE_FULL_ITEM, qty: 1, price: rate, total: rate, free: 'No',
          note: 'Added automatically, still in the room after 12 noon · full room price for one more day', by: DESK_LATE_FULL_BY, removed: '' });
        recompute(s); out.push({ room: s.room, stay: s.id, price: rate, full: true });
        return;
      }
      if (!it || !yes(it.active)) return;
      if (mine.some(function (c) { return c.item === DESK_LATE_FULL_ITEM; })) return;
      /* 9:30 → ₹500, 10:00 → ₹1,000, 11:00 → ₹1,500. Platinum: free till 11 AM; Platinum Plus: free till 12 noon. */
      var step = hm >= DESK_LATE_OUT[1].till ? 2 : hm >= DESK_LATE_OUT[0].till ? 1 : 0, tier = DESK_LATE_OUT[step];
      var mem = memberOf(s.phone), key = mem && mem.tierKey, perk = key === 'plus' || (key === 'platinum' && step < 2);
      var price = perk ? 0 : tier.price;
      var note = 'Till ' + tier.label + ' · added automatically, still in the room' + (perk ? ' · free for ' + mem.tier + ' member' : '');
      var have = mine.filter(function (c) { return c.item === DESK_LATE_ITEM; });
      if (!have.length) {
        db.add('charges', { id: id('C'), at: now, stay: s.id, room: s.room, item: DESK_LATE_ITEM, qty: 1, price: price, total: price, free: perk ? 'Yes' : 'No', note: note, by: DESK_LATE_BY, removed: '' });
      } else {
        var c0 = have[have.length - 1];
        // only move up a line the timer made itself and nobody has changed or removed since
        if (have.length > 1 || c0.removed || c0.by !== DESK_LATE_BY || /Edited by/.test(String(c0.note || '')) || lateStep(c0) >= step) return;
        db.set('charges', c0, { price: price, total: price, qty: 1, free: perk ? 'Yes' : 'No', note: note, at: now });
      }
      recompute(s);
      out.push({ room: s.room, stay: s.id, price: price });
    });
    return out;
  }
  /* Late check-out lines and fines: the front desk changes the amount to what the guest actually paid, no manager approval needed (every change is logged). */
  function lateStep(c) { var n = String(c.note || ''); for (var i = DESK_LATE_OUT.length - 1; i >= 0; i--) if (n.indexOf('Till ' + DESK_LATE_OUT[i].label + ' ') === 0) return i; return 99; }
  function deskEdit(c) { return c && (c.item === DESK_LATE_ITEM || c.item === DESK_LATE_FULL_ITEM || c.item === DESK_FINE_ITEM); }
  function autoLate(c) { return c && ((c.item === DESK_LATE_ITEM && c.by === DESK_LATE_BY) || (c.item === DESK_LATE_FULL_ITEM && c.by === DESK_LATE_FULL_BY)); }
  /* Fine on a guest's room bill (default ₹2,000). Front desk adds it with a reason; it can be changed or removed like any bill item. */
  api.fine = function (req) {
    var me = auth(req); needMgr(me);
    var s = stay(req.id);
    if (s.status !== 'In house') { needApprover(me); lockedOut(me, s); }
    var amt = req.amount == null || req.amount === '' ? DESK_FINE_AMOUNT : money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    var why = text(req.reason, 160); if (!why) fail('reason_required');
    var rt0 = s.roomTotal;
    db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: s.room, item: DESK_FINE_ITEM, qty: 1, price: amt, total: amt, free: 'No', note: why, by: me.name, removed: '' });
    recompute(s);
    afterChange(s, me, rt0);
    return { stay: stayView(s, me) };
  };

  api._lateCheckout = function () { return lateCheckoutRun(); };

  api._sendDue = function (opt) { var late = []; try { late = lateCheckoutRun(); } catch (e) { if (String(e && e.message) === '__NK_WAIT__') throw e; } var arch = opt && opt.archive ? archiveRun(opt.limit || 8) : [], lf = []; if (opt && opt.archive) try { lf = laundryFileRun(4); } catch (e) { if (String(e && e.message) === '__NK_WAIT__') throw e; } return { sent: sendDue(opt && opt.waOnly), archived: arch, laundry: lf, late: late }; };
  /* Recent bills for the front desk list. */
  api.bills = function (req) {
    var me = auth(req); needMgr(me);
    var merged = mergePartyBills(me); // a guest's rooms that still have separate bills go on one
    /* search (owner, 27 Dec 2026): every bill ever made, by the name on it, any other guest in those rooms, phone, room or bill number */
    var q = String(req.q || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60), qd = q.replace(/\D/g, ''), all = db.all('bills'), sees = can(me, 'guestphone');
    function peopleOf(b) {
      var ids = String(b.stays || '').split(/[,;\s]+/).concat([b.stay]), out = [];
      db.all('stays').forEach(function (s) { if (ids.indexOf(s.id) < 0) return; [s.guest].concat(companionsOut(s.companions)).forEach(function (n) { if (n && String(n).toLowerCase() !== String(b.guest).toLowerCase() && out.indexOf(n) < 0) out.push(n); }); });
      return out;
    }
    function hit(t) { t = ' ' + String(t || '').toLowerCase(); return q.split(' ').every(function (w) { return t.indexOf(w) >= 0; }); }
    var found = !q ? all.slice(-60) : all.filter(function (b) {
      if (hit(b.guest) || String(b.no).toLowerCase().indexOf(q) >= 0) return true;
      if (/^\d{1,2}$/.test(q) && (Number(b.room) === Number(q) || String(b.rooms || '').split(/\D+/).indexOf(q) >= 0)) return true;
      if (!sees) return false;
      if (qd.length >= 4 && qd.length === q.replace(/[\s+()-]/g, '').length && digits(b.phone).indexOf(qd) >= 0) return true;
      return peopleOf(b).some(hit);
    }).slice(-100);
    return { merged: merged, q: q, bills: found.reverse().map(function (b) { return { 'with': q && sees ? peopleOf(b) : [], no: b.no, at: b.at, stay: b.stay, room: b.room, rooms: b.rooms || '', guest: b.guest, total: b.total, sent: b.sent, status: b.status || '', sendAt: b.sendAt || '', url: DESK_BILL_URL + b.id }; }) };
  };
  /* Public: the QR code / link on a bill. Only the secret bill id opens it. */
  /* ================= Owner's own bills (Owner only) =================
     Any bill the owner writes by hand: every field can be changed, nothing is sent from the guest house number,
     and it is kept only if the owner saves it (in the app, and if asked also as a PDF in Google Drive). */
  api.ownBills = function (req) {
    var me = auth(req); needOwner(me);
    var last = '', pre = DESK_BILL_PREFIX + '/' + fyOf(today()) + '/';
    db.all('bills').forEach(function (b) { if (String(b.no).indexOf(pre) === 0) last = b.no; });
    return { list: db.all('ownbills').filter(function (x) { return !x.removed; }).map(function (x) { return { id: x.id, at: x.at, by: x.by, no: x.no, guest: x.guest, total: Number(x.total || 0), drive: x.drive ? 'https://drive.google.com/file/d/' + x.drive + '/view' : '' }; }).reverse(),
      prefix: pre, lastNo: last, canDrive: !!hooks.ownBillFile };
  };
  api.ownBillGet = function (req) {
    var me = auth(req); needOwner(me);
    var x = find('ownbills', 'id', req.id); if (!x || x.removed) fail('no_bill');
    return { id: x.id, data: JSON.parse(x.data), drive: x.drive ? 'https://drive.google.com/file/d/' + x.drive + '/view' : '' };
  };
  api.ownBillSave = function (req) {
    var me = auth(req); needOwner(me);
    var d = req.data; if (!d || typeof d !== 'object') fail('no_bill');
    if (!String(d.no || '').trim()) fail('bill_no_required');
    var json = JSON.stringify(d); if (json.length > 45000) fail('too_big');
    var total = typeof NikadiBill !== 'undefined' ? NikadiBill.compute(d).total : 0, who = d.guest ? (d.guest.company || d.guest.name || '') : '';
    var x = req.id ? find('ownbills', 'id', req.id) : null, driveId = x ? x.drive : '';
    if (req.drive) {
      if (!hooks.ownBillFile) fail('drive_unavailable');
      if (!req.pdf) fail('no_pdf');
      if (driveId && hooks.trashFile) try { hooks.trashFile(driveId); } catch (e) {}
      driveId = hooks.ownBillFile(req.pdf, 'Bill ' + String(d.no).replace(/[\/]+/g, '-') + ' · ' + text(who, 60) + '.pdf', String(d.date || today()).slice(0, 7));
    }
    var row = { at: stamp(), by: me.name, no: text(d.no, 40), guest: text(who, 80), total: total, data: json, drive: driveId || '' };
    if (x && !x.removed) db.set('ownbills', x, row); else x = db.add('ownbills', Object.assign({ id: id('O'), removed: '' }, row));
    return { id: x.id, drive: driveId ? 'https://drive.google.com/file/d/' + driveId + '/view' : '' };
  };
  api.ownBillDelete = function (req) {
    var me = auth(req); needOwner(me);
    var x = find('ownbills', 'id', req.id); if (!x) fail('no_bill');
    db.set('ownbills', x, { removed: stamp() + ' · ' + me.name });
    return {};
  };

  /* Front desk: the online statement link for a no-show booking (made now if this booking has none yet) */
  api.noShowLink = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (!stmtFor(b)) fail('booking_closed');
    return { url: DESK_STMT_URL + stmtKey(b, true), booking: bookingView(b, me) };
  };
  /* Front desk: the booking confirmation of one booking (data for the PDF + the guest's link) */
  api.confirmation = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (!confFor(b)) fail('booking_closed');
    return { url: confUrl(b), confirmation: confData(b) };
  };
  /* Public: the guest opens the statement link. Only the secret key opens it, and only while the booking is a no-show. */
  api.statementView = function (req) {
    var key = String(req.id || '');
    if (!/^[A-Z0-9]{20,40}$/.test(key)) fail('no_bill');
    var m = stmtKeys(), bid = Object.keys(m).filter(function (k) { return m[k] === key; })[0];
    var b = bid ? find('bookings', 'id', bid) : null;
    if (b && confFor(b)) return { confirmation: confData(b) }; // same link: the confirmation while the booking stands, the cancellation invoice after
    if (!b || !stmtFor(b)) fail('no_bill');
    return { statement: stmtData(b) };
  };
  api.billView = function (req) {
    var key = String(req.id || '');
    if (!/^[A-Za-z0-9]{12,40}$/.test(key)) fail('no_bill');
    var b = find('bills', 'id', key);
    if (!b && db.findOld) b = db.findOld('bills', key); // older bills live in the archive Sheet
    if (!b) fail('no_bill');
    var d = JSON.parse(b.data);
    if (d.void && d.mergedInto) { var nb = find('bills', 'no', d.mergedInto); if (nb) { b = nb; d = JSON.parse(b.data); } } // this invoice was put on the guest's one bill: show that one
    d.id = b.id;
    return { bill: d };
  };

  /* ---- Payment receipts (NOT tax invoices): money a guest pays towards a room, by UPI (UTR) or cash, cumulative.
     One record per guest/booking holds the agreed total and every payment; each payment can be printed as a receipt that
     lists all payments so far and the balance still due. Standalone (walk-in) or filled from a stay / booking. Lives under the 'bills' page. */
  var DESK_RECEIPT_URL = DESK_BILL_URL.replace('?id=', '?r=');
  function newReceiptNo() {
    var pre = DESK_BILL_PREFIX + '/R/' + fyOf(today()) + '/', n = Number(cfgGet('rcptMax ' + pre)) || 0;
    db.all('receipts').forEach(function (r) { var s = String(r.no); if (s.indexOf(pre) === 0) n = Math.max(n, Number(s.slice(pre.length)) || 0); });
    var x = String(n + 1); while (x.length < 4) x = '0' + x;
    return pre + x;
  }
  function rMoney(v) { v = Math.round((Number(v) || 0) * 100) / 100; if (v < 0 || v > 1e8) fail('invalid_amount'); return v; }
  function rPays(list) {
    return (list || []).filter(function (p) { return p && Number(p.amount) > 0; }).map(function (p) {
      var cash = /cash/i.test(String(p.method || ''));
      return { date: isYmd(String(p.date || '').slice(0, 10)) ? String(p.date).slice(0, 10) : today(), method: METHODS.indexOf(p.method) >= 0 ? p.method : cash ? 'Cash' : 'UPI',
        ref: cash ? '' : text(p.ref, 40), amount: rMoney(p.amount), note: text(p.note, 60) };
    });
  }
  function rGuest(g) { g = g || {}; return { title: text(g.title, 8), name: text(g.name, 80), phone: text(g.phone, 20), email: text(g.email, 80) }; }
  function receiptData(r) { var d = {}; try { d = JSON.parse(r.data || '{}') || {}; } catch (e) { d = {}; } d.payments = d.payments || []; return d; }
  function stayTotal(s) { return (Number(s.roomTotal || 0) + Number(s.extras || 0) || Number(s.rate || 0) * Number(s.nights || 0) || 0) + boughtOf(s.id).reduce(function (a, p) { return a + Number(p.amount || 0); }, 0); }
  /* The real money taken for a stay, as receipt lines (auto-updates whenever "Take payment" records a payment). The booking
     advance (moved onto the room as "From advance") is shown with the method / reference it was actually paid with. Refunds (negatives) are left off. */
  function stayPayLines(s) {
    if (!s) return [];
    var out = [];
    paymentsOf(s.id).forEach(function (p) {
      var amt = Number(p.amount); if (!(amt > 0)) return;
      if (p.method === FROM_ADV) {
        /* list each advance as it was paid when they add up to this room's share; otherwise one line, with method / ref only when there was a single advance */
        var bp = s.booking ? bookingPays(s.booking).filter(function (x) { return Number(x.amount) > 0; }) : [], src = bp.length === 1 ? bp[0] : null;
        if (bp.length > 1 && Math.abs(bp.reduce(function (n, x) { return n + Number(x.amount); }, 0) - amt) < 0.5) bp.forEach(function (x) { out.push({ date: String(x.at).slice(0, 10), method: x.method, ref: x.ref || '', amount: Number(x.amount), note: 'Advance' }); });
        else out.push({ date: String((src || p).at).slice(0, 10), method: src ? src.method : 'Advance', ref: (src && src.ref) || '', amount: amt, note: src ? 'Advance' : '' });
      } else out.push({ date: String(p.at).slice(0, 10), method: p.method, ref: p.ref || '', amount: amt, note: p.note || '', _at: p.at });
    });
    var B = []; boughtOf(s.id).forEach(function (p) { buyPays(p).forEach(function (x) { var h = B.filter(function (y) { return y._at === x.at && y.method === x.method && y.ref === (x.ref || ''); })[0]; if (h) h.amount += Number(x.amount); else B.push({ date: String(x.at).slice(0, 10), method: x.method, ref: x.ref || '', amount: Number(x.amount), note: '', _at: x.at }); }); });
    B.forEach(function (x) { // paid together with the room: one line on the receipt
      var h = out.filter(function (y) { return y._at === x._at && y.method === x.method && y.ref === x.ref; })[0], t = 'purchases for you';
      if (h) { h.amount += x.amount; h.note = [h.note, 'with ₹' + x.amount + ' for ' + t].filter(Boolean).join(' · '); } else { x.note = 'For ' + t; out.push(x); }
    });
    out.forEach(function (x) { delete x._at; });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return out;
  }
  function stayRefunded(s) { return s ? rMoney(paymentsOf(s.id).reduce(function (n, p) { return n + (Number(p.amount) < 0 ? -Number(p.amount) : 0); }, 0)) : 0; }
  /* the one receipt of a stay, made when missing. Guest, room and total are left empty here so they always follow the stay. */
  function ensureReceipt(s, me) {
    var r = receiptOfStay(s.id); if (r) return r;
    return db.add('receipts', { id: newBillId(), no: newReceiptNo(), at: stamp(), by: me.name, stay: s.id, booking: s.booking || '', room: s.room, guest: s.guest, phone: s.phone, email: s.email || '', agreed: 0, dueBy: '', paid: receiptPaid(stayPayLines(s)), data: JSON.stringify({ guest: null, room: null, agreed: 0, dueBy: '', payments: [] }), edited: '', removed: '' });
  }
  function receiptStay(r) { return r.stay ? find('stays', 'id', r.stay) : null; }
  function receiptOfStay(sid) { var a = db.all('receipts').filter(function (r) { return r.stay === sid && !r.removed; }); return a[a.length - 1] || null; }
  /* stay-linked receipt → live payments from the stay; walk-in receipt → the manual list stored on it */
  function receiptPayList(r) { var s = receiptStay(r); return s ? stayPayLines(s) : (receiptData(r).payments || []); }
  function receiptAgreed(r) { var d = receiptData(r); if (Number(d.agreed) > 0) return Number(d.agreed); var s = receiptStay(r); return s ? stayTotal(s) : Number(r.agreed || 0); }
  function receiptPaid(list) { return rMoney((list || []).reduce(function (s, p) { return s + Number(p.amount || 0); }, 0)); }
  function receiptFull(r) {
    var d = receiptData(r), s = receiptStay(r), rm = s ? (find('rooms', 'room', s.room) || {}) : {}, pays = receiptPayList(r);
    var g = d.guest || (s ? { title: s.title || '', name: s.guest, phone: s.phone, email: s.email || '' } : { name: r.guest });
    return { id: r.id, no: r.no, at: r.at, by: r.by, stay: r.stay || '', booking: r.booking || (s && s.booking) || '', linked: !!s,
      room: (d.room && d.room.no) || (s && s.room) || r.room || '', roomType: (d.room && d.room.type) || rm.type || '', guest: g, guests: d.guests || (s && s.guests) || '',
      agreed: receiptAgreed(r), dueBy: d.dueBy || '', checkin: d.checkin || (s && s.checkin) || '', checkout: d.checkout || (s && s.checkout) || '',
      payments: pays, paid: receiptPaid(pays), refunded: stayRefunded(s), url: DESK_RECEIPT_URL + r.id };
  }
  function receiptDoc(r, n) {
    var d = receiptData(r), s = receiptStay(r), rm = s ? (find('rooms', 'room', s.room) || {}) : {}, pays = receiptPayList(r);
    var idx = n == null ? pays.length - 1 : Math.max(0, Math.min(n, pays.length - 1));
    var g = d.guest || (s ? { title: s.title || '', name: s.guest, phone: s.phone, email: s.email || '' } : { name: r.guest });
    return { id: r.id, no: r.no + (pays.length > 1 ? '-' + (idx + 1) : ''), date: (pays[idx] && pays[idx].date) || String(r.at).slice(0, 10),
      guest: g, room: { no: (d.room && d.room.no) || (s && s.room) || r.room, type: (d.room && d.room.type) || rm.type || '' }, booking: r.booking || (s && s.booking) || '',
      checkin: d.checkin || (s && s.checkin) || '', checkout: d.checkout || (s && s.checkout) || '', guests: d.guests || (s && s.guests) || '',
      agreed: receiptAgreed(r), dueBy: d.dueBy || '', payments: pays, refunded: stayRefunded(s), thisPayment: idx, staff: r.by };
  }
  api.receipts = function (req) {
    var me = auth(req); needArea(me, 'bills');
    /* guests in the house who have paid something get their receipt by themselves, also those who came before this existed */
    db.all('stays').forEach(function (s) { if (s.status === 'In house' && !s.comp && !receiptOfStay(s.id) && stayPayLines(s).length) ensureReceipt(s, me); });
    var list = db.all('receipts').filter(function (r) { return !r.removed; }).sort(function (a, b) { return String(a.at) < String(b.at) ? 1 : -1; }).slice(0, 80)
      .map(function (r) { var pays = receiptPayList(r), f = receiptFull(r); return { id: r.id, no: r.no, at: r.at, guest: f.guest.name, phone: f.guest.phone, room: f.room, refunded: f.refunded, agreed: receiptAgreed(r), paid: receiptPaid(pays), n: pays.length, linked: !!r.stay }; });
    return { receipts: list };
  };
  api.receipt = function (req) {
    var me = auth(req); needArea(me, 'bills');
    var r = find('receipts', 'id', String(req.id || '')); if (!r || r.removed) fail('not_found');
    return { receipt: receiptFull(r) };
  };
  /* Open (or make, the first time) the one payment receipt tied to a stay. Its payments come live from the stay, so after
     "Take payment" the receipt is already filled in: staff just open it and send / print / view. */
  api.receiptForStay = function (req) {
    var me = auth(req); needArea(me, 'bills');
    var s = stay(req.id);
    var r = ensureReceipt(s, me);
    return { receipt: receiptFull(r), view: DESK_RECEIPT_URL + r.id };
  };
  api.receiptSave = function (req) {
    var me = auth(req); needArea(me, 'bills');
    var r = req.id ? find('receipts', 'id', String(req.id)) : (req.stay ? receiptOfStay(String(req.stay)) : null);
    var stayId = text(req.stay || (r && r.stay) || '', 40);
    var s = stayId ? find('stays', 'id', stayId) : null;
    var bk = (!s && req.booking && !r) ? find('bookings', 'id', String(req.booking)) : null;
    var old = r ? receiptData(r) : {};
    var rm = s ? (find('rooms', 'room', s.room) || {}) : {};
    var guest = rGuest(req.guest || old.guest || (s ? { title: s.title, name: s.guest, phone: s.phone, email: s.email } : bk ? { name: bk.guest, phone: bk.phone, email: bk.email } : {}));
    var room = { no: text(req.room != null ? req.room : (old.room && old.room.no) || (s && s.room) || (bk && text(bk.rooms, 20)), 20),
      type: text(req.roomType != null ? req.roomType : (old.room && old.room.type) || rm.type || (bk && bk.roomType), 60) };
    /* stay-linked receipts take their payments from the stay (Take payment), never from the form */
    var manual = (s || (r && r.stay)) ? [] : rPays(req.payments != null ? req.payments : (old.payments || []));
    var agreedIn = req.agreed != null ? Number(req.agreed) : (old.agreed != null ? old.agreed : (s ? stayTotal(s) : bk ? Number(bk.total || 0) : 0));
    var d = { guest: guest, room: room, booking: text(req.booking || (s && s.booking) || (bk && bk.id) || old.booking, 40),
      guests: Number(req.guests || old.guests || (s && s.guests) || (bk && bk.guests) || 0) || '',
      checkin: isYmd(String(req.checkin || '')) ? String(req.checkin).slice(0, 10) : (old.checkin || (bk && bk.checkin) || ''),
      checkout: isYmd(String(req.checkout || '')) ? String(req.checkout).slice(0, 10) : (old.checkout || (bk && bk.checkout) || ''),
      agreed: rMoney(agreedIn), dueBy: isYmd(String(req.dueBy || '')) ? String(req.dueBy).slice(0, 10) : (req.dueBy === '' ? '' : (old.dueBy || '')), payments: manual };
    if (s) { // keep only what was really changed by hand; everything else keeps following the stay
      if (Math.abs(d.agreed - stayTotal(s)) < 0.5) d.agreed = 0;
      if (guest.name === text(s.guest, 80) && guest.phone === text(s.phone, 20)) d.guest = null;
      if (String(room.no) === String(s.room)) d.room = null;
      d.booking = ''; d.guests = '';
    }
    var pays = stayId ? stayPayLines(s) : manual;
    var flat = { stay: stayId, booking: d.booking, room: room.no, guest: guest.name, phone: guest.phone, email: guest.email,
      agreed: d.agreed, dueBy: d.dueBy, paid: receiptPaid(pays), data: JSON.stringify(d), edited: stamp() + ' · ' + me.name };
    if (r) db.set('receipts', r, flat);
    else { flat.id = newBillId(); flat.no = newReceiptNo(); flat.at = stamp(); flat.by = me.name; flat.removed = ''; r = db.add('receipts', flat); }
    return { receipt: receiptFull(r), view: DESK_RECEIPT_URL + r.id };
  };
  api.receiptDelete = function (req) {
    var me = auth(req); needArea(me, 'bills');
    var r = find('receipts', 'id', String(req.id || '')); if (!r) fail('not_found');
    db.set('receipts', r, { removed: stamp() + ' · ' + me.name });
    return { ok: true };
  };
  api.receiptView = function (req) { // public: opened from the QR / link on the receipt
    var key = String(req.id || ''); if (!/^[A-Za-z0-9]{12,40}$/.test(key)) fail('no_receipt');
    var r = find('receipts', 'id', key); if (!r && db.findOld) r = db.findOld('receipts', key); if (!r || r.removed) fail('no_receipt');
    return { receipt: receiptDoc(r, req.n != null ? Number(req.n) : null) };
  };

  api.roomStatus = function (req) {
    var me = auth(req), r = room(req.room);
    if (req.status === 'Ready') { if (r.status !== 'Needs cleaning') fail('bad_status'); }
    else if (req.status === 'Needs cleaning') { if (r.status !== 'Ready') fail('bad_status'); }
    else fail('bad_status');
    if (req.status === 'Ready' && req.asIs) { // "Back to ready": the room was not used, nothing to clean (front desk only)
      needMgr(me);
      db.add('service', { id: id('H'), date: today(), room: r.room, stay: '', items: 'Back to ready without cleaning (room not used)' + (req.note ? ' · ' + text(req.note, 120) : ''), by: me.name, at: stamp(), charges: '', undone: '' });
    } else if (req.status === 'Ready') {
      if (req.check && req.check.water === true) req.check.water = '2 given'; // an app not yet updated still sends a plain tick
      var checks = hkCheck(DESK_HK_OUT, req.check);
      hkLinen(DESK_HK_OUT, req.check, r.room, me.name);
      db.add('service', { id: id('H'), date: today(), room: r.room, stay: '', items: 'Check-out cleaning · ' + checks.join(', '), by: me.name, at: stamp(), charges: '', undone: '' });
    }
    db.set('rooms', r, { status: req.status, updated: stamp(), by: me.name });
    return {};
  };

  api.stock = function (req) {
    var me = auth(req), it = item(req.item);
    if (!yes(it.track)) fail('not_tracked');
    var qty = Math.round(Number(req.qty));
    if (req.mode === 'add') { needMgr(me); if (!(qty >= 1 && qty <= 100000)) fail('bad_qty'); moveStock(it, qty, text(req.note, 80) || 'Stock added', '', me.name); }
    else if (req.mode === 'take') { if (!(qty >= 1 && qty <= 500)) fail('bad_qty'); moveStock(it, -qty, text(req.note, 80) || 'Taken out', text(req.room, 10), me.name); }
    else if (req.mode === 'count') { needMgr(me); if (!(qty >= 0 && qty <= 100000)) fail('bad_qty'); var diff = qty - Number(it.stock || 0);
      if (diff) moveStock(it, diff, 'Counted: ' + qty, '', me.name); }
    else fail('bad_mode');
    return { stock: it.stock };
  };

  /* ================= Linen and laundry =================
     Linen is counted in 4 places: clean in store · in rooms · used (waiting for laundry) · at the laundry.
     1. The laundry person (or reception) lists what goes to the laundry → reception / a manager counts it and approves → it leaves.
     2. The laundry brings things back and lists them → reception / a manager counts and approves → they go back to the clean store.
     Every step keeps who and when; the bill = pieces received back × the price per piece. After approval only a Manager or the Owner
     can change a list (reception sends a change request). Each laundry list is also saved in Google Drive, folder "Laundry". */
  function linenAll() {
    var a = db.all('linen');
    if (!a.length || a.some(function (i) { return !i.group || !i.wash; }) || cfgGet('linenVersion') !== DESK_LINEN_VERSION) { // first use, or a newer default list: sizes, groups, names, laundry flags
      var has = function (n) { return a.some(function (j) { return j.item === n; }); };
      a.forEach(function (i) {
        var nn = DESK_LINEN_RENAME[i.item]; if (nn && !has(nn)) db.set('linen', i, { item: nn });
        if (DESK_LINEN_GROUP_RENAME[i.group]) db.set('linen', i, { group: DESK_LINEN_GROUP_RENAME[i.group] });
      });
      var fresh = cfgGet('linenVersion') !== DESK_LINEN_VERSION;
      DESK_LINEN.forEach(function (l) {
        var it = null; a.forEach(function (j) { if (j.item === l[0]) it = j; });
        if (!it) { if (fresh || !a.length) db.add('linen', { item: l[0], price: l[1], store: 0, rooms: 0, dirty: 0, laundry: 0, low: 0, active: 'Yes', group: l[2], wash: l[3] ? 'Yes' : 'No' }); }
        else {
          var p = {}; if (!it.group) p.group = l[2];
          if (!it.wash || fresh) p.wash = l[3] ? 'Yes' : 'No';
          if (Object.keys(p).length) db.set('linen', it, p);
        }
      });
      db.all('linen').forEach(function (i) { var p = {}; if (!i.group) p.group = 'Other'; if (!i.wash) p.wash = 'Yes'; if (Object.keys(p).length) db.set('linen', i, p); });
      if (fresh) cfgSet('linenVersion', DESK_LINEN_VERSION);
    }
    if (cfgGet('pillowNoWash') !== '1') { // pillows are never washed (only their covers): they always go back to the clean store
      cfgSet('pillowNoWash', '1');
      db.all('linen').forEach(function (i) {
        if (i.item !== 'Pillow' || i.wash === 'No') return;
        db.set('linen', i, { wash: 'No' });
        if (Number(i.dirty || 0) > 0) linenMove(i, Number(i.dirty), 'dirty', 'store', 'Pillows are not washed: back to the clean store', '', 'System');
      });
    }
    var ord = function (n) { for (var k = 0; k < DESK_LINEN.length; k++) if (DESK_LINEN[k][0] === n) return k; return 999; };
    return db.all('linen').slice().sort(function (x, y) { var gx = DESK_LINEN_GROUPS.indexOf(x.group), gy = DESK_LINEN_GROUPS.indexOf(y.group); return ((gx < 0 ? 99 : gx) - (gy < 0 ? 99 : gy)) || (ord(x.item) - ord(y.item)); });
  }
  function linenItem(name) { var a = linenAll(); for (var i = 0; i < a.length; i++) if (a[i].item === name) return a[i]; return null; }
  function linenCounts(o) { // {item: qty} → only real linen items, whole numbers 1…500
    var out = {}; o = o && typeof o === 'object' ? o : {};
    Object.keys(o).forEach(function (k) { var q = Math.round(Number(o[k]) || 0); if (q > 0 && q <= 500 && linenItem(k)) out[k] = q; });
    return out;
  }
  function linenText(n) { return Object.keys(n).map(function (k) { return n[k] + ' × ' + k; }).join(', ') || 'nothing'; }
  function linenSum(n) { return Object.keys(n || {}).reduce(function (a, k) { return a + Number(n[k] || 0); }, 0); }
  /* qty pieces from one place to another (from/to: store, rooms, dirty, laundry, or '' for new / thrown away). Never below 0. */
  /* what is in each room right now (rooms.linen = {"Towel": 2, ...}); kept in step by every linen move that names the room */
  function roomLinenOf(r) { try { var o = JSON.parse(r.linen || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function roomLinenAdd(roomNo, item, d) {
    var r = find('rooms', 'room', Number(roomNo)); if (!r) return;
    var o = roomLinenOf(r); o[item] = Math.max(0, Number(o[item] || 0) + d); if (!o[item]) delete o[item];
    db.set('rooms', r, { linen: JSON.stringify(o) });
  }
  function linenMove(it, qty, from, to, reason, roomNo, by) {
    qty = Math.round(Number(qty) || 0); if (!qty) return;
    var p = {};
    if (DESK_LINEN_PLACES[from]) p[from] = Math.max(0, Number(it[from] || 0) - qty);
    if (DESK_LINEN_PLACES[to]) p[to] = Number(it[to] || 0) + qty;
    db.set('linen', it, p);
    if (roomNo && (from === 'rooms' || to === 'rooms')) roomLinenAdd(roomNo, it.item, to === 'rooms' ? qty : -qty);
    db.add('linenlog', { at: stamp(), item: it.item, qty: qty, from: DESK_LINEN_PLACES[from] || from || 'New', to: DESK_LINEN_PLACES[to] || to || 'Removed', reason: text(reason, 120), room: roomNo || '', by: by });
  }
  function linenView(it, me) {
    var o = { item: it.item, group: it.group || 'Other', wash: it.wash !== 'No', store: Number(it.store || 0), rooms: Number(it.rooms || 0), dirty: Number(it.dirty || 0), laundry: Number(it.laundry || 0), reuse: Number(it.reuse || 0), low: Number(it.low || 0), active: yes(it.active) };
    o.total = o.store + o.rooms + o.dirty + o.laundry + o.reuse;
    if (me.role !== 'Staff') o.price = Number(it.price || 0);
    if (me.role === 'Laundry') return { item: o.item, group: o.group, wash: o.wash, laundry: o.laundry, price: o.price, active: o.active }; // the laundry sees only what is with them, never the guest house's own counts
    return o;
  }
  function jget(v, d) { try { var x = JSON.parse(v || ''); return x == null ? d : x; } catch (e) { return d; } }
  function linenMinus(a, b) { var o = {}; Object.keys(a || {}).forEach(function (k) { var d = Number(a[k] || 0) - Number((b || {})[k] || 0); if (d > 0) o[k] = d; }); return o; } // what a has more than b
  function linenPlus(a, b) { var o = Object.assign({}, a || {}); Object.keys(b || {}).forEach(function (k) { o[k] = Number(o[k] || 0) + Number(b[k] || 0); }); return o; }
  /* what a manager has explained, in pieces: less / more = came back, gless / gmore = at hand-over; log = who, when, why */
  function laundryCleared(x) { return Object.assign({ less: {}, more: {}, gless: {}, gmore: {}, log: [] }, jget(x.cleared, {})); }
  /* counts that do not match and nobody explained yet. Hand-over differences count only for lists that keep the first list (from 27 Dec 2026). */
  function laundryDiff(x) {
    var c = laundryCleared(x), a = x.asked ? jget(x.asked, {}) : null, g = jget(x.items, {}), none = { less: {}, more: {}, gless: {}, gmore: {} };
    if (!x.outAt) return none;
    var back = jget(x.back, {}), open = jget(x.returns, []).some(function (r) { return !r.okAt; });
    return { less: linenSum(back) && !open ? linenMinus(jget(x.short, {}), {}) : {}, more: linenMinus(laundryExtra(x), c.more), gless: a ? linenMinus(linenMinus(a, g), c.gless) : {}, gmore: a ? linenMinus(linenMinus(g, a), c.gmore) : {} };
  }
  function laundryClear(x) { var d = laundryDiff(x); return x.status === 'Returned' && !linenSum(d.more) && !linenSum(d.gless) && !linenSum(d.gmore); }
  function laundryCalc(x) { // received back, still out, bill
    var given = jget(x.items, {}), rets = jget(x.returns, []), prices = jget(x.prices, {}), back = {}, short = {}, total = 0;
    rets.forEach(function (r) { if (!r.okAt) return; Object.keys(r.got || {}).forEach(function (k) { back[k] = (back[k] || 0) + Number(r.got[k] || 0); }); });
    Object.keys(given).forEach(function (k) { var d = Number(given[k]) - Number(back[k] || 0); if (d > 0) short[k] = d; });
    short = linenMinus(short, laundryCleared(x).less); // pieces a manager explained are no longer waited for
    Object.keys(back).forEach(function (k) { total += Number(back[k]) * Number(prices[k] != null ? prices[k] : (linenItem(k) || {}).price || 0); });
    var open = rets.some(function (r) { return !r.okAt; });
    var status = !x.outAt ? 'Waiting for approval' : open ? 'Return to check' : !linenSum(back) ? 'At laundry' : linenSum(short) ? 'Part returned' : 'Returned';
    return { back: back, short: short, total: Math.round(total), status: status };
  }
  function laundrySave(x, extra) {
    var c = laundryCalc(Object.assign({}, x, extra || {}));
    db.set('laundry', x, Object.assign({}, extra || {}, { back: JSON.stringify(c.back), short: JSON.stringify(c.short), total: c.total, status: x.status === 'Cancelled' ? 'Cancelled' : c.status }));
  }
  function laundryAsked(x) { // the list before the count at hand-over, only when the count was different ({} = no difference); older lists have it in the note
    if (x.asked) return jget(x.asked, {});
    var m = /Counted at hand-over \(listed: ([^)]*(?:\([^)]*\)[^)]*)*)\)/.exec(String(x.note || '')), o = {};
    if (m) m[1].split(', ').forEach(function (p) { var z = /^(\d+) × (.+)$/.exec(p); if (z) o[z[2]] = Number(z[1]); });
    return o;
  }
  /* pieces that came back beyond what was given */
  function laundryExtra(x) { var g = jget(x.items, {}), b = jget(x.back, {}), o = {}; Object.keys(b).forEach(function (k) { var d = Number(b[k] || 0) - Number(g[k] || 0); if (d > 0) o[k] = d; }); return o; }
  function laundryView(x, me) {
    var v = { id: x.id, at: x.at, by: x.by, status: x.status, items: jget(x.items, {}), outBy: x.outBy, outAt: x.outAt, returns: jget(x.returns, []), back: jget(x.back, {}), short: jget(x.short, {}), extra: laundryExtra(x), asked: x.outAt ? laundryAsked(x) : {}, diff: laundryDiff(x), cleared: laundryCleared(x), clear: laundryClear(x),
      note: x.note, edited: x.edited, paid: x.paid, drive: x.drive ? 'https://drive.google.com/file/d/' + x.drive + '/view' : '' };
    if (me.role !== 'Staff') { v.total = Number(x.total || 0); v.prices = jget(x.prices, {}); }
    return v;
  }
  function laundryRow(id0) { var x = find('laundry', 'id', id0) || fail('not_found'); if (x.status === 'Cancelled') fail('not_found'); return x; }
  function canLaundry(me) { return isMgr(me) || me.role === 'Laundry' || me.role === 'Staff'; }

  api.laundry = function (req) {
    var me = auth(req); if (!canLaundry(me)) fail('not_allowed');
    var m = /^\d{4}-\d\d$/.test(String(req.month || '')) ? req.month : today().slice(0, 7);
    var all = db.all('laundry').filter(function (x) { return x.status !== 'Cancelled'; });
    var open = all.filter(function (x) { return !laundryClear(x); }); // stays on the list until every count is right or explained
    var month = all.filter(function (x) { return laundryClear(x) && String(x.outAt || x.at).slice(0, 7) === m; });
    var list = open.concat(month.filter(function (x) { return open.indexOf(x) < 0; })).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var inMonth = all.filter(function (x) { return String(x.outAt || x.at).slice(0, 7) === m; });
    var out = { month: m, linen: linenAll().filter(function (i) { return yes(i.active) && (i.wash !== 'No' || Number(i.laundry || 0) > 0 || Number(i.dirty || 0) > 0); }).map(function (i) { return linenView(i, me); }), places: DESK_LINEN_PLACES, groups: DESK_LINEN_GROUPS,
      removed: canApprove(me) ? linenAll().filter(function (i) { return i.active === 'No'; }).map(function (i) { return linenView(i, me); }) : [],
      list: list.map(function (x) { return laundryView(x, me); }),
      log: isMgr(me) ? db.all('linenlog').slice(-30).reverse() : [] };
    if (me.role !== 'Staff') out.bill = { total: inMonth.reduce(function (a, x) { return a + Number(x.total || 0); }, 0),
      unpaid: all.filter(function (x) { return !x.paid && Number(x.total) > 0; }).reduce(function (a, x) { return a + Number(x.total || 0); }, 0),
      lists: inMonth.length, pieces: inMonth.reduce(function (a, x) { return a + linenSum(jget(x.items, {})); }, 0) };
    out.can = { approve: isMgr(me), edit: canApprove(me), request: me.role === 'Receptionist', list: me.role !== 'Staff', setup: canApprove(me), pay: canApprove(me) };
    return out;
  };
  /* a new list of what goes to the laundry (or a change before it is approved) */
  api.laundryList = function (req) {
    var me = auth(req); if (!isMgr(me) && me.role !== 'Laundry') fail('not_allowed');
    var n = linenCounts(req.items); if (!linenSum(n)) fail('laundry_empty');
    var x = req.id ? laundryRow(req.id) : null;
    if (x && x.outAt) fail('laundry_approved');
    if (x && x.by !== me.name && !isMgr(me)) fail('not_allowed');
    var p = { items: JSON.stringify(n), note: text(req.note, 200) };
    if (!x) x = db.add('laundry', Object.assign({ id: id('L'), at: stamp(), by: me.name, status: 'Waiting for approval', outBy: '', outAt: '', returns: '[]', back: '{}', short: '{}', total: 0, prices: '{}', paid: '', edited: '', drive: '', dkey: '' }, p));
    else db.set('laundry', x, p);
    if (req.give && isMgr(me)) return api.laundryGive({ token: req.token, id: x.id, items: n });
    laundrySave(x);
    return { item: laundryView(x, me) };
  };
  /* reception / manager counted the pile: it leaves with the laundry (used → at the laundry) */
  api.laundryGive = function (req) {
    var me = auth(req); needMgr(me);
    var x = laundryRow(req.id); if (x.outAt) fail('laundry_approved');
    var n = req.items ? linenCounts(req.items) : jget(x.items, {}); if (!linenSum(n)) fail('laundry_empty');
    var prices = {};
    Object.keys(n).forEach(function (k) {
      var it = linenItem(k); prices[k] = Number(it.price || 0);
      var q = n[k], fromDirty = Math.min(q, Number(it.dirty || 0)); // usually from the used pile; anything more was taken straight from the rooms / store
      if (fromDirty) linenMove(it, fromDirty, 'dirty', 'laundry', 'Given to laundry ' + x.id, '', me.name);
      var rest = q - fromDirty, fromRooms = Math.min(rest, Number(it.rooms || 0));
      if (fromRooms) linenMove(it, fromRooms, 'rooms', 'laundry', 'Given to laundry ' + x.id + ' (straight from the rooms)', '', me.name);
      if (rest - fromRooms) linenMove(it, rest - fromRooms, 'store', 'laundry', 'Given to laundry ' + x.id + ' (from the store)', '', me.name);
    });
    var was = jget(x.items, {}), diff = JSON.stringify(was) !== JSON.stringify(n) ? ' (listed: ' + linenText(was) + ')' : '';
    laundrySave(x, { items: JSON.stringify(n), asked: diff ? JSON.stringify(was) : '', prices: JSON.stringify(prices), outBy: me.name, outAt: stamp(), note: text((x.note ? x.note + ' · ' : '') + (diff ? 'Counted at hand-over' + diff : ''), 300) });
    return { item: laundryView(x, me) };
  };
  /* the laundry brings things back: they list what they brought (reception checks it next) */
  api.laundryReturn = function (req) {
    var me = auth(req); if (!isMgr(me) && me.role !== 'Laundry') fail('not_allowed');
    var x = laundryRow(req.id); if (!x.outAt) fail('laundry_not_out');
    var n = linenCounts(req.items); if (!linenSum(n)) fail('laundry_empty');
    var rets = jget(x.returns, []); if (rets.some(function (r) { return !r.okAt; })) fail('laundry_return_open');
    rets.push({ at: stamp(), by: me.name, items: n, note: text(req.note, 200) });
    laundrySave(x, { returns: JSON.stringify(rets) });
    if (req.receive && isMgr(me)) return api.laundryReceive({ token: req.token, id: x.id, items: n });
    return { item: laundryView(x, me) };
  };
  /* reception / manager counted what came back: it goes to the clean store, the bill is worked out */
  api.laundryReceive = function (req) {
    var me = auth(req); needMgr(me);
    var x = laundryRow(req.id), rets = jget(x.returns, []), r = rets.filter(function (z) { return !z.okAt; })[0] || fail('laundry_no_return');
    var n = linenCounts(req.items || r.items);
    Object.keys(n).forEach(function (k) { linenMove(linenItem(k), n[k], 'laundry', 'store', 'Back from laundry ' + x.id + ' (clean)', '', me.name); });
    r.got = n; r.okBy = me.name; r.okAt = stamp(); r.exact = JSON.stringify(n) === JSON.stringify(linenCounts(r.items));
    laundrySave(x, { returns: JSON.stringify(rets) });
    return { item: laundryView(x, me) };
  };
  /* not approved yet: the list (or the open return) can be withdrawn / turned down */
  api.laundryCancel = function (req) {
    var me = auth(req), x = laundryRow(req.id);
    if (!x.outAt) {
      if (x.by !== me.name && !isMgr(me)) fail('not_allowed');
      db.set('laundry', x, { status: 'Cancelled', note: text((x.note ? x.note + ' · ' : '') + 'Cancelled by ' + me.name + ' ' + stamp(), 300) });
      return {};
    }
    var rets = jget(x.returns, []), i = -1; rets.forEach(function (z, j) { if (!z.okAt) i = j; });
    if (i < 0) fail('laundry_approved');
    if (rets[i].by !== me.name && !isMgr(me)) fail('not_allowed');
    rets.splice(i, 1);
    laundrySave(x, { returns: JSON.stringify(rets) });
    return { item: laundryView(x, me) };
  };
  /* a manager explains a difference: kind 'less' (not received, or given less than listed) or 'more' (extra). The list can then turn green.
     Pieces that will not come back also leave the count "At the laundry": where = gone (lost / damaged), store (found clean) or dirty (found, to wash). */
  api.laundryExplain = function (req) {
    var me = auth(req); needMgr(me); needApprover(me);
    var x = laundryRow(req.id); if (!x.outAt) fail('laundry_not_out');
    var why = text(req.note, 200); if (!why) fail('reason_required');
    var less = req.kind === 'less'; if (!less && req.kind !== 'more') fail('bad_mode');
    var d = laundryDiff(x), a = less ? d.less : d.more, g = less ? d.gless : d.gmore, c = laundryCleared(x), where = '';
    if (!linenSum(a) && !linenSum(g)) fail('nothing_to_explain');
    if (less && linenSum(a)) {
      where = req.where; if (['gone', 'store', 'dirty'].indexOf(where) < 0) fail('laundry_where');
      Object.keys(a).forEach(function (k) { var it = linenItem(k); if (it) linenMove(it, a[k], 'laundry', where === 'gone' ? '' : where, 'Laundry ' + x.id + ' explained: ' + why, '', me.name); });
    }
    if (less) { c.less = linenPlus(c.less, a); c.gless = linenPlus(c.gless, g); } else { c.more = linenPlus(c.more, a); c.gmore = linenPlus(c.gmore, g); }
    c.log.push({ kind: req.kind, back: a, given: g, where: where, note: why, by: me.name, at: stamp() });
    laundrySave(x, { cleared: JSON.stringify(c) });
    return { item: laundryView(x, me) };
  };
  /* take the last explanation back (a mistake): the counts go back too */
  function laundryUnplace(x, l, why, by) { if (l.where) Object.keys(l.back || {}).forEach(function (k) { var it = linenItem(k); if (it) linenMove(it, l.back[k], l.where === 'gone' ? '' : l.where, 'laundry', why, '', by); }); }
  api.laundryUnexplain = function (req) {
    var me = auth(req); needMgr(me); needApprover(me);
    var x = laundryRow(req.id), c = laundryCleared(x), l = c.log.pop() || fail('not_found'), less = l.kind === 'less';
    laundryUnplace(x, l, 'Laundry ' + x.id + ': explanation taken back', me.name);
    if (less) { c.less = linenMinus(c.less, l.back); c.gless = linenMinus(c.gless, l.given); } else { c.more = linenMinus(c.more, l.back); c.gmore = linenMinus(c.gmore, l.given); }
    laundrySave(x, { cleared: JSON.stringify(c) });
    return { item: laundryView(x, me) };
  };
  /* a change after approval: Manager / Owner directly; reception sends it for approval. part: 'out' or the return number. */
  api.laundryEdit = function (req) {
    var me = auth(req); needMgr(me);
    var x = laundryRow(req.id); if (!x.outAt) fail('laundry_not_out');
    var n = linenCounts(req.items), rets = jget(x.returns, []), part = req.part === 'out' ? 'out' : Number(req.part);
    var old = part === 'out' ? jget(x.items, {}) : rets[part] && rets[part].okAt ? rets[part].got : fail('not_found');
    if (part !== 'out' && !linenSum(n)) fail('laundry_empty');
    if (part === 'out' && !linenSum(n)) fail('laundry_empty');
    var what = part === 'out' ? 'given to laundry' : 'received back (return ' + (part + 1) + ')';
    var g = gate(me, 'laundryEdit', req, 'Laundry ' + x.id + ': ' + what + ' from ' + linenText(old) + ' to ' + linenText(n));
    if (g) return g;
    var keys = {}; Object.keys(old).concat(Object.keys(n)).forEach(function (k) { keys[k] = 1; });
    var prices = jget(x.prices, {});
    Object.keys(keys).forEach(function (k) {
      var d = Number(n[k] || 0) - Number(old[k] || 0), it = linenItem(k); if (!d || !it) return;
      if (prices[k] == null) prices[k] = Number(it.price || 0);
      if (part === 'out') linenMove(it, Math.abs(d), d > 0 ? 'dirty' : 'laundry', d > 0 ? 'laundry' : 'dirty', 'Correction of laundry ' + x.id, '', who(me, req));
      else linenMove(it, Math.abs(d), d > 0 ? 'laundry' : 'store', d > 0 ? 'store' : 'laundry', 'Correction of laundry ' + x.id, '', who(me, req));
    });
    if (part === 'out') x.items = JSON.stringify(n); else rets[part].got = n;
    var log = stamp() + ' · ' + who(me, req) + ': ' + what + ' ' + linenText(old) + ' → ' + linenText(n) + (req.reason ? ' (' + text(req.reason, 120) + ')' : '');
    laundrySave(x, { items: x.items, returns: JSON.stringify(rets), prices: JSON.stringify(prices), edited: text((x.edited ? x.edited + ' | ' : '') + log, 2000) });
    return { item: laundryView(x, me) };
  };
  /* remove a whole list made by mistake (after approval): the linen counts go back as they were. Manager / Owner; reception asks. */
  api.laundryDelete = function (req) {
    var me = auth(req); needMgr(me);
    var x = laundryRow(req.id); if (!x.outAt) return api.laundryCancel(req);
    if (x.paid) fail('laundry_paid');
    if (!text(req.reason, 200)) fail('reason_required');
    var g = gate(me, 'laundryDelete', req, 'Laundry ' + x.id + ': delete the whole list (' + linenText(jget(x.items, {})) + ')');
    if (g) return g;
    laundryCleared(x).log.forEach(function (l) { laundryUnplace(x, l, 'Laundry ' + x.id + ' deleted', who(me, req)); });
    var given = jget(x.items, {}), back = jget(x.back, {});
    Object.keys(back).forEach(function (k) { var it = linenItem(k); if (it) linenMove(it, back[k], 'store', 'laundry', 'Laundry ' + x.id + ' deleted', '', who(me, req)); });
    Object.keys(given).forEach(function (k) { var it = linenItem(k); if (it) linenMove(it, given[k], 'laundry', 'dirty', 'Laundry ' + x.id + ' deleted', '', who(me, req)); });
    db.set('laundry', x, { status: 'Cancelled', total: 0, edited: text((x.edited ? x.edited + ' | ' : '') + stamp() + ' · ' + who(me, req) + ': list deleted (' + text(req.reason, 120) + ')', 2000) });
    return {};
  };
  /* ================= Guest laundry and personal laundry (owner, 28 Dec 2026) =================
     Guest: anybody on the team lists the clothes of a room. Personal: only the owner and managers list them (the laundry sees them to do the work).
     1. listed (ready to take) → 2. the laundry takes them → 3. brings them back → 4. somebody here counts (personal: owner / manager).
     Same rules as the linen lists: green only when every count is right or a manager explained it. Clothes are never in the linen count. */
  function clothRates() { var a = jget(cfgGet('clothRates'), null); return Array.isArray(a) ? a : DESK_CLOTHES.map(function (n) { return { item: n, wash: 0, dry: 0, gwash: 0, gdry: 0, active: true }; }); }
  function clothGst() { var g = cfgGet('clothGst'); return g === '' || g == null || isNaN(Number(g)) ? itemMeta('Laundry').gst : Number(g); }
  function clothGuestPrices(n) { var p = {}, R = {}; clothRates().forEach(function (r) { R[r.item] = Number(r.gwash) || 0; R[r.item + DESK_DRY] = Number(r.gdry) || 0; }); Object.keys(n).forEach(function (k) { p[k] = R[k] || 0; }); return p; }
  function clothCounts(o) {
    var ok = {}, out = {}; clothRates().forEach(function (r) { ok[r.item] = 1; ok[r.item + DESK_DRY] = 1; }); o = o && typeof o === 'object' ? o : {};
    Object.keys(o).forEach(function (k) { var q = Math.round(Number(o[k]) || 0); if (q > 0 && q <= 200 && ok[k]) out[k] = q; });
    return out;
  }
  function clothPrices(n) { var p = {}, R = {}; clothRates().forEach(function (r) { R[r.item] = Number(r.wash) || 0; R[r.item + DESK_DRY] = Number(r.dry) || 0; }); Object.keys(n).forEach(function (k) { p[k] = R[k] || 0; }); return p; }
  function clothSees(me, kind) { return kind === 'personal' ? me.role === 'Laundry' || canApprove(me) : canLaundry(me) || can(me, 'laundry'); }
  function clothHome(me, kind) { return kind === 'personal' ? canApprove(me) : me.role !== 'Laundry' && clothSees(me, kind); } // may list it and count what comes back
  function clothRow(me, id0) { var x = find('clothes', 'id', id0) || fail('not_found'); if (x.status === 'Cancelled' || !clothSees(me, x.kind)) fail('not_found'); return x; }
  function clothStore(x, extra) {
    var c = laundryCalc(Object.assign({}, x, extra || {}));
    db.set('clothes', x, Object.assign({}, extra || {}, { back: JSON.stringify(c.back), short: JSON.stringify(c.short), total: c.total, status: c.status }));
    clothCharge(x);
  }
  /* what the guest pays (owner, 28 Dec 2026): our guest price for every piece, GST added on top, rounded to the rupee. While pieces are out all given pieces count; once clear, only the ones that came back. */
  function clothPieces(x) { var g = jget(x.items, {}), b = jget(x.back, {}), o = {}, done = laundryClear(x); Object.keys(g).forEach(function (k) { var n = done ? Math.min(Number(g[k]), Number(b[k] || 0)) : Number(g[k]); if (n) o[k] = n; }); return o; }
  function clothNet(x) { var gp = jget(x.gprices, null) || clothGuestPrices(jget(x.items, {})), n = clothPieces(x), t = 0, ok = true; Object.keys(n).forEach(function (k) { if (!(gp[k] > 0)) ok = false; t += n[k] * (gp[k] || 0); }); return { net: t, ok: ok, prices: gp, pieces: n }; }
  function clothChargeRow(x, s, net, by) {
    var g = clothGst(), tot = Math.round(net * (100 + g) / 100);
    if (!find('items', 'item', 'Laundry')) db.add('items', { item: 'Laundry', price: 0, track: 'No', stock: 0, low: 0, active: 'Yes', sell: 'No' });
    return db.add('charges', { id: id('C'), at: stamp(), stay: s.id, room: s.room, item: 'Laundry', qty: 1, price: tot, total: tot, free: 'No', note: text(x.tag + ': ' + linenText(jget(x.items, {})), 120), by: by, removed: '', net: net, gst: g });
  }
  /* the laundry line comes on the room bill by itself and follows the count, until somebody changes or removes it by hand */
  function clothCharge(x) {
    if (x.kind !== 'guest' || !x.stay || !x.outAt) return;
    var s = find('stays', 'id', x.stay); if (!s || s.status !== 'In house' || s.comp) return;
    var b = jget(x.billed, null), c = b && find('charges', 'id', b.charge);
    if (b && (!c || c.removed || b.manual || Number(c.total) !== Number(b.auto))) return;
    if (x.status === 'Cancelled') { if (c) { db.set('charges', c, { removed: 'Laundry list deleted ' + stamp() }); db.set('clothes', x, { billed: '' }); recompute(s); } return; }
    var n = clothNet(x); if (!n.ok || (!(n.net > 0) && !c)) return;
    if (!x.gprices) db.set('clothes', x, { gprices: JSON.stringify(n.prices) });
    var g = c ? Number(c.gst) || 0 : clothGst(), tot = Math.round(n.net * (100 + g) / 100);
    if (!c) { c = clothChargeRow(x, s, n.net, 'Laundry list'); }
    else if (Number(c.net) !== n.net) db.set('charges', c, { net: n.net, price: tot, total: tot, note: text(x.tag + ': ' + linenText(n.pieces), 120) });
    else return;
    db.set('clothes', x, { billed: JSON.stringify({ charge: c.id, auto: tot, by: 'the app', at: stamp() }) });
    recompute(s);
  }
  function clothBilled(x) { var b = jget(x.billed, null), c = b && find('charges', 'id', b.charge); return !b ? null : c && c.removed ? null : c ? Object.assign({}, b, { amount: Number(c.total || 0) }) : b; } // removed from the bill = can be added again
  function clothView(x, me) {
    var v = laundryView(x, me), money = isMgr(me) || me.role === 'Laundry';
    v.kind = x.kind; v.tag = x.tag; v.room = x.room || ''; v.whose = x.kind === 'personal' || can(me, 'guest') ? x.whose || '' : ''; v.stay = me.role === 'Laundry' ? '' : x.stay || '';
    v.gotAt = x.gotAt || ''; v.gotBy = x.gotBy || '';
    if (!money) { delete v.total; delete v.prices; v.paid = ''; }
    v.billed = isMgr(me) ? clothBilled(x) : null;
    if (isMgr(me) && x.kind === 'guest') { var gn = clothNet(x), gg = clothGst(); v.guest = { net: gn.net, ok: gn.ok, gst: gg, total: Math.round(gn.net * (100 + gg) / 100), prices: gn.prices }; v.sent = jget(x.slip, {}); v.comp = !!(x.stay && (find('stays', 'id', x.stay) || {}).comp); v.free = v.comp; }
    return v;
  }
  function clothTodo(me) { // red number on the Laundry page
    return db.all('clothes').filter(function (x) {
      if (x.status === 'Cancelled' || !clothSees(me, x.kind)) return false;
      if (me.role === 'Laundry') return x.status === 'Waiting for approval' || x.status === 'At laundry' || x.status === 'Part returned';
      return clothHome(me, x.kind) && (x.status === 'Return to check' || (canApprove(me) && x.status === 'Returned' && !laundryClear(x)));
    }).length;
  }
  /* Today page, for managers: every laundry order that is not finished (linen, guest, personal) */
  function laundryPending(me) {
    if (!canApprove(me)) return [];
    function row(x, kind) {
      var d = laundryDiff(x), diff = x.status === 'Returned', need = diff || x.status === 'Return to check' || (kind === 'linen' && x.status === 'Waiting for approval');
      return { id: x.id, kind: kind, tag: kind === 'linen' ? x.id : x.tag, who: kind === 'guest' ? (x.room ? 'Room ' + x.room + ' · ' : '') + (x.whose || '') : kind === 'personal' ? x.whose || '' : '', status: x.status, at: x.outAt || x.at, pieces: linenSum(jget(x.items, {})),
        less: linenPlus(d.less, d.gless), more: linenPlus(d.more, d.gmore), need: need };
    }
    return db.all('laundry').filter(function (x) { return x.status !== 'Cancelled' && !laundryClear(x); }).map(function (x) { return row(x, 'linen'); })
      .concat(db.all('clothes').filter(function (x) { return x.status !== 'Cancelled' && !laundryClear(x); }).map(function (x) { return row(x, x.kind); }))
      .sort(function (a, b) { return (b.need ? 1 : 0) - (a.need ? 1 : 0) || (a.at < b.at ? -1 : 1); }).slice(0, 40);
  }
  api.clothes = function (req) {
    var me = auth(req); if (!clothSees(me, 'guest')) fail('not_allowed');
    var m = /^\d{4}-\d\d$/.test(String(req.month || '')) ? req.month : today().slice(0, 7), money = isMgr(me) || me.role === 'Laundry';
    var out = { month: m, dry: DESK_DRY, rates: clothRates().filter(function (r) { return r.active !== false; }).map(function (r) { var o = { item: r.item }; if (money) { o.wash = Number(r.wash) || 0; o.dry = Number(r.dry) || 0; } if (isMgr(me)) { o.gwash = Number(r.gwash) || 0; o.gdry = Number(r.gdry) || 0; } return o; }), folders: {}, gst: isMgr(me) ? clothGst() : undefined, // the laundry never gets the guest prices
      rooms: db.all('rooms').filter(function (r) { return r.status === 'Occupied' && r.stay; }).map(function (r) { var s = find('stays', 'id', r.stay); return { room: Number(r.room), guest: s && can(me, 'guest') ? (isMgr(me) ? s.guest : String(s.guest || '').split(/\s+/)[0]) : '' }; }).sort(function (a, b) { return a.room - b.room; }),
      can: { rates: canApprove(me), explain: canApprove(me), pay: canApprove(me), bill: isMgr(me), laundry: me.role === 'Laundry' } };
    ['guest', 'personal'].forEach(function (k) {
      if (!clothSees(me, k)) return;
      var all = db.all('clothes').filter(function (x) { return x.kind === k && x.status !== 'Cancelled'; }), mon = all.filter(function (x) { return String(x.outAt || x.at).slice(0, 7) === m; });
      var f = { list: all.filter(function (x) { return !laundryClear(x) || String(x.outAt || x.at).slice(0, 7) === m; }).map(function (x) { return clothView(x, me); }).reverse(), 'new': k === 'personal' ? canApprove(me) : true, check: clothHome(me, k) };
      if (money) f.bill = { total: mon.reduce(function (a, x) { return a + Number(x.total || 0); }, 0), unpaid: all.filter(function (x) { return !x.paid; }).reduce(function (a, x) { return a + Number(x.total || 0); }, 0), lists: mon.length };
      if (k === 'personal' && canApprove(me)) { f.names = []; all.slice().reverse().forEach(function (x) { if (x.whose && f.names.indexOf(x.whose) < 0 && f.names.length < 8) f.names.push(x.whose); }); }
      out.folders[k] = f;
    });
    return out;
  };
  /* a new list, or a change to one (before it is taken: whoever wrote it or a manager; after: a manager / the owner only) */
  api.clothSave = function (req) {
    var me = auth(req), n = clothCounts(req.items); if (!linenSum(n)) fail('cloth_empty');
    var x = req.id ? clothRow(me, req.id) : null, kind = x ? x.kind : req.kind === 'personal' ? 'personal' : 'guest';
    if (kind === 'personal' ? !canApprove(me) : !clothSees(me, 'guest')) fail('not_allowed');
    if (x && x.outAt && !canApprove(me)) fail('laundry_approved');
    if (x && !x.outAt && x.by !== me.name && !isMgr(me)) fail('not_allowed');
    if (x && x.outAt) {
      if (x.paid) fail('laundry_paid');
      var old = jget(x.items, {});
      clothStore(x, { items: JSON.stringify(n), prices: JSON.stringify(Object.assign(clothPrices(n), jget(x.prices, {}))), gprices: JSON.stringify(Object.assign(clothGuestPrices(n), jget(x.gprices, {}))), edited: text((x.edited ? x.edited + ' | ' : '') + stamp() + ' · ' + me.name + ': ' + linenText(old) + ' → ' + linenText(n), 2000) });
      return { item: clothView(x, me) };
    }
    var p = { items: JSON.stringify(n), note: text(req.note, 200) };
    if (!x || req.room != null || req.whose != null) {
      if (kind === 'guest') {
        if (req.room) { var r = room(req.room); if (r.status !== 'Occupied' || !r.stay) fail('room_not_occupied'); p.room = Number(r.room); p.stay = r.stay; p.whose = stay(r.stay).guest; if (!x || x.stay !== p.stay) p.tag = clothCode(p.whose, p.room, p.stay, x); }
        else { p.whose = personName(req.whose, 60); p.room = ''; p.stay = ''; if (!p.whose) fail('cloth_room'); if (!x || x.stay || x.whose !== p.whose) p.tag = clothCode(p.whose, '', '', x); }
      } else { p.whose = personName(req.whose, 60); if (!p.whose) fail('cloth_whose'); }
    }
    if (!x) {
      var no = 0; if (kind === 'personal') db.all('clothes').forEach(function (z) { if (z.kind === kind) no = Math.max(no, Number(String(z.tag).slice(1)) || 0); });
      x = db.add('clothes', Object.assign({ id: id('W'), tag: 'P' + (no + 1), kind: kind, room: '', stay: '', whose: '', at: stamp(), by: me.name, status: 'Waiting for approval', asked: '', outAt: '', outBy: '', returns: '[]', back: '{}', short: '{}', prices: '{}', total: 0, cleared: '', billed: '', paid: '', edited: '' }, p));
    } else db.set('clothes', x, p);
    clothStore(x);
    if (req.take) return api.clothTake({ token: req.token, id: x.id, items: n });
    return { item: clothView(x, me) };
  };
  /* the laundry takes them (tapped by the laundry, or by anyone here who hands them over) */
  api.clothTake = function (req) {
    var me = auth(req), x = clothRow(me, req.id); if (x.outAt) fail('laundry_approved');
    var was = jget(x.items, {}), n = req.items ? clothCounts(req.items) : was; if (!linenSum(n)) fail('cloth_empty');
    clothStore(x, { items: JSON.stringify(n), asked: linenSum(linenMinus(was, n)) || linenSum(linenMinus(n, was)) ? JSON.stringify(was) : '', prices: JSON.stringify(clothPrices(n)), gprices: JSON.stringify(clothGuestPrices(n)), outAt: stamp(), outBy: me.name });
    return { item: clothView(x, me) };
  };
  /* brought back: the laundry writes it and somebody here counts next; written by somebody here = counted */
  api.clothBack = function (req) {
    var me = auth(req), x = clothRow(me, req.id), n = clothCounts(req.items), rets = jget(x.returns, []); if (!x.outAt) fail('laundry_not_out'); if (!linenSum(n)) fail('cloth_empty');
    if (rets.some(function (r) { return !r.okAt; })) fail('laundry_return_open');
    var r = { at: stamp(), by: me.name, items: n, note: '' };
    if (clothHome(me, x.kind)) { r.got = n; r.okBy = me.name; r.okAt = stamp(); r.exact = true; } else if (me.role !== 'Laundry') fail('not_allowed');
    rets.push(r); clothStore(x, { returns: JSON.stringify(rets) });
    return { item: clothView(x, me) };
  };
  api.clothCheck = function (req) {
    var me = auth(req), x = clothRow(me, req.id), rets = jget(x.returns, []), r = rets.filter(function (z) { return !z.okAt; })[0] || fail('laundry_no_return');
    if (!clothHome(me, x.kind)) fail('not_allowed');
    var n = clothCounts(req.items || r.items); if (!linenSum(n)) fail('cloth_empty');
    r.got = n; r.okBy = me.name; r.okAt = stamp(); r.exact = !linenSum(linenMinus(n, r.items)) && !linenSum(linenMinus(r.items, n));
    clothStore(x, { returns: JSON.stringify(rets) });
    return { item: clothView(x, me) };
  };
  /* take the last return back (a wrong count): the laundry its own unchecked one, a manager any */
  api.clothCancel = function (req) {
    var me = auth(req), x = clothRow(me, req.id), rets = jget(x.returns, []), last = rets[rets.length - 1], boss = canApprove(me);
    if (req.what === 'return') {
      if (!last) fail('laundry_no_return'); if (x.paid) fail('laundry_paid');
      if (!boss && (last.okAt || last.by !== me.name)) fail('not_allowed');
      rets.pop(); clothStore(x, { returns: JSON.stringify(rets), gotAt: '', gotBy: '' }); return { item: clothView(x, me) };
    }
    if (!boss && (x.outAt || (x.by !== me.name && !isMgr(me)))) fail('not_allowed'); // the whole list
    if (x.kind === 'personal' && !boss) fail('not_allowed');
    var cs = x.stay && find('stays', 'id', x.stay), cb = jget(x.billed, null); if (x.paid) fail('laundry_paid'); if (clothBilled(x) && (cb.manual || !cs || cs.status !== 'In house')) fail('cloth_billed');
    db.set('clothes', x, { status: 'Cancelled', total: 0, edited: text((x.edited ? x.edited + ' | ' : '') + stamp() + ' · ' + me.name + ': deleted', 2000) });
    clothCharge(x);
    return {};
  };
  api.clothExplain = function (req) {
    var me = auth(req); needApprover(me); var x = clothRow(me, req.id), c = laundryCleared(x);
    if (req.undo) {
      var l = c.log.pop() || fail('not_found'); if (l.kind === 'less') { c.less = linenMinus(c.less, l.back); c.gless = linenMinus(c.gless, l.given); } else { c.more = linenMinus(c.more, l.back); c.gmore = linenMinus(c.gmore, l.given); }
    } else {
      var why = text(req.note, 200); if (!why) fail('reason_required');
      var less = req.kind === 'less', d = laundryDiff(x), a = less ? d.less : d.more, g = less ? d.gless : d.gmore; if (!linenSum(a) && !linenSum(g)) fail('nothing_to_explain');
      if (less) { c.less = linenPlus(c.less, a); c.gless = linenPlus(c.gless, g); } else { c.more = linenPlus(c.more, a); c.gmore = linenPlus(c.gmore, g); }
      c.log.push({ kind: less ? 'less' : 'more', back: a, given: g, where: '', note: why, by: me.name, at: stamp() });
    }
    clothStore(x, { cleared: JSON.stringify(c) });
    return { item: clothView(x, me) };
  };
  /* put it on the guest's room bill (one line "Laundry") */
  api.clothBill = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var x = clothRow(me, req.id); if (x.kind !== 'guest' || !x.stay) fail('cloth_no_room'); if (clothBilled(x)) fail('cloth_billed');
    var s = stay(x.stay), amt = money(req.amount); if (isNaN(amt) || !(amt > 0)) fail('invalid_amount');
    if (s.status !== 'In house') needApprover(me);
    if (s.comp) fail('comp_no_money');
    var c = clothChargeRow(x, s, amt, me.name); // the amount is before GST; GST is added
    recompute(s); afterChange(s, me, s.roomTotal);
    db.set('clothes', x, { billed: JSON.stringify({ charge: c.id, manual: true, amount: Number(c.total), by: me.name, at: stamp() }) });
    return { item: clothView(x, me) };
  };
  /* The guest's two papers: the slip (what we collected, no prices) and the laundry bill (guest prices). Opened by a secret link, no login. */
  /* laundry code of a guest (owner, 28 Dec 2026): last name + room number, GUPTA06; a second list of the same stay is GUPTA06-2 */
  function clothCode(guest, rm, sid, self) {
    var w = String(guest || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z\s]/g, ' ').trim().split(/\s+/).filter(function (z) { return z.length > 1 && !/^(MR|MRS|MS|MISS|DR|SHRI|SRI|SMT|JI)$/.test(z); });
    var base = (w.length ? w[w.length - 1].slice(0, 12) : 'GUEST') + (rm ? ('0' + Number(rm)).slice(-2) : ''), n = 0, tags = {};
    db.all('clothes').forEach(function (z) { if (z !== self && z.kind === 'guest' && z.status !== 'Cancelled' && (sid ? z.stay === sid : !laundryClear(z))) tags[z.tag] = 1; });
    var t = base; while (tags[t]) { n++; t = base + '-' + (n + 1); }
    return t;
  }
  function clothKey(x) { if (!x.key) { var k = ''; while (k.length < 24) k += Math.random().toString(36).slice(2); db.set('clothes', x, { key: k.slice(0, 24).toUpperCase() }); } return x.key; }
  var CLOTH_URL = DESK_BILL_URL.replace('/bill/?id=', '/laundry/?s='), TRACK_URL = DESK_BILL_URL.replace('/bill/?id=', '/services.html?l=');
  function clothLinks(sid) { return db.all('clothes').filter(function (x) { return x.stay === sid && x.kind === 'guest' && x.status !== 'Cancelled' && clothBilled(x); }).map(function (x) { return { tag: x.tag, url: CLOTH_URL + clothKey(x) + '&b=1' }; }); }
  function clothDoc(x, bill) {
    var s = x.stay ? find('stays', 'id', x.stay) : null, b = clothBilled(x), c = b && find('charges', 'id', b.charge), it = jget(x.items, {}), back = jget(x.back, {}), rets = jget(x.returns, []), last = rets.filter(function (r) { return r.okAt; }).pop();
    var d = { tag: x.tag, guest: { name: x.whose, title: s ? s.title || '' : '' }, room: x.room || '', at: x.outAt || x.at, taken: !!x.outAt, backAt: last ? last.okAt : '', all: laundryClear(x), id: x.key, track: x.key ? TRACK_URL + x.key : '' };
    d.lines = Object.keys(it).map(function (k) { var dry = k.slice(-DESK_DRY.length) === DESK_DRY; return { item: dry ? k.slice(0, -DESK_DRY.length) : k, dry: dry, qty: Number(it[k]), back: Number(back[k] || 0) }; });
    d.canBill = !!(c && Number(c.net) > 0);
    if (bill) {
      if (!d.canBill) fail('no_bill');
      var n = clothNet(x), g = Number(c.gst) || 0, net = Number(c.net), row = s ? billOfStay(s.id) : null;
      d.lines = Object.keys(n.pieces).map(function (k) { var dry = k.slice(-DESK_DRY.length) === DESK_DRY; return { item: dry ? k.slice(0, -DESK_DRY.length) : k, dry: dry, qty: n.pieces[k], rate: net === n.net ? n.prices[k] : null }; });
      d.bill = { net: net, gst: g, tax: Math.round(net * g) / 100, total: Number(c.total), no: row ? row.no : '' }; d.bill.round = Math.round((d.bill.total - net - d.bill.tax) * 100) / 100;
    }
    return d;
  }
  api.laundrySlip = function (req) { // public: only the secret key opens it
    var key = String(req.id || ''); if (!/^[A-Z0-9]{24}$/.test(key)) fail('no_bill');
    var x = db.all('clothes').filter(function (z) { return z.key === key && z.kind === 'guest' && z.status !== 'Cancelled'; })[0] || fail('no_bill');
    return { slip: clothDoc(x, !!req.bill) };
  };
  /* Public tracking on the website (Services by Nikadi): the secret link, or laundry code + last 4 digits of the phone given at reception.
     Steps: 1 at reception, 2 at the laundry service, 3 back at reception, 4 received by the guest (0, collected, is always done). */
  function clothTrack(x) {
    var d = clothDoc(x), back = linenSum(jget(x.back, {})), n = d.lines.reduce(function (a, l) { return a + l.qty; }, 0), home = x.status === 'Returned' || x.status === 'Return to check', key = clothKey(x);
    return { tag: x.tag, room: d.room, name: d.guest.name, lines: d.lines.map(function (l) { return { item: l.item, dry: l.dry, qty: l.qty }; }), pieces: n, step: x.gotAt ? 4 : home ? 3 : x.outAt ? 2 : 1, counting: x.status === 'Return to check',
      part: x.status === 'Part returned' ? back : 0, at: x.at, outAt: x.outAt || '', backAt: x.status === 'Returned' ? d.backAt : '', gotAt: x.gotAt || '', key: key, bill: d.canBill && home };
  }
  api.laundryTrack = function (req) {
    var live = db.all('clothes').filter(function (z) { return z.kind === 'guest' && z.status !== 'Cancelled'; }), key = String(req.key || '');
    if (key) { if (!/^[A-Z0-9]{24}$/.test(key)) fail('not_found'); var k = live.filter(function (z) { return z.key === key; })[0] || fail('not_found'); return { list: [clothTrack(k)] }; }
    function norm(t) { return String(t || '').toUpperCase().split('-')[0].replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]+)0+(?=\d)/, '$1'); }
    var code = norm(req.code).slice(0, 20), pin = String(req.pin || '').replace(/\D/g, ''); if (!code || pin.length !== 4) fail('not_found');
    var f1 = 'trk_' + code, n1 = Number(db.kvGet(f1) || 0), n2 = Number(db.kvGet('trk_all') || 0); if (n1 >= 6 || n2 >= 80) fail('too_many_attempts'); // 4 digits must not be guessable
    var from = addDays(today(), -45), hit = live.filter(function (z) { var s = z.stay && find('stays', 'id', z.stay); return norm(z.tag) === code && String(z.at).slice(0, 10) >= from && s && String(s.phone || '').replace(/\D/g, '').slice(-4) === pin; });
    if (!hit.length) { db.kvSet(f1, String(n1 + 1), 900); db.kvSet('trk_all', String(n2 + 1), 900); fail('not_found'); }
    return { list: hit.slice(-5).reverse().map(clothTrack) };
  };
  api.clothGiven = function (req) { // the last step: the guest has the clothes
    var me = auth(req), x = clothRow(me, req.id); if (x.kind !== 'guest' || !clothHome(me, x.kind)) fail('not_allowed');
    if (!req.undo && x.status !== 'Returned') fail('laundry_no_return');
    db.set('clothes', x, req.undo ? { gotAt: '', gotBy: '' } : { gotAt: stamp(), gotBy: me.name });
    return { item: clothView(x, me) };
  };
  api.clothSend = function (req) { // the link and the phone for the ready WhatsApp message; remembers when it went out
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var x = clothRow(me, req.id), bill = req.what === 'bill'; if (x.kind !== 'guest') fail('not_found');
    var key = clothKey(x), d = clothDoc(x, bill), s = x.stay ? find('stays', 'id', x.stay) : null;
    if (req.mark) { var m = jget(x.slip, {}); m[bill ? 'bill' : 'slip'] = stamp(); db.set('clothes', x, { slip: JSON.stringify(m) }); }
    return { url: CLOTH_URL + key + (bill ? '&b=1' : ''), track: TRACK_URL + key, pass: s && String(s.phone || '').replace(/\D/g, '').length >= 4, phone: s && can(me, 'guestphone') ? s.phone || '' : '', first: s ? salute(s.guest) : x.whose, doc: d };
  };
  /* ================= Bought for the guest (owner, 28 Dec 2026) =================
     We buy something at the guest's request and the guest pays back the shop price. Not our sale: no GST, never in the invoice total, the sales or the expenses. */
  function boughtOf(sid) { return db.all('purchases').filter(function (p) { return p.stay === sid && !p.removed; }); }
  /* The guest's total to pay = room bill + these purchases (owner, 31 Dec 2026). stays.balance stays the room bill alone (tax, sales, points); buyDue is added wherever money is asked for. */
  function buyPays(p) { var L = jget(p.pays, []); return L.length ? L : p.paidAt ? [{ at: p.paidAt, amount: Number(p.amount || 0), method: p.method, ref: p.ref || '', by: p.paidTo || '' }] : []; }
  function buyLeft(p) { return Math.max(0, Number(p.amount || 0) - buyPays(p).reduce(function (a, x) { return a + Number(x.amount || 0); }, 0)); }
  function buyDue(sid) { return boughtOf(sid).reduce(function (a, p) { return a + buyLeft(p); }, 0); }
  function buyDueMap() { var M = {}; db.all('purchases').forEach(function (p) { if (!p.removed) M[p.stay] = (M[p.stay] || 0) + buyLeft(p); }); return M; }
  function applyBuy(sid, amt, f, only) { // f: method, ref, paidAt, paidTo; oldest purchase first
    boughtOf(sid).filter(function (p) { return buyLeft(p) > 0 && (!only || p.id === only); }).forEach(function (p) {
      var a = Math.min(amt, buyLeft(p)); if (!(a > 0)) return; amt -= a;
      var L = buyPays(p).concat([{ at: f.paidAt, amount: a, method: f.method, ref: f.ref, by: f.paidTo }]);
      db.set('purchases', p, { pays: JSON.stringify(L), method: f.method, ref: f.ref, paidTo: f.paidTo, paidAt: buyLeft(Object.assign({}, p, { pays: JSON.stringify(L) })) > 0 ? '' : f.paidAt });
    });
  }
  function boughtLine(p) { return { pays: buyPays(p).map(function (x) { return { date: String(x.at).slice(0, 10), method: x.method, ref: x.ref, amount: Number(x.amount) }; }), date: p.day || String(p.at).slice(0, 10), what: p.what, amount: Number(p.amount || 0), method: p.paidAt ? p.method : '', photo: !!p.photo }; }
  function boughtView(p) { return { id: p.id, at: p.at, what: p.what, amount: Number(p.amount || 0), photo: !!p.photo, by: p.by, method: p.method || '', ref: p.ref || '', paidAt: p.paidAt || '', paidTo: p.paidTo || '', day: p.day || '', given: p.given || '', pot: p.pot || '', left: buyLeft(p), pays: buyPays(p) }; }
  function boughtPayFields(req, me) {
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var ref = text(req.ref, 40); if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
    return { method: req.method, ref: ref, paidAt: stamp(), paidTo: me.name };
  }
  /* Prasadam coupons of the ISKCON kitchens (owner, 28 Dec 2026): bhavans only, no shops (one exception he asked for: Vrinda’s thali). Bought for the guest like any purchase, always paid in full first.
     Prices from ISKCON's own site (srimayapurdhama.com), Dec 2026; 0 = not known, reception tells it. Managers change price and time in the app; the website shows the same list. */
  var COUPONS = [['gada', 'Gada Prasadam Hall', [['lunch', 'Prasadam Lunch', '1:00 to 2:00 PM', 80], ['dinner', 'Prasadam Dinner', '8:30 to 9:30 PM', 50]]], ['gita', 'Gita Prasadam Hall', [['lunch', 'Prasadam Lunch', '1:00 to 1:30 PM', 70], ['dinner', 'Prasadam Dinner', '8:30 to 9:00 PM', 45]]],
    ['sulabh', 'Sulabh Prasadam Hall', [['lunch', 'Prasadam Lunch', '12:00 to 4:00 PM', 50]]], ['ishodyan', 'Ishodyan Bhavan Thali', [['lunch', 'Prasadam Lunch', '1:00 to 2:00 PM', 150], ['dinner', 'Prasadam Dinner', '8:30 to 9:00 PM', 100]]],
    ['prabhupada', 'Vamsi Prasadam Hall (Prabhupada Kitchen)', [['lunch', 'Prasadam Lunch', '1:00 to 2:00 PM', 150], ['special', 'Prabhupada Thali (Royal Thali)', '1:00 to 2:00 PM', 300], ['dinner', 'Prasadam Dinner', '7:45 to 9:00 PM', 80]]],
    ['vrinda', 'Vrinda’s Pizzeria', [['thali', 'Special Lunch Thali', '12:00 to 2:30 PM', 250], ['lunch', 'Vrinda’s Lunch Thali', '12:00 to 2:30 PM', 130, 1]], 30]]; // Vrinda’s: owner, 28 Dec; not an ISKCON coupon. Lunch Thali (31 Dec): one delivery charge per order, any number of thalis; the special thali comes free
  /* Ekadashi: our coupon service is off (owner, 28 Dec 2026). 2027 from ISKCON Asansol's calendar, checked against the moon at Mayapur; Jan 2028 worked out the same way. Add 2028 at the end of 2027. */
  var EKADASHI = '2027-01-03 2027-01-19 2027-02-02 2027-02-17 2027-03-04 2027-03-19 2027-04-02 2027-04-17 2027-05-02 2027-05-16 2027-06-01 2027-06-15 2027-06-30 2027-07-14 2027-07-30 2027-08-13 2027-08-28 2027-09-12 2027-09-26 2027-10-11 2027-10-26 2027-11-10 2027-11-24 2027-12-09 2027-12-23 2028-01-08 2028-01-22'.split(' ');
  function couponList() {
    var c = jget(cfgGet('coupons'), {});
    return COUPONS.map(function (k) { var g = { id: k[0], name: k[1], rows: k[2].map(function (r) { var o = c[k[0] + '.' + r[0]] || {}; return { key: k[0] + '.' + r[0], name: r[1], time: o.time || r[2], price: o.price != null ? Number(o.price) : r[3], deliver: !!r[4] }; }) };
      if (k[3] != null) { var dl = c[k[0] + '.delivery']; g.delivery = dl && dl.price != null ? Number(dl.price) : k[3]; } return g; });
  }
  api.coupons = function () { var t = today(); return { list: couponList(), off: EKADASHI.filter(function (d) { return d >= t; }) }; }; // public: the services page of the website
  api.couponPrices = function (req) {
    var me = auth(req); needApprover(me); var c = {}, o = req.rows && typeof req.rows === 'object' ? req.rows : {};
    couponList().forEach(function (k) { k.rows.forEach(function (r) { var n = o[r.key] || r, p = Math.round(Number(n.price) || 0); if (p < 0 || p > 5000) fail('invalid_amount'); c[r.key] = { price: p, time: text(n.time, 40) || r.time }; });
      if (k.delivery != null) { var d = o[k.id + '.delivery'], q = d ? Math.round(Number(d.price) || 0) : k.delivery; if (q < 0 || q > 5000) fail('invalid_amount'); c[k.id + '.delivery'] = { price: q }; } });
    cfgSet('coupons', JSON.stringify(c)); return { list: couponList() };
  };
  api.couponSave = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var s = stay(req.stay); if (s.status !== 'In house') needApprover(me);
    var day = String(req.day || ''), it = req.items && typeof req.items === 'object' ? req.items : {}, own = req.prices && typeof req.prices === 'object' ? req.prices : {}, L = [], sum = 0, keep = {};
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || day > addDays(today(), 60)) fail('coupon_day'); if (day < today() && day < s.checkin) fail('coupon_before'); if (day >= today() && EKADASHI.indexOf(day) >= 0) fail('coupon_ekadashi'); // a past day = already taken, written down later
    couponList().forEach(function (k) { var dl = false; k.rows.forEach(function (r) { var n = Math.round(Number(it[r.key]) || 0); if (n <= 0) return; if (n > 60) fail('invalid_amount'); var p = r.price || Math.round(Number(own[r.key]) || 0); if (!(p > 0) || p > 5000) fail('coupon_price'); sum += n * p; keep[r.key] = { n: n, p: p }; L.push(n + ' × ' + k.name.replace(/ \(.*/, '') + ', ' + r.name); if (r.deliver) dl = true; }); if (dl && k.delivery > 0) { sum += k.delivery; keep[k.id + '.delivery'] = { n: 1, p: k.delivery }; L.push('Delivery ₹' + k.delivery); } });
    if (!L.length) fail('coupon_none');
    var p = Object.assign({ id: id('U'), at: stamp(), stay: s.id, room: s.room, guest: s.guest, what: text('Prasadam for ' + Number(day.slice(8)) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(day.slice(5, 7)) - 1] + ': ' + L.join('; '), 400), amount: sum, photo: '', by: me.name, removed: '', day: day, items: JSON.stringify(keep), given: day < today() ? 'Already taken · ' + stamp() + ' · ' + me.name : '', method: '', ref: '', paidAt: '', paidTo: '', pot: shopPot(req) }, req.pay === 'later' ? {} : boughtPayFields(req, me)); // paid now, or on the guest's bill (owner, 31 Dec 2026)
    db.add('purchases', p); archiveMark(s.id); afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };
  api.couponGiven = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed'); var p = find('purchases', 'id', req.id); if (!p || p.removed || !p.day) fail('not_found');
    db.set('purchases', p, { given: req.undo ? '' : stamp() + ' · ' + me.name }); return {};
  };
  function couponsOpen() { // not in the guest's hand yet
    var t = today(); return db.all('purchases').filter(function (p) { return p.day && !p.given && !p.removed && p.day >= t; }).map(function (p) { return { id: p.id, room: p.room, guest: p.guest, day: p.day, what: String(p.what).split(': ').slice(1).join(': '), due: p.paidAt ? 0 : Number(p.amount || 0), stay: p.stay }; }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.room - b.room; });
  }
  /* ---- What we still owe kitchens and shops (owner, 31 Dec 2026) ----
     Bought for a guest with "Not paid yet": the shop is owed that amount until it is written as paid, all of it or a part. Payments settle the oldest first. */
  function owedParts(p) {
    if (!p.items) return [{ shop: p.shop || 'Other shop', amount: Number(p.amount || 0) }];
    var it = jget(p.items, {}), by = {}; Object.keys(it).forEach(function (k) { var g = k.split('.')[0]; by[g] = (by[g] || 0) + Number(it[k].n) * Number(it[k].p); });
    return Object.keys(by).map(function (g) { var c = COUPONS.filter(function (k) { return k[0] === g; })[0]; return { shop: c ? c[1].replace(/ \(.*/, '') : g, amount: by[g] }; });
  }
  function owesNow() {
    var M = {}, out = []; function at(n) { var k = String(n).toLowerCase(); if (!M[k]) { M[k] = { shop: n, owed: 0, got: 0, list: [], pays: [] }; out.push(M[k]); } return M[k]; }
    db.all('purchases').filter(function (p) { return !p.removed && p.pot === SHOP_LATER; }).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }).forEach(function (p) {
      owedParts(p).forEach(function (x) { at(x.shop).list.push({ id: p.id, date: p.day || String(p.at).slice(0, 10), room: p.room, guest: p.guest, what: p.day ? String(p.what).split(': ').slice(1).join(': ') : p.what, amount: x.amount, left: x.amount, got: !!p.paidAt }); });
    });
    db.all('shoppays').forEach(function (p) { if (!p.removed) at(p.shop).pays.push(p); });
    out.forEach(function (x) {
      var paid = x.pays.reduce(function (a, p) { return a + Number(p.amount || 0); }, 0); x.owed = x.list.reduce(function (a, l) { return a + l.amount; }, 0) - paid;
      x.list.forEach(function (l) { var u = Math.min(paid, l.left); l.left -= u; paid -= u; if (l.got) x.got += l.left; }); x.list = x.list.filter(function (l) { return l.left > 0; });
    });
    return out.sort(function (a, b) { return b.owed - a.owed; });
  }
  function owesView(me) {
    return owesNow().map(function (x) { return { shop: x.shop, owed: x.owed, got: x.got, list: x.list, pays: x.pays.slice(-10).reverse().map(function (p) { return { id: p.id, at: p.at, amount: Number(p.amount), pot: p.pot, ref: p.ref, note: p.note, by: p.by, fix: can(me, 'approve') || (p.by === me.name && String(p.at).slice(0, 10) === today()) }; }) }; });
  }
  /* ---- Today page: what was collected (one line per payment, first one first) and who still has to pay (one card per guest, all rooms) (owner, 2 Jan 2027) ---- */
  function parties(list) { // stays of the same guest together
    var G = []; list.forEach(function (s) { var g = G.filter(function (x) { return x.some(function (y) { return sameParty(y, s); }); })[0]; if (g) g.push(s); else G.push([s]); });
    G.forEach(function (g) { g.sort(function (a, b) { return Number(a.room) - Number(b.room); }); }); return G;
  }
  api.collected = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var d = isYmd(String(req.date || '')) ? String(req.date) : today(), M = {}, out = [], S = {}, B = {};
    function st(i) { return i ? S[i] || (S[i] = find('stays', 'id', i) || {}) : {}; } function bk(i) { return i ? B[i] || (B[i] = find('bookings', 'id', i) || {}) : {}; }
    function add(x, s, b, room, amt, what) { // money taken in one go for several rooms or things is one payment
      var who = s.phone || b.phone || s.id || b.id || '', k = [x.at, x.method, x.ref || '', x.by, who, amt < 0 ? 'r' : ''].join('|'), e = M[k];
      if (!e) { e = M[k] = { at: x.at, guest: s.guest || b.guest || '', rooms: [], amount: 0, method: x.method, ref: x.ref || '', by: x.by || '', booking: s.id ? '' : b.id || '', stay: s.id || '', parts: [] }; out.push(e); }
      e.amount += amt; String(room || '').split(/\s*,\s*/).forEach(function (r) { if (r && e.rooms.indexOf(Number(r)) < 0) e.rooms.push(Number(r)); }); e.parts.push({ room: String(room || ''), amount: amt, what: what });
    }
    db.all('payments').forEach(function (p) { if (p.method !== FROM_ADV && !p.voided && String(p.at).slice(0, 10) === d) add(p, st(p.stay), bk(p.booking), p.room, Number(p.amount || 0), String(p.note || '').replace(/(^| · )Part of ₹.*$/, '')); });
    db.all('purchases').forEach(function (p) { if (!p.removed) buyPays(p).forEach(function (x) { if (String(x.at).slice(0, 10) === d) add(x, st(p.stay), {}, p.room, Number(x.amount || 0), 'Purchased for the guest: ' + p.what); }); });
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }); out.forEach(function (e) { e.rooms.sort(function (a, b) { return a - b; }); });
    var by = {}; out.forEach(function (e) { by[e.method] = (by[e.method] || 0) + e.amount; });
    return { date: d, today: today(), total: out.reduce(function (a, e) { return a + e.amount; }, 0), byMethod: by, list: out };
  };
  api.dues = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var M = buyDueMap(), all = db.all('stays'), now = all.filter(function (s) { return s.status === 'In house'; }), old = all.filter(function (s) { return s.status === 'Checked out' && !s.comp; }), out = [];
    function one(g, here) {
      var due = g.reduce(function (a, s) { return a + Number(s.balance || 0) + (M[s.id] || 0); }, 0); if (Math.abs(due) < 1) return;
      out.push({ guest: g[0].guest, phone: g[0].phone, here: here, due: due, at: g.reduce(function (a, s) { var x = String(s.inAt || s.checkin); return !a || x < a ? x : a; }, ''), rooms: g.map(function (s) {
        return { stay: s.id, room: Number(s.room), checkin: s.checkin, checkout: s.checkout, nights: Number(s.nights || 0), total: Number(s.roomTotal || 0), discount: Number(s.discount || 0), comp: s.comp || '',
          extras: s.comp ? [] : chargesOf(s.id).filter(function (c) { return c.free !== 'Yes' && Number(c.total); }).map(function (c) { return { what: (c.mats ? c.mats + ' × ' + c.item + ' · ' + c.nights + ' nights' : c.qty + ' × ' + c.item), amount: Number(c.total) }; }),
          bought: boughtOf(s.id).map(function (p) { return { what: p.what, amount: Number(p.amount || 0) }; }), pays: paymentsOf(s.id).map(function (p) { return { at: p.at, method: p.method === FROM_ADV ? 'Advance' : p.method, amount: Number(p.amount || 0) }; }).concat([].concat.apply([], boughtOf(s.id).map(function (p) { return buyPays(p).map(function (x) { return { at: x.at, method: x.method, amount: Number(x.amount) }; }); }))), due: Number(s.balance || 0) + (M[s.id] || 0) };
      }) });
    }
    parties(now).forEach(function (g) { one(g, true); });
    parties(old.filter(function (s) { return Math.abs(Number(s.balance || 0) + (M[s.id] || 0)) >= 1; })).forEach(function (g) { one(g, false); });
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    return { list: out };
  };
  api.owes = function (req) { var me = auth(req); if (!isMgr(me)) fail('not_allowed'); return { list: owesView(me) }; };
  api.owePay = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var x = owesNow().filter(function (z) { return z.shop === String(req.shop || ''); })[0] || fail('not_found'), amt = money(req.amount);
    if (!(amt > 0)) fail('invalid_amount'); if (amt > x.owed) fail('owe_over');
    if (POTS.concat('UPI', 'Bank transfer').indexOf(req.pot) < 0) fail('cash_shop');
    db.add('shoppays', { id: id('W'), at: stamp(), shop: x.shop, amount: amt, pot: req.pot, ref: text(req.ref, 40), note: text(req.note, 160), by: me.name, removed: '' });
    return { list: owesView(me) };
  };
  api.owePayRemove = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed'); var p = find('shoppays', 'id', req.id); if (!p || p.removed) fail('not_found');
    if (!(p.by === me.name && String(p.at).slice(0, 10) === today())) needApprover(me);
    db.set('shoppays', p, { removed: stamp() + ' · ' + me.name }); return { list: owesView(me) };
  };
  api.boughtSave = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var s = stay(req.stay); if (s.status !== 'In house') needApprover(me);
    var what = text(req.what, 120), amt = money(req.amount); if (!what) fail('bought_what'); if (!(amt > 0)) fail('invalid_amount');
    var p = { id: id('U'), at: stamp(), stay: s.id, room: s.room, guest: s.guest, what: what, amount: amt, photo: '', by: me.name, method: '', ref: '', paidAt: '', paidTo: '', removed: '', pot: shopPot(req), shop: '' };
    if (p.pot === SHOP_LATER) { p.shop = text(req.shop, 60); if (!p.shop) fail('shop_name'); }
    if (req.pay === 'now') Object.assign(p, boughtPayFields(req, me));
    if (req.photo) {
      if (!hooks.savePhoto) fail('photos_unavailable'); if (!/^[A-Za-z0-9+\/=]+$/.test(String(req.photo)) || String(req.photo).length > 4000000) fail('bad_photo');
      p.photo = hooks.savePhoto(req.photo, today() + ' Bought for room ' + s.room + '.jpg', today().slice(0, 7));
    }
    db.add('purchases', p); archiveMark(s.id); afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };
  api.boughtPay = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var s = stay(req.stay), L = boughtOf(s.id).filter(function (p) { return buyLeft(p) > 0 && (!req.id || p.id === req.id); }); if (!L.length) fail('nothing_to_pay');
    var f = boughtPayFields(req, me); applyBuy(s.id, L.reduce(function (a, p) { return a + buyLeft(p); }, 0), f, req.id); if (!s.comp) ensureReceipt(s, me); afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };
  api.boughtRemove = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed');
    var p = find('purchases', 'id', req.id) || fail('not_found'); if (p.removed) fail('not_found');
    if (buyPays(p).length || p.by !== me.name) needApprover(me); // money already taken, or somebody else's entry: a manager
    var s = stay(p.stay); db.set('purchases', p, { removed: 'Removed by ' + me.name + ' ' + stamp() }); afterChange(s, me, s.roomTotal);
    return { stay: stayView(s, me) };
  };
  api.boughtPhoto = function (req) {
    var me = auth(req); if (!isMgr(me)) fail('not_allowed'); var p = find('purchases', 'id', req.id) || fail('not_found');
    if (!hooks.getPhoto || !p.photo) fail('photos_unavailable'); return { data: hooks.getPhoto(p.photo) };
  };
  api.clothRates = function (req) {
    var me = auth(req); needApprover(me); var seen = {}, out = [];
    (Array.isArray(req.list) ? req.list : []).slice(0, 80).forEach(function (r) {
      var n = text(r.item, 40).replace(DESK_DRY, ''); if (!n) return; if (seen[n.toLowerCase()]) fail('name_taken'); seen[n.toLowerCase()] = 1;
      var w = money(r.wash || 0), d = money(r.dry || 0); if (isNaN(w) || isNaN(d)) fail('invalid_amount'); var gw = money(r.gwash || 0), gd = money(r.gdry || 0); if (isNaN(gw) || isNaN(gd)) fail('invalid_amount'); out.push({ item: n, wash: w, dry: d, gwash: gw, gdry: gd, active: r.active !== false });
    });
    if (!out.length) fail('name_required');
    clothRates().forEach(function (r) { if (!seen[r.item.toLowerCase()]) out.push(Object.assign({}, r, { active: false })); }); // removed ones stay known, so old lists still count
    cfgSet('clothRates', JSON.stringify(out));
    if (req.gst != null && req.gst !== '') { var g = Number(req.gst); if (!(g >= 0 && g <= 28)) fail('invalid_amount'); cfgSet('clothGst', String(g)); }
    db.all('clothes').forEach(function (x) { if (x.kind === 'guest' && x.outAt && x.status !== 'Cancelled' && !x.billed) { db.set('clothes', x, { gprices: '' }); clothCharge(x); } }); // lists that waited for a price
    return {};
  };
  /* paid to the laundry: guest laundry goes into Expenses; personal laundry never does (it is not the guest house's cost) */
  api.clothPaid = function (req) {
    var me = auth(req); needApprover(me); var kind = req.kind === 'personal' ? 'personal' : 'guest';
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var ref = text(req.ref, 40); if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
    var list = db.all('clothes').filter(function (x) { return x.kind === kind && x.status !== 'Cancelled' && !x.paid && Number(x.total) > 0 && laundryClear(x); }), amt = list.reduce(function (a, x) { return a + Number(x.total || 0); }, 0);
    if (!(amt > 0)) fail('nothing_to_pay');
    var pot = potOf(req);
    if (kind === 'personal' && pot) db.add('cash', { id: id('C'), at: stamp(), kind: 'spent', pot: pot, to: '', amount: amt, gave: '', took: '', note: 'Personal laundry paid', by: me.name, diff: 0, removed: '' });
    var mark = 'Paid ' + stamp() + ' · ' + req.method + (ref ? ' ' + ref : '') + ' · ' + me.name; list.forEach(function (x) { db.set('clothes', x, { paid: mark }); });
    if (kind === 'guest') db.add('expenses', { id: id('E'), date: today(), group: 'Other', category: 'Laundry service', item: 'Guest laundry · ' + list.map(function (x) { return x.tag; }).join(', '), qty: list.reduce(function (a, x) { return a + linenSum(jget(x.back, {})); }, 0), amount: amt,
      method: req.method, pot: pot, ref: ref, shop: 'Laundry', note: text(req.note, 300), photos: '', by: me.name, at: stamp(), removed: '', stockItem: '', stockQty: 0, edited: '' });
    return { paid: amt, lists: list.length };
  };
  /* the laundry bill was paid: every unpaid list up to now is marked paid, and it goes in Expenses (Laundry service) */
  api.laundryPaid = function (req) {
    var me = auth(req); needApprover(me);
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var ref = text(req.ref, 40); if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
    var list = db.all('laundry').filter(function (x) { return x.status !== 'Cancelled' && !x.paid && Number(x.total) > 0 && (!req.ids || req.ids.indexOf(x.id) >= 0); });
    var amt = list.reduce(function (a, x) { return a + Number(x.total || 0); }, 0); if (!(amt > 0)) fail('nothing_to_pay');
    var pot = potOf(req), pieces = list.reduce(function (a, x) { return a + linenSum(jget(x.back, {})); }, 0), mark = 'Paid ' + stamp() + ' · ' + req.method + (ref ? ' ' + ref : '') + ' · ' + me.name;
    list.forEach(function (x) { db.set('laundry', x, { paid: mark }); });
    db.add('expenses', { id: id('E'), date: today(), group: 'Other', category: 'Laundry service', item: 'Laundry bill · ' + list.map(function (x) { return x.id; }).join(', '), qty: pieces, amount: amt,
      method: req.method, pot: pot, ref: ref, shop: 'Laundry', note: text(req.note, 300), photos: '', by: me.name, at: stamp(), removed: '', stockItem: '', stockQty: 0, edited: '' });
    return { paid: amt, lists: list.length };
  };
  /* linen setup (Manager / Owner): item, laundry price per piece, warning level; new items */
  api.linenSave = function (req) {
    var me = auth(req); needApprover(me);
    var name = text(req.item, 40); if (!name) fail('name_required');
    var old = req.original ? linenItem(req.original) : null;
    if (!old && linenItem(name)) fail('name_taken');
    var price = money(req.price); if (isNaN(price)) fail('invalid_amount');
    var p = { item: name, price: price, low: Math.max(0, Math.round(Number(req.low) || 0)), active: req.active === false ? 'No' : 'Yes' };
    if (req.group != null) p.group = DESK_LINEN_GROUPS.indexOf(req.group) >= 0 ? req.group : 'Other'; else if (!old) p.group = 'Other';
    if (req.wash != null) p.wash = req.wash === false ? 'No' : 'Yes'; else if (!old) p.wash = 'Yes';
    if (old && name !== old.item) { // renamed: open laundry lists follow the new name
      db.all('laundry').forEach(function (x) { if (laundryClear(x) || x.status === 'Cancelled') return; ['items', 'prices', 'short', 'back'].concat(x.asked ? ['asked'] : []).forEach(function (f) { var o = jget(x[f], null); if (o && o[old.item] != null) { o[name] = o[old.item]; delete o[old.item]; var q = {}; q[f] = JSON.stringify(o); db.set('laundry', x, q); } }); });
    }
    if (old) db.set('linen', old, p); else db.add('linen', Object.assign(p, { store: 0, rooms: 0, dirty: 0, laundry: 0 }));
    return {};
  };
  /* the whole room-item list in one go (Manager / Owner): rename, folder, laundry yes/no, price, warning level, remove / delete, new items */
  api.linenEditList = function (req) {
    var me = auth(req); needApprover(me);
    if (!req.items) return { items: linenAll().filter(function (i) { return i.active !== 'Deleted'; }).map(function (i) { var v = linenView(i, me); v.active = i.active !== 'No'; v.price = Number(i.price || 0); return v; }), groups: DESK_LINEN_GROUPS };
    var list = Array.isArray(req.items) ? req.items : fail('bad_request'), seen = {};
    list.forEach(function (x) { var n = text(x.item, 40); if (!n && x.active !== 'Deleted') fail('name_required'); if (n && x.active !== 'Deleted') { if (seen[n.toLowerCase()]) fail('name_taken'); seen[n.toLowerCase()] = 1; } });
    list.forEach(function (x) {
      var old = x.original ? linenItem(x.original) : null, name = text(x.item, 40);
      if (x.active === 'Deleted') {
        if (!old) return;
        if (Number(old.store || 0) + Number(old.rooms || 0) + Number(old.dirty || 0) + Number(old.laundry || 0) > 0) fail('linen_not_empty');
        db.set('linen', old, { active: 'Deleted' }); return;
      }
      var price = money(x.price); if (isNaN(price)) price = 0;
      var p = { item: name, price: price, low: Math.max(0, Math.round(Number(x.low) || 0)), active: x.active === false ? 'No' : 'Yes',
        group: DESK_LINEN_GROUPS.indexOf(x.group) >= 0 ? x.group : 'Other', wash: x.wash === false ? 'No' : 'Yes' };
      if (old) { if (name !== old.item) linenRename(old.item, name); db.set('linen', old, p); }
      else { var gone = linenItem(name); if (gone && gone.active === 'Deleted') db.set('linen', gone, p); else if (gone) fail('name_taken'); else db.add('linen', Object.assign(p, { store: 0, rooms: 0, dirty: 0, laundry: 0 })); }
    });
    return { saved: list.length };
  };
  function linenRename(from, to) { // open laundry lists follow the new name
    db.all('laundry').forEach(function (x) { if (laundryClear(x) || x.status === 'Cancelled') return; ['items', 'prices', 'short', 'back'].concat(x.asked ? ['asked'] : []).forEach(function (f) { var o = jget(x[f], null); if (o && o[from] != null) { o[to] = o[from]; delete o[from]; var q = {}; q[f] = JSON.stringify(o); db.set('laundry', x, q); } }); });
  }
  /* linen counts: bought new · thrown away / lost · counted (set the real number in one place) */
  api.linenMove = function (req) {
    var me = auth(req), it = linenItem(String(req.item || '')) || fail('no_item'), q = Math.round(Number(req.qty));
    var place = DESK_LINEN_PLACES[req.place] ? req.place : 'store', note = text(req.note, 100);
    if (req.mode === 'new') { needMgr(me); if (!(q >= 1 && q <= 5000)) fail('bad_qty'); linenMove(it, q, '', 'store', note || 'Bought new', '', me.name); }
    else if (req.mode === 'out') { needApprover(me); if (!(q >= 1 && q <= 5000)) fail('bad_qty'); linenMove(it, Math.min(q, Number(it[place] || 0)), place, '', note || 'Thrown away / lost', '', me.name); }
    else if (req.mode === 'count') {
      needApprover(me); if (!(q >= 0 && q <= 5000)) fail('bad_qty');
      var d = q - Number(it[place] || 0);
      if (d > 0) linenMove(it, d, '', place, 'Counted: ' + q + ' ' + DESK_LINEN_PLACES[place].toLowerCase() + (note ? ' · ' + note : ''), '', me.name);
      if (d < 0) linenMove(it, -d, place, '', 'Counted: ' + q + ' ' + DESK_LINEN_PLACES[place].toLowerCase() + (note ? ' · ' + note : ''), '', me.name);
    } else fail('bad_mode');
    return { linen: linenView(it, me) };
  };
  /* Google Drive: one record (PDF) per laundry list in "Laundry/<month>", made again when the list changes (timer) */
  function laundryHtml(x) {
    var v = laundryView(x, { role: 'Owner' }), keys = {};
    [v.items, v.back].forEach(function (o) { Object.keys(o).forEach(function (k) { keys[k] = 1; }); });
    function e(t) { return String(t == null ? '' : t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    var rows = Object.keys(keys).map(function (k) { var pr = Number(v.prices[k] || 0), b = Number(v.back[k] || 0);
      return '<tr><td>' + e(k) + '</td><td>' + (v.items[k] || 0) + '</td><td>' + b + '</td><td>' + (v.short[k] || (v.extra[k] ? '+' + v.extra[k] + ' extra' : '')) + '</td><td>₹' + pr + '</td><td>₹' + b * pr + '</td></tr>'; }).join('');
    return '<html><body style="font-family:Arial,sans-serif;font-size:12px"><h2>Nikadi Guest House · Laundry ' + e(x.id) + '</h2>' +
      '<p><b>Status:</b> ' + e(x.status) + '<br><b>Listed:</b> ' + e(x.at) + ' by ' + e(x.by) + '<br><b>Given out (approved):</b> ' + e(x.outAt || '—') + ' by ' + e(x.outBy || '—') + '</p>' +
      '<table border="1" cellpadding="5" cellspacing="0" style="border-collapse:collapse"><tr><th>Item</th><th>Given</th><th>Received back</th><th>Missing / still out</th><th>Price</th><th>Amount</th></tr>' + rows +
      '<tr><td colspan="5"><b>Bill</b></td><td><b>₹' + Number(x.total || 0) + '</b></td></tr></table>' +
      v.returns.map(function (r, i) { return '<p><b>Return ' + (i + 1) + ':</b> listed ' + e(r.at) + ' by ' + e(r.by) + ' (' + e(linenText(r.items)) + ')' + (r.okAt ? '<br>Checked ' + e(r.okAt) + ' by ' + e(r.okBy) + ': ' + e(linenText(r.got)) + (r.exact ? ' · exact' : ' · different from the list') : '<br>Not checked yet') + '</p>'; }).join('') +
      (x.note ? '<p><b>Note:</b> ' + e(x.note) + '</p>' : '') + (v.cleared.log.length ? '<p><b>Differences explained:</b><br>' + v.cleared.log.map(function (l) { return e((l.kind === 'less' ? 'Less: ' : 'Extra: ') + linenText(linenPlus(l.back, l.given)) + ' · ' + l.note + ' · ' + l.by + ' ' + l.at); }).join('<br>') + '</p>' : '') + (x.edited ? '<p><b>Changes after approval:</b><br>' + e(x.edited).split(' | ').join('<br>') + '</p>' : '') + (x.paid ? '<p><b>' + e(x.paid) + '</b></p>' : '') + '</body></html>';
  }
  function laundryFileRun(limit) {
    if (!hooks.laundryFile) return [];
    var done = [];
    db.all('laundry').filter(function (x) { return x.outAt && x.status !== 'Cancelled'; }).forEach(function (x) {
      if (done.length >= (limit || 4)) return;
      var key = [x.status, x.items, x.returns, x.edited, x.paid, x.total].join('|').length + ':' + x.status + ':' + String(x.returns).length + ':' + String(x.edited).length + ':' + String(x.cleared || '').length + ':' + (x.paid ? 1 : 0) + ':' + x.total;
      if (x.dkey === key) return;
      var f = hooks.laundryFile(laundryHtml(x), 'Laundry ' + x.id + ' · ' + String(x.outAt).slice(0, 10) + '.pdf', String(x.outAt).slice(0, 7), x.drive || '');
      db.set('laundry', x, { drive: f || '', dkey: key }); done.push(x.id);
    });
    return done;
  }

  api.team = function (req) {
    var me = auth(req); needOwner(me);
    return { team: db.all('staff').map(function (p) { return { name: p.name, pin: p.pin, role: p.role, role2: p.role2 || '', active: yes(p.active), phone: digits(p.phone) }; }) };
  };

  /* PINs that are easy to guess. The starter PINs are written in the public code, so they must never stay in use. */
  function pinWeak(pin, role) {
    pin = String(pin || '');
    if (['1111', '2222', '3333', '7777', '0000', '1234', '4321', '123456', '654321', '000000', '111111', '112233'].indexOf(pin) >= 0 || /^(\d)\1+$/.test(pin)) return 'pin_easy';
    var up = '0123456789012345', dn = '9876543210987654'; if (up.indexOf(pin) >= 0 || dn.indexOf(pin) >= 0) return 'pin_easy';
    if ((role === 'Owner' || role === 'Director' || role === 'Manager') && pin.length < 6) return 'pin_short';
    return '';
  }
  function pinWarnings(me) {
    var out = [];
    db.all('staff').forEach(function (p) { if (!yes(p.active)) return; var w = pinWeak(p.pin, p.role); if (!w) return;
      if (me.role === 'Owner' || p.name === me.name) out.push({ name: p.name, role: p.role, why: w === 'pin_short' ? 'short' : 'easy' }); });
    return out;
  }
  api.teamSave = function (req) {
    var me = auth(req); needOwner(me);
    var name = text(req.name, 40); if (!name) fail('name_required');
    var pin = String(req.pin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(pin)) fail('bad_pin');
    if (ROLES.indexOf(req.role) < 0) fail('bad_role');
    var role2 = req.role2 && req.role2 !== req.role ? String(req.role2) : ''; if (role2 && ROLES.indexOf(role2) < 0) fail('bad_role');
    var old = req.original ? find('staff', 'name', req.original) : null;
    /* a new or changed PIN must not be an easy one; Owner and Manager (money and accounts) need the full 6 digits. An unchanged PIN is left alone, and the app keeps warning about it. */
    if (!old || String(old.pin) !== pin || old.role !== req.role) { var why = pinWeak(pin, req.role); if (why) fail(why); }
    if (!old && find('staff', 'name', name)) fail('name_taken');
    if (old && name !== old.name && find('staff', 'name', name)) fail('name_taken');
    var clash = db.all('staff').filter(function (p) { return String(p.pin) === pin && p !== old && yes(p.active); })[0];
    if (clash) fail('pin_taken');
    var active = req.active === false ? 'No' : 'Yes';
    if (old && old.role === 'Owner' && (req.role !== 'Owner' || active === 'No')) {
      var owners = db.all('staff').filter(function (p) { return p.role === 'Owner' && yes(p.active); });
      if (owners.length < 2) fail('last_owner');
    }
    if (old) {
      db.set('staff', old, { name: name, pin: pin, role: req.role, role2: role2, active: active, phone: digits(req.phone) });
      if (name !== req.original || active === 'No' || req.role !== old.role || role2 !== String(old.role2 || '')) {
        db.all('sessions').forEach(function (s) { if (s.name === req.original) db.set('sessions', s, { expires: '2000-01-01 00:00' }); });
      }
    } else db.add('staff', { name: name, pin: pin, role: req.role, role2: role2, active: active, phone: digits(req.phone) });
    return api.team(req);
  };
  /* Someone with two roles works as one at a time; the switch is kept for this login and written in "Role switches". */
  api.roleSwitch = function (req) {
    var me = auth(req); if (!me.two) fail('not_allowed');
    var to = String(req.to || ''); if (me.two.indexOf(to) < 0) fail('bad_role');
    if (to !== me.role) { db.set('sessions', me._sess, { as: to }); db.add('roleswitch', { at: stamp(), name: me.name, from: me.role, to: to }); }
    return { role: to };
  };
  /* Settings → Who can see what */
  api.permGet = function (req) {
    var me = auth(req); needOwner(me);
    var out = {}; ROLES.forEach(function (r) { if (r !== 'Owner') out[r] = { on: permOf(r), usual: (PERM_DEFAULT[r] || []).slice() }; });
    return { roles: out, areas: PERM_AREAS };
  };
  api.permSave = function (req) {
    var me = auth(req); needOwner(me);
    var role = String(req.role || ''); if (role === 'Owner' || ROLES.indexOf(role) < 0) fail('bad_role');
    if (req.usual) { cfgSet('perm:' + role, ''); return api.permGet(req); }
    var on = (Array.isArray(req.on) ? req.on : []).filter(function (k, i, a) { return PERM_AREAS.indexOf(k) >= 0 && a.indexOf(k) === i; });
    cfgSet('perm:' + role, JSON.stringify(on));
    return api.permGet(req);
  };

  var NAMED_ITEMS = ['Water bottle', 'Dental kit', 'Morning kit (free)', 'Morning kit', 'Extra mattress', DESK_LATE_ITEM, DESK_LATE_FULL_ITEM, DESK_FINE_ITEM, 'Laundry'];
  api.itemSave = function (req) {
    var me = auth(req); needOwner(me);
    var name = text(req.item, 40); if (!name) fail('name_required');
    var price = money(req.price); if (isNaN(price)) fail('invalid_amount');
    var low = Math.max(0, Math.round(Number(req.low || 0)));
    var old = req.original ? find('items', 'item', req.original) : null;
    if ((!old || old.item !== name) && find('items', 'item', name)) fail('name_taken');
    if (old && old.item !== name) {
      if (NAMED_ITEMS.indexOf(old.item) >= 0) fail('name_locked'); // the app gives these by name (free water, kits, late check-out…)
      db.all('charges').forEach(function (c) { if (c.item === old.item && !c.removed) { var s0 = find('stays', 'id', c.stay); if (s0 && s0.status === 'In house') db.set('charges', c, { item: name }); } });
      db.all('stocklog').forEach(function (l) { if (l.item === old.item && String(l.at).slice(0, 7) === today().slice(0, 7)) db.set('stocklog', l, { item: name }); });
    }
    if (old && req.active === false && NAMED_ITEMS.indexOf(old.item) >= 0) fail('name_locked');
    var p = { item: name, price: price, track: req.track ? 'Yes' : 'No', low: low, active: req.active === false ? 'No' : 'Yes', sell: req.sell === false ? 'No' : 'Yes' };
    if (req.daily != null && req.daily !== '') p.daily = String(Math.max(0, Math.min(20, Math.round(Number(req.daily) || 0))));
    if (req.group != null) p.group = req.group === 'Others' ? 'Others' : '';
    if (old) db.set('items', old, p); else { p.stock = 0; db.add('items', p); if (req.stock > 0 && yes(p.track)) moveStock(find('items', 'item', name), Math.min(100000, Math.round(Number(req.stock)) || 0), 'Stock added', '', me.name); }
    return {};
  };

  api.gstLookup = function (req) {
    var me = auth(req); needMgr(me);
    var g = String(req.gstin || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(g)) fail('invalid_gstin');
    if (!gstCheck(g)) fail('gst_typo');
    var kept = null; try { kept = JSON.parse(cfgGet('gst:' + g) || 'null'); } catch (e) {}
    if (kept && dayNum(today()) - dayNum(kept.day) < 60) return { found: kept.v };
    var own = gstOwn(g), info = hooks.gstInfo ? hooks.gstInfo() : {};
    if (!info.hasKey) return own ? { found: own } : { found: null, why: 'gst_no_key', state: GST_STATES[g.slice(0, 2)] || '', owner: me.role === 'Owner' };
    var r; try { r = hooks.gstFetch(g); } catch (e) { if (String(e && e.message) === '__NK_WAIT__') throw e; r = { code: 0 }; }
    if (!r.data) return own ? { found: own } : { found: null, why: r.code === 404 ? 'gst_not_found' : r.code === 402 ? 'gst_no_credit' : r.code === 401 || r.code === 403 ? 'gst_bad_key' : 'gst_down', state: GST_STATES[g.slice(0, 2)] || '' };
    var d = r.data, legal = text(d.legal_name, 120), trade = text(d.trade_name, 120), person = g[5] === 'P'; // a person's own business: its shop name is what the bill needs
    var name = person ? trade || legal : legal || trade, other = name === legal ? trade : legal, ad = String(d.address || ''), st = GST_STATES[g.slice(0, 2)] || '';
    [st, String(d.pincode || '')].forEach(function (x) { if (x && ad.toLowerCase().indexOf(x.toLowerCase()) < 0) ad += (ad ? ', ' : '') + x; });
    var v = { gstin: g, name: name, other: other && other.toLowerCase() !== name.toLowerCase() ? other : '', address: text(ad, 240), status: text(d.status, 30), state: st, from: 'gst' };
    cfgSet('gst:' + g, JSON.stringify({ day: today(), v: v }));
    return { found: v };
  };
  /* Owner: the lookup key. Saved privately, never shown again. */
  api.gstKey = function (req) {
    var me = auth(req); needOwner(me);
    if (!hooks.gstInfo) fail('not_available');
    if (req.gstApiKey != null) { var k = String(req.gstApiKey).trim(); if (k && !/^[A-Za-z0-9_\-]{12,200}$/.test(k)) fail('gst_bad_key'); hooks.gstSave(k); }
    return hooks.gstInfo();
  };
  api.itemBack = function (req) {
    var me = auth(req); needOwner(me);
    var it = find('items', 'item', String(req.item || '')) || fail('no_item'); db.set('items', it, { active: 'Yes' }); return {};
  };

  /* ================= Bookings ================= */
  var inputAuto = false; // the last bookingInput() set the rate by itself (usual or member price): no approval needed for that
  function bookingInput(req, b) {
    var p = {}; inputAuto = false;
    var guest = personName(req.guest != null ? req.guest : b && b.guest, 80); if (!guest) fail('name_required'); p.guest = guest;
    p.phone = phoneOk(req.phone != null ? req.phone : b && b.phone);
    if (!p.phone && !(req.comp != null ? req.comp : b && b.comp)) fail('phone_required'); // free stays: phone optional
    p.email = text(req.email != null ? req.email : b && b.email, 80);
    p.guests = Math.round(Number(req.guests != null ? req.guests : b && b.guests)); if (!(p.guests >= 1 && p.guests <= DESK_MAX_GUESTS * 11)) fail('bad_guests');
    var minRooms = Math.ceil(p.guests / DESK_MAX_GUESTS), normal = Math.ceil(p.guests / 3); // suggest 3 per room, but more can share a room
    p.roomsNeeded = Math.round(Number(req.roomsNeeded != null ? req.roomsNeeded : b ? b.roomsNeeded : normal)) || normal;
    if (p.roomsNeeded < minRooms) p.roomsNeeded = minRooms;
    if (p.roomsNeeded > 11) fail('max_guests');
    p.roomType = text(req.roomType != null ? req.roomType : b && b.roomType, 60) || 'Any';
    var fit = fitTypes(typeList(p.roomType, p.roomsNeeded)); // never more Twin / Large Twin rooms than we have
    if (fit.text) p.roomType = fit.text; else if (fit.moved && fit.list.length) p.roomType = fit.list[0];
    var held = b && b.status === 'Confirmed', nowRooms = held ? (req.rooms != null ? req.rooms.map(Number) : roomList(b.rooms)) : [];
    if (held && nowRooms.length) fit = { list: roomTypes(nowRooms) }; // confirmed: priced on the rooms really held
    p.checkin = String(req.checkin != null ? req.checkin : b && b.checkin); p.checkout = String(req.checkout != null ? req.checkout : b && b.checkout);
    if (!isYmd(p.checkin) || !isYmd(p.checkout) || dayNum(p.checkout) <= dayNum(p.checkin)) fail('bad_dates');
    if (dayNum(p.checkout) - dayNum(p.checkin) > 60) fail('bad_dates');
    /* free stay (AGD Guest / Prahlad's Guest / Debarun's Guest): no money, the room is still reserved for them */
    var comp = req.comp != null ? String(req.comp || '') : b ? String(b.comp || '') : '';
    if (comp === DESK_HOLD) fail('hold_details'); // a hold becomes a booking only with the guest's own details
    if (comp && DESK_COMP_HOSTS.indexOf(comp) < 0) fail('comp_host');
    if (comp && b && !b.comp && Number(b.advancePaid || 0) - Number(b.refunded || 0) > 0) fail('comp_has_advance');
    p.comp = comp; p.compRef = comp ? text(req.compRef != null ? req.compRef : b && b.compRef, 120) : '';
    /* rate: the usual price for these rooms and dates, or the member price when the phone number is a member's.
       A rate typed by the desk that is neither of those is a negotiated rate and is kept exactly. */
    var q = quoteFor(p.phone, fit.list, p.checkin, p.checkout), given = req.rate != null && req.rate !== '' ? money(req.rate) : NaN;
    var changed = !b || (held && roomTypes(nowRooms).join() !== bookingTypes(b).join()) || p.phone !== b.phone || p.checkin !== b.checkin || p.checkout !== b.checkout || p.roomType !== b.roomType || Number(p.roomsNeeded) !== Number(b.roomsNeeded) || (!comp && b.comp);
    var typed = given > 0 && given !== q.rate && given !== q.std && !(b && given === Number(b.rate));
    if (typed) { p.rate = given; p.rateNote = ''; }
    else if (b && !b.comp && !(changed && bookingAuto(b)) && !(given === q.rate || given === q.std)) { p.rate = Number(b.rate); p.rateNote = b.rateNote || ''; }
    else { p.rate = q.rate; p.rateNote = q.note; inputAuto = true; }
    /* different room types in one booking: a rate for each type. Typed by the desk (req.rates), kept from before, or the usual / member price of each type. */
    p.rates = '';
    var kinds = kindsOf(fit.list), rIn = req.rates && typeof req.rates === 'object' ? req.rates : null, old = b ? ratesOf(b) : null;
    if (!comp && kinds.length > 1) {
      var qt = {}, map = null, auto = true; kinds.forEach(function (k) { qt[k] = typeQuote(k, p.phone, p.checkin, p.checkout); });
      if (rIn) { map = {}; kinds.forEach(function (k) { var v = money(rIn[k]); if (!(v > 0)) v = (old && old[k]) || qt[k]; map[k] = v; if (v !== qt[k]) auto = false; }); }
      else if (typed) map = null; // one rate typed for all the rooms
      else if (old && !(changed && bookingAuto(b))) { map = {}; auto = false; kinds.forEach(function (k) { map[k] = old[k] || qt[k]; }); }
      else if (inputAuto || old) map = qt;
      if (map) {
        p.rates = JSON.stringify(map);
        p.rate = Math.round(fit.list.reduce(function (a, k) { return a + map[k]; }, 0) / fit.list.length * 100) / 100;
        var same = old && kinds.every(function (k) { return old[k] === map[k]; });
        p.rateNote = auto ? q.note : same ? (b.rateNote || '') : '';
        inputAuto = auto;
      }
    } else if (!comp && kinds.length === 1 && rIn && money(rIn[kinds[0]]) > 0 && !typed) { // one type only: its rate is simply the booking's rate
      var one = money(rIn[kinds[0]]);
      if (one !== q.rate && one !== q.std) { p.rate = one; p.rateNote = b && one === Number(b.rate) ? (b.rateNote || '') : ''; inputAuto = false; }
      else { p.rate = q.rate; p.rateNote = q.note; inputAuto = true; } // typed back to the usual price
    }
    if (comp) { p.rate = 0; p.rateNote = ''; p.rates = ''; }
    var di = comp ? { discKind: '', discVal: 0 } : discIn(req, b); p.discKind = di.discKind; p.discVal = di.discVal;
    p.notes = text(req.notes != null ? req.notes : b && b.notes, 400);
    p.waOk = req.waOk != null ? consent(req.waOk) : b ? (b.waOk || 'No') : 'No';
    return p;
  }

  /* ---------------- WhatsApp inbox: the four lists (New enquiry · Advance paid · Checked in · Member) ----------------
     Every guest message comes in through the WhatsApp connection (backend Code.gs) and is filed here. */
  function waPhone(p) { var d = phoneNorm(p); return d || String(p || '').replace(/\D/g, ''); }
  function waOpenBooking(ph) {
    var t = today(), list = db.all('bookings').filter(function (b) { return String(b.phone) === ph && (b.status === 'Pending' || b.status === 'Confirmed') && b.checkout >= t; });
    return list.length ? list[list.length - 1] : null;
  }
  /* internal: a guest wrote to us (text, photo or file). Returns the open booking so the reply can mention it. */
  api.waIn = function (req) {
    if (!req._internal) fail('unknown_action');
    var ph = waPhone(req.phone); if (!ph) fail('phone_required');
    var txt = text(req.text, 500), at = stamp(), file = text(req.file, 120), type = text(req.type, 20) || 'text';
    db.add('wamsgs', { at: at, phone: ph, dir: 'Guest', text: txt || (file ? '[' + type + ']' : ''), file: file, type: type, wamid: text(req.wamid, 120) });
    var c = find('wachats', 'phone', ph), b = waOpenBooking(ph);
    var proof = !!file && /image|document/.test(type);
    var p = { last: at, lastIn: at, lastText: (proof ? (type === 'image' ? '📷 Photo' : '📄 File') + (txt ? ': ' : '') : '') + txt, unread: (c ? Number(c.unread) || 0 : 0) + (req.attention || (file && /image|document/.test(type)) ? 1 : 0) };
    if (req.name) p.name = text(req.name, 60);
    if (proof) { p.proof = file; p.proofType = text(req.mime, 60) || type; p.proofAt = at; p.important = b ? 'Payment screenshot for booking ' + b.id + ' · check it' : 'Photo / file received · check it'; }
    if (c) db.set('wachats', c, p); else db.add('wachats', Object.assign({ phone: ph, name: '', first: at, important: '', proof: '', proofType: '', proofAt: '', readBy: '', readAt: '' }, p));
    return { booking: b ? { id: b.id, status: b.status, checkin: b.checkin } : null, proof: proof };
  };
  /* internal: the guest wrote STOP / START */
  api.waOptOut = function (req) {
    if (!req._internal) fail('unknown_action');
    var c = waEnsureChat(req.phone, req.name); if (!c) return {};
    db.set('wachats', c, { optout: req.out ? stamp() : '' });
    if (req.out) db.all('wa').forEach(function (m) { if (m.status === 'Waiting' && waPhone(m.to) === c.phone) db.set('wa', m, { status: 'Not sent', info: 'Guest said STOP' }); });
    return { ok: true };
  };
  /* Owner / Manager: WhatsApp messages waiting to be sent by hand (while automatic sending is paused) */
  api.waToSend = function (req) {
    var me = auth(req); needApprover(me);
    return { auto: waAutoOn(), list: waHandList() };
  };
  api.waHandDone = function (req) {
    var me = auth(req); needApprover(me);
    var skip = !!req.skip;
    if (req.type === 'bill') {
      var b = find('bills', 'id', req.id) || fail('not_found');
      if (b.wa === 'Waiting') db.set('bills', b, { wa: (skip ? 'Skipped ' : 'Sent ') + stamp() + (skip ? ' by ' : ' by hand · ') + me.name });
    } else {
      var m = find('wa', 'id', req.id) || fail('not_found');
      if (m.status === 'Waiting') db.set('wa', m, { status: skip ? 'Not sent' : 'Sent', info: stamp() + ' · ' + (skip ? 'Skipped by ' : 'Sent by hand · ') + me.name });
    }
    return { list: waHandList() };
  };
  /* Front desk (owner, manager, reception): the ready messages, and marking one as sent */
  api.waKit = function (req) {
    var me = auth(req); needMgr(me);
    return waKitList();
  };
  /* A new enquiry typed at the desk (phone and dates): ready messages for it */
  api.waEnquiry = function (req) {
    var me = auth(req); needMgr(me);
    var ci = String(req.checkin || ''), nights = Math.max(0, Math.min(60, Number(req.nights) || 0)), co = isYmd(req.checkout) ? String(req.checkout) : isYmd(ci) && nights ? addDays(ci, nights) : '';
    if (ci && !isYmd(ci)) fail('bad_dates');
    if (co && (dayNum(co) <= dayNum(ci) || dayNum(co) - dayNum(ci) > 60)) fail('bad_dates');
    var ph = req.phone ? phoneOk(req.phone) : '';
    /* the chat is with a guest who has a pending booking for these dates: use that booking's agreed price */
    var pb = co ? db.all('bookings').filter(function (x) { return x.status === 'Pending' && x.phone && phoneNorm(x.phone) && phoneNorm(x.phone) === phoneNorm(ph) && x.checkin === ci && x.checkout === co; })[0] : null;
    return { phone: ph, msgs: enqMsgs({ first: req.name ? salute(req.name) : '', ci: co ? ci : '', co: co, rooms: pb ? Number(pb.roomsNeeded || 1) : Number(req.rooms) || 1, type: pb ? pb.roomType : req.type, booking: pb }).map(function (m) { m.text = waSafe(m.text); return m; }) };
  };
  /* "Done" on a guest (or a whole folder): the guest no longer counts as waiting, even if only some messages were sent. Undo brings them back. */
  api.waKitDone = function (req) {
    var me = auth(req); needMgr(me);
    var folder = { in: 'in', out: 'out', enq: 'enq' }[req.folder] || fail('bad_request');
    var refs = (Array.isArray(req.refs) ? req.refs : [req.ref]).map(function (r) { return String(r || '').slice(0, 40); }).filter(Boolean).slice(0, 100);
    if (!refs.length) fail('bad_request');
    refs.forEach(function (ref) {
      if (req.undo) db.all('wa').forEach(function (m) { if (m.ref === ref && m.kind === 'hand:done' + folder && m.status === 'Sent') db.set('wa', m, { status: 'Undone', info: m.info + ' · undone by ' + me.name }); });
      else db.add('wa', { id: id('W'), at: stamp(), sendAt: stamp(), to: '', name: '', kind: 'hand:done' + folder, ref: ref, status: 'Sent', info: stamp().slice(11, 16) + ' · ' + me.name });
    });
    return waKitList();
  };
  api.waKitSent = function (req) {
    var me = auth(req); needMgr(me);
    var kind = String(req.kind || '').replace(/[^a-z]/g, '').slice(0, 20), ref = String(req.ref || '').slice(0, 40);
    if (!kind || !ref) fail('bad_request');
    db.add('wa', { id: id('W'), at: stamp(), sendAt: stamp(), to: waPhone(req.phone || ''), name: text(req.name, 60), kind: 'hand:' + kind, ref: ref, status: 'Sent', info: stamp() + ' · ' + me.name + (req.edited ? ' (edited)' : '') });
    return waKitList();
  };
  api._waOn = function () { return { auto: waAutoOn(), bot: waBotOn() }; }
  /* Owner / Manager: automatic WhatsApp messages on or paused (Settings) */
  api.waAuto = function (req) {
    var me = auth(req); needApprover(me);
    if (req.on != null) cfgSet('waAuto', req.on ? 'on' : 'off');
    if (req.bot != null) cfgSet('waBot', req.bot ? 'on' : 'off');
    var waiting = db.all('wa').filter(function (m) { return m.status === 'Waiting'; }).length + db.all('bills').filter(function (b) { return b.wa === 'Waiting'; }).length;
    return { on: waAutoOn(), bot: waBotOn(), waiting: waiting, sentToday: waSentToday('').all, dayMax: DESK_WA_DAY_MAX };
  };
  /* internal: reception replied from the phone → the chat is seen */
  api.waSeen = function (req) {
    if (!req._internal) fail('unknown_action');
    var c = find('wachats', 'phone', waPhone(req.phone)); if (!c) return {};
    db.add('wamsgs', { at: stamp(), phone: c.phone, dir: 'Reception (phone)', text: text(req.text, 500), file: '', type: 'reply', wamid: '' });
    db.set('wachats', c, { unread: 0, readBy: 'Reply from phone', readAt: stamp(), last: stamp(), lastText: '↩ ' + (text(req.text, 120) || 'Reply sent') });
    return {};
  };
  function hoursAgo(h) { var d = new Date(ist().getTime() - h * 3600e3); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
  /* WhatsApp lets us write freely only within 24 hours of the guest's last message */
  function waOpen(c) { var t = String(c.lastIn || ''); return !!t && t >= hoursAgo(23.5); }
  /* internal: a message we sent (assistant / automatic) — keeps the conversation complete */
  api.waOut = function (req) {
    if (!req._internal) fail('unknown_action');
    var c = find('wachats', 'phone', waPhone(req.phone)) || waEnsureChat(req.phone, req.name); if (!c) return {};
    db.add('wamsgs', { at: stamp(), phone: c.phone, dir: text(req.dir, 40) || 'Assistant', text: text(req.text, 500), file: '', type: 'out', wamid: '' });
    db.set('wachats', c, { last: stamp(), lastText: '↩ ' + text(req.text, 120) });
    return {};
  };
  /* front desk writes to the guest from the staff app (goes out from +91 75011 01137 and shows in the phone's WhatsApp too) */
  api.waSend = function (req) {
    var me = auth(req); needMgr(me);
    if (!hooks.waReply) fail('wa_not_connected');
    var c = find('wachats', 'phone', waPhone(req.phone)) || fail('not_found');
    var msg = String(req.text == null ? '' : req.text).replace(/\r/g, '').trim().slice(0, 3000), photo = req.photo ? String(req.photo) : '';
    if (!msg && !photo) fail('message_required');
    if (!waOpen(c)) fail('wa_window_closed');
    try { hooks.waReply(c.phone, msg, photo); } catch (e) { throw new Error(/^[a-z_]+$/.test(String(e && e.message)) ? e.message : 'wa_send_failed'); }
    var at = stamp();
    db.add('wamsgs', { at: at, phone: c.phone, dir: 'Reception · ' + me.name, text: msg || '📷 Photo', file: '', type: photo ? 'image-out' : 'reply', wamid: '' });
    db.set('wachats', c, { last: at, lastText: '↩ ' + (photo ? '📷 ' : '') + msg.slice(0, 110), unread: 0, readBy: me.name, readAt: at });
    return { ok: true };
  };
  function waLists(c) {
    var ph = String(c.phone), t = today(), out = [];
    var stay = db.all('stays').filter(function (x) { return String(x.phone) === ph && x.status === 'In house'; })[0];
    var bk = waOpenBooking(ph), paid = bk && bk.status === 'Confirmed' && Number(bk.advancePaid || 0) > 0;
    if (stay) out.push('in');
    else if (paid || (c.proof && bk)) out.push('paid');
    else out.push('new');
    if (memberOf(ph)) out.push('member');
    return { lists: out, stay: stay ? { id: stay.id, room: stay.room } : null, booking: bk ? { id: bk.id, status: bk.status, checkin: bk.checkin, checkout: bk.checkout, advancePaid: bk.advancePaid, advanceDue: bk.advanceDue } : null };
  }
  api.waChats = function (req) {
    var me = auth(req); needMgr(me);
    var since = addDays(today(), -60);
    var list = db.all('wachats').filter(function (c) { return String(c.last).slice(0, 10) >= since || Number(c.unread) > 0 || c.important; }).map(function (c) {
      var l = waLists(c);
      return { phone: c.phone, name: c.name, last: c.last, lastText: c.lastText, unread: Number(c.unread) || 0, important: c.important || '', proof: !!c.proof, optout: !!c.optout,
        lists: l.lists, stay: l.stay, booking: l.booking };
    }).sort(function (a, b) { return (b.important ? 1 : 0) - (a.important ? 1 : 0) || (b.unread > 0) - (a.unread > 0) || (a.last < b.last ? 1 : -1); });
    return { chats: list };
  };
  api.waChat = function (req) {
    var me = auth(req); needMgr(me);
    var c = find('wachats', 'phone', waPhone(req.phone)) || fail('not_found');
    var msgs = db.all('wamsgs').filter(function (m) { return String(m.phone) === String(c.phone); }).slice(-60).map(function (m) { return { at: m.at, dir: m.dir, text: m.text, file: m.file, type: m.type }; });
    if (Number(c.unread)) db.set('wachats', c, { unread: 0, readBy: me.name, readAt: stamp() });
    var l = waLists(c), mem = memberOf(c.phone);
    var o = { phone: c.phone, name: c.name, canReply: waOpen(c) && !!hooks.waReply, connected: !!hooks.waReply, lastIn: c.lastIn || '', important: c.important || '', lists: l.lists, stay: l.stay, booking: l.booking, msgs: msgs,
      member: mem ? { tier: mem.tier, name: mem.name } : null, proof: c.proof ? { file: c.proof, type: c.proofType, at: c.proofAt } : null };
    if (c.proof && req.photo !== false && hooks.getPhoto && /image/.test(c.proofType || 'image')) { try { o.proof.data = hooks.getPhoto(c.proof); } catch (e) {} }
    return { chat: o };
  };
  api.waPhoto = function (req) {
    var me = auth(req); needMgr(me);
    if (!hooks.getPhoto) fail('photos_unavailable');
    var f = text(req.file, 120), ok = db.all('wamsgs').some(function (m) { return m.file === f; }); if (!ok) fail('not_found');
    return { data: hooks.getPhoto(f) };
  };
  /* reception checked the screenshot / dealt with it */
  api.waDone = function (req) {
    var me = auth(req); needMgr(me);
    var c = find('wachats', 'phone', waPhone(req.phone)) || fail('not_found');
    db.set('wachats', c, { important: '', unread: 0, readBy: me.name, readAt: stamp() });
    return {};
  };
  api.waMark = function (req) { // flag a chat as important / unread again (also used by the WhatsApp assistant)
    if (!req._internal) needMgr(auth(req));
    var c = find('wachats', 'phone', waPhone(req.phone)) || fail('not_found');
    var p = {}; if (req.important) p.important = text(req.important, 120); if (req.unread) p.unread = Math.max(1, Number(c.unread) || 0);
    db.set('wachats', c, p);
    return {};
  };

  /* Internal only (WhatsApp bot): how many rooms of each type are free for every night from `checkin` to `checkout`.
     Counts in-house stays and confirmed bookings (assigned rooms, plus confirmed bookings still waiting for a room number). No guest data leaves. */
  api.availability = function (req) {
    if (!req._internal) fail('unknown_action');
    var ci = String(req.checkin), co = String(req.checkout);
    if (!isYmd(ci) || !isYmd(co) || dayNum(co) <= dayNum(ci)) fail('bad_dates');
    var types = {};
    db.all('rooms').forEach(function (r) {
      var t = r.type || 'Deluxe Double';
      if (!types[t]) types[t] = { type: t, beds: r.beds || '', total: 0, free: 0, rate: rateNow(t, ci), rates: [] };
      types[t].total++;
      if (!roomClash(r.room, ci, co)) types[t].free++;
    });
    // confirmed bookings with no room number yet still hold a room of their type
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Confirmed' || roomList(b.rooms).length || !overlaps(b.checkin, b.checkout, ci, co)) return;
      var t = types[b.roomType] ? b.roomType : null;
      var n = Math.max(1, Number(b.roomsNeeded || 1));
      if (t) types[t].free = Math.max(0, types[t].free - n);
      else Object.keys(types).forEach(function (k) { while (n > 0 && types[k].free > 0) { types[k].free--; n--; } });
    });
    Object.keys(types).forEach(function (k) {
      var t = types[k], d = ci; t.rates = [];
      for (var i = 0; i < nightsBetween(ci, co) && i < 60; i++) { t.rates.push(rateNow(k, d)); d = addDays(d, 1); }
    });
    return { checkin: ci, checkout: co, nights: nightsBetween(ci, co), types: Object.keys(types).map(function (k) { return types[k]; }) };
  };

  /* Public (website calendar, no login): for each night from today, whether each room type is
     'free', 'few' (2 or fewer rooms left) or 'full'. Only these words leave, and the true number left when it is 3 or fewer; no guest data. */
  /* What the website calendar shows for a date, chosen by the front desk (Calendar → tap a date → "On the website").
     Kept per date and room type ('*' = every type). Values: full (Sold out), few (Almost full), busy (High demand), fill (Popular night), open (Available).
     No choice = automatic (real bookings). Past dates are dropped by themselves. */
  var SITE_SHOW = { full: 1, few: 1, busy: 1, fill: 1, open: 1 };
  function siteShowGet() { var m = {}; try { m = JSON.parse(cfgGet('siteShow') || '{}') || {}; } catch (e) { m = {}; } return m; }
  function siteShowFrom(m, from, to) { var o = {}; Object.keys(m).forEach(function (d) { if (d >= from && d < to) o[d] = m[d]; }); return o; }
  api.siteShow = function (req) {
    var me = auth(req); needMgr(me);
    var d = String(req.day || ''); if (!isYmd(d) || d < today()) fail('bad_dates');
    var types = {}; db.all('rooms').forEach(function (r) { types[r.type || 'Deluxe Double'] = 1; });
    var t = String(req.type || '*'); if (t !== '*' && !types[t]) fail('bad_room_type');
    var v = String(req.show || 'auto'); if (v !== 'auto' && !SITE_SHOW[v]) fail('bad_value');
    var m = siteShowGet(), t0 = today();
    Object.keys(m).forEach(function (k) { if (k < t0) delete m[k]; });
    var row = m[d] || {};
    if (t === '*') row = v === 'auto' ? {} : { '*': v };
    else { if (row['*']) { var all = row['*']; row = {}; Object.keys(types).forEach(function (k) { row[k] = all; }); } if (v === 'auto') delete row[t]; else row[t] = v; }
    if (Object.keys(row).length) m[d] = row; else delete m[d];
    cfgSet('siteShow', JSON.stringify(m));
    return { day: d, show: m[d] || {}, by: me.name };
  };
  /* ---- Website visitors (admin page). Nothing personal is kept: a random number for the browser, the pages, the time spent.
     No name, no phone, no IP address. Visits older than 35 days are folded into one line per day. ---- */
  var VISIT_KEEP = 35, VISIT_MAX_DAY = 6000, VISIT_EV = ['wa', 'call', 'book', 'join', 'avail'];
  function vjson(v, d) { try { var o = JSON.parse(v || ''); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } }
  function vpath(p) { p = String(p || '/').split(/[?#]/)[0].toLowerCase().replace(/index\.html$/, '').replace(/\.html$/, ''); return /^\/[a-z0-9\-\/]{0,50}$/.test(p) ? p : '/'; }
  function vday(list) { // one line for a day, from its visits
    var o = { visits: list.length, visitors: 0, fresh: 0, pages: 0, secs: 0, mobile: 0, p: {}, r: {}, h: [], e: {} }, seen = {}, i;
    for (i = 0; i < 24; i++) o.h.push(0);
    list.forEach(function (v) {
      if (!seen[v.vid]) { seen[v.vid] = 1; o.visitors++; if (yes(v.isNew)) o.fresh++; }
      o.pages += Number(v.pages) || 0; o.secs += Number(v.secs) || 0; if (v.dev === 'mobile') o.mobile++;
      vjson(v.paths, []).forEach(function (x) { o.p[x] = (o.p[x] || 0) + 1; });
      var r = v.ref || 'Direct'; o.r[r] = (o.r[r] || 0) + 1;
      var hh = Number(String(v.at).slice(11, 13)); if (hh >= 0 && hh < 24) o.h[hh]++;
      var e = vjson(v.ev, {}); Object.keys(e).forEach(function (k) { o.e[k] = (o.e[k] || 0) + Number(e[k]); });
    });
    return o;
  }
  function visitRoll() {
    var t = today(); if (cfgGet('visitRoll') === t) return; cfgSet('visitRoll', t);
    if (!db.del) return;
    var cut = addDays(t, -VISIT_KEEP), old = {}, all = db.all('visits').slice();
    all.forEach(function (v) { if (String(v.day) < cut) (old[v.day] = old[v.day] || []).push(v); });
    Object.keys(old).forEach(function (d) {
      var o = vday(old[d]);
      if (!find('visitdays', 'date', d)) db.add('visitdays', { date: d, visits: o.visits, visitors: o.visitors, fresh: o.fresh, pages: o.pages, secs: o.secs, mobile: o.mobile, data: JSON.stringify({ p: o.p, r: o.r, h: o.h, e: o.e }) });
      old[d].forEach(function (v) { db.del('visits', v); });
    });
  }
  api.siteHit = function (req) {
    var sid = String(req.sid || ''), vid = String(req.vid || '');
    if (!/^[a-z0-9]{10,24}$/.test(sid) || !/^[a-z0-9]{10,24}$/.test(vid)) return {};
    var t = today(), all = db.all('visits'), v = null, n = 0, i;
    for (i = all.length - 1; i >= 0 && String(all[i].day) >= t; i--) { n++; if (all[i].id === sid) { v = all[i]; break; } }
    var path = vpath(req.path), secs = Math.max(0, Math.min(4 * 3600, Math.round(Number(req.secs) || 0))), ev = VISIT_EV.indexOf(req.ev) >= 0 ? req.ev : '';
    function who() { var mt = String(req.mt || ''); if (!/^[A-Za-z0-9_\-]{16,128}$/.test(mt) || !hooks.memberByToken) return ''; try { return String(hooks.memberByToken(mt) || '').replace(/\D/g, ''); } catch (e) { return ''; } }
    function dname() { return text(req.dn, 60).replace(/[^A-Za-z0-9 .·()\-]/g, ''); }
    function mvSave(vv, ph) { // the member's own visit list
      if (!ph) return; var mv = find('memvisits', 'id', vv.id);
      var row = { phone: ph, last: vv.last || stamp(), pages: Number(vv.pages) || 1, secs: Number(vv.secs) || 0, paths: vv.paths || '[]' };
      if (mv) db.set('memvisits', mv, row);
      else { row.id = vv.id; row.day = vv.day; row.at = vv.at; row.where = String(vv.entry || '').indexOf('/app') === 0 ? 'Member app' : 'Website'; row.dev = vv.dev; row.dn = vv.dn || ''; row.ref = vv.ref || ''; db.add('memvisits', row); }
    }
    if (!v) {
      for (i = all.length - 1; i >= 0 && i > all.length - 400 && !v; i--) if (all[i].id === sid) v = all[i]; // a visit that runs past midnight
    }
    if (!v) {
      if (n >= VISIT_MAX_DAY) return {};
      visitRoll();
      var ref = String(req.ref || '').toLowerCase().replace(/^www\./, ''); if (!/^[a-z0-9.\-]{3,60}$/.test(ref) || /nikadiguesthouse\.com$/.test(ref)) ref = '';
      var e0 = {}; if (ev) e0[ev] = 1;
      db.add('visits', { id: sid, day: t, at: stamp(), last: stamp(), vid: vid, isNew: req.first ? 'Yes' : '', pages: 1, secs: secs, entry: path, paths: JSON.stringify([path]), ref: ref,
        dev: ['mobile', 'tablet', 'desktop'].indexOf(req.dev) >= 0 ? req.dev : 'desktop', tz: /^[A-Za-z_\/\-+0-9]{3,40}$/.test(String(req.tz || '')) ? String(req.tz) : '', lang: text(req.lang, 8).replace(/[^A-Za-z\-]/g, ''),
        member: req.member ? 'Yes' : '', ev: JSON.stringify(e0), dn: dname() });
      if (req.member) { var ph0 = who(), nv = ph0 ? find('visits', 'id', sid) : null; if (nv) { db.set('visits', nv, { mphone: ph0 }); nv.mphone = ph0; mvSave(nv, ph0); } }
      return {};
    }
    var patch = { last: stamp() };
    if (secs > Number(v.secs || 0)) patch.secs = secs;
    if (req.member && !yes(v.member)) patch.member = 'Yes';
    if (req.member && !v.mphone) { var ph1 = who(); if (ph1) patch.mphone = ph1; }
    if (req.page) { var ps = vjson(v.paths, []); if (ps.length < 40) { ps.push(path); patch.paths = JSON.stringify(ps); } patch.pages = (Number(v.pages) || 0) + 1; }
    if (ev) { var e1 = vjson(v.ev, {}); e1[ev] = Math.min(50, (e1[ev] || 0) + 1); patch.ev = JSON.stringify(e1); }
    db.set('visits', v, patch);
    var mp = patch.mphone || v.mphone; if (mp) { var cur = {}; Object.keys(v).forEach(function (k) { cur[k] = v[k]; }); Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; }); mvSave(cur, String(mp)); }
    return {};
  };
  /* Admin page, history and detail screens (Owner and Manager only):
       days    every day since counting began
       day     one day: each visit with the pages it opened, in order (kept 35 days; older days have totals only)
       range   pages, sources, hours and taps added up over a period
       member  one member: points history, bookings and stays
       bookings  the bookings made in one month */
  /* ---- Accounts for the CA (GST filing): everything in a period, owner only. Reads the live records and the archive, so old months are complete too.
       The page works out the GST from each invoice exactly as the printed bill does. ---- */
  api.caReport = function (req) {
    var me = auth(req); needArea(me, 'reports');
    var from = String(req.from || ''), to = String(req.to || '');
    if (!isYmd(from) || !isYmd(to) || from > to) fail('bad_date');
    if (dayNum(to) - dayNum(from) > 1100) fail('too_long');
    var hi = addDays(to, 1);
    function inR(v) { v = String(v || '').slice(0, 10); return v >= from && v <= to; }
    function rowsOf(t, field, key) {
      var seen = {}, out = [];
      db.all(t).forEach(function (x) { if (inR(x[field])) { seen[x[key]] = 1; out.push(x); } });
      if (db.oldRows) db.oldRows(t, field, from, hi).forEach(function (x) { if (!seen[x[key]] && inR(x[field])) { seen[x[key]] = 1; out.push(x); } });
      return out.sort(function (a, b) { return String(a[field]) < String(b[field]) ? -1 : 1; });
    }
    function js(v) { try { return JSON.parse(v || '') || null; } catch (e) { return null; } }
    var stayOf = {}; db.all('stays').forEach(function (x) { stayOf[x.id] = x; });
    return { from: from, to: to, made: stamp(), by: me.name,
      bills: rowsOf('bills', 'at', 'id').filter(function (b) { return !/^Cancelled/.test(String(b.status || '')); }).map(function (b) { return { no: b.no, at: b.at, guest: b.guest, room: b.room, total: Number(b.total) || 0, d: js(b.data) }; }),
      ownBills: rowsOf('ownbills', 'at', 'id').filter(function (b) { return !yes(b.removed); }).map(function (b) { return { no: b.no, at: b.at, guest: b.guest, total: Number(b.total) || 0, d: js(b.data) }; }),
      payments: rowsOf('payments', 'at', 'id').filter(function (x) { return !yes(x.voided); }).map(function (x) { var st = stayOf[x.stay];
        return { at: x.at, amount: Number(x.amount) || 0, method: x.method || '', ref: x.ref || '', note: x.note || '', room: x.room, guest: st ? st.guest : '', booking: x.booking || '' }; }),
      expenses: rowsOf('expenses', 'date', 'id').filter(function (x) { return !yes(x.removed); }).map(function (x) { return { date: x.date, group: x.group || '', category: x.category || '', item: x.item || '', qty: x.qty, amount: Number(x.amount) || 0, method: x.method || '', ref: x.ref || '', shop: x.shop || '', note: x.note || '', hasBill: !!x.photos, id: x.id, photos: String(x.photos || '').split(',').filter(Boolean).length,
        gstin: x.gstin || '', billNo: x.billNo || '', taxable: Number(x.taxable) || 0, cgst: Number(x.cgst) || 0, sgst: Number(x.sgst) || 0, igst: Number(x.igst) || 0, gstBy: x.gstBy || '' }; }),
      commissions: rowsOf('commissions', 'date', 'id').filter(function (x) { return !yes(x.removed); }).map(function (x) { return { date: x.date, name: x.name || '', type: x.type || '', phone: x.phone || '', vehicle: x.vehicle || '', guest: x.guest || '', room: x.room || '', amount: Number(x.amount) || 0, method: x.method || '', ref: x.ref || '', note: x.note || '' }; }),
      laundry: db.all('laundry').filter(function (x) { return Number(x.total) > 0 && inR(x.outAt || x.at); }).map(function (x) { return { date: String(x.outAt || x.at).slice(0, 10), total: Number(x.total) || 0, paid: yes(x.paid), note: x.note || '' }; }),
      kept: db.all('bookings').filter(function (b) { return (b.status === 'No-show' || (b.status === 'Cancelled' && b.closeKind !== 'house')) && Number(b.advancePaid || 0) - Number(b.refunded || 0) > 0 && inR(b.closedAt); })
        .map(function (b) { return { date: String(b.closedAt).slice(0, 10), id: b.id, guest: b.guest, status: b.status, advance: Number(b.advancePaid) || 0, refunded: Number(b.refunded) || 0, kept: Number(b.advancePaid || 0) - Number(b.refunded || 0), checkin: b.checkin }; }) };
  };

  /* Full backup for the owner: every record the system holds, as one file. Logins are left out (PINs, sessions, password hashes, keys);
     photos and PDFs are not in it either, they live in Google Drive. */
  /* the director's stamp and signature, placed on the CA files. Kept on the server and given only to the owner after login; never in the public code or the backup. */
  api.caSignGet = function (req) { var me = auth(req); needOwner(me); return { stamp: cfgGet('caSignStamp'), sign: cfgGet('caSignImage'), both: cfgGet('caSignBoth'), gh: cfgGet('caSignGh'), cin: cfgGet('caSignCin'), addr: cfgGet('caSignAddr') }; };
  api.caSignSave = function (req) {
    var me = auth(req); needOwner(me);
    var d = String(req.data || '');
    if (req.which === 'addr') { d = text(d.replace(/\s+/g, ' '), 200); cfgSet('caSignAddr', d); return { saved: true, addr: d }; }
    if (req.which === 'cin') { d = d.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (d && !/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(d)) fail('bad_cin'); cfgSet('caSignCin', d); return { saved: true, cin: d }; }
    var which = req.which === 'stamp' ? 'caSignStamp' : req.which === 'sign' ? 'caSignImage' : req.which === 'both' ? 'caSignBoth' : req.which === 'gh' ? 'caSignGh' : ''; if (!which) fail('bad_request');
    if (d && (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(d) || d.length > 400000)) fail('bad_image');
    cfgSet(which, d);
    return { saved: true };
  };
  /* ---------- Employees (owner only) ----------
     Employee ID: NPPL-NGH-001, 002, … in order of adding. A number is never given again, even after a profile is deleted. */
  var EMP_PREFIX = 'NPPL-NGH-';
  var EMP_DOCS = { photo: ['Photo', 1], aadhaarF: ['Aadhaar card (front)', 1], aadhaarB: ['Aadhaar card (back)', 1], pan: ['PAN card', 1], voter: ['Voter card', 1],
    bank: ['Bank passbook or cheque', 1], paysign: ['Payslip signature', 0], payslip: ['Signed payslip', 0], cv: ['CV', 0], work: ['Work history papers', 0], other: ['Other document', 0] };
  var EMP_TEXT = { name: 80, job: 60, gender: 10, blood: 6, father: 80, email: 80, address: 300, emName: 80, emRel: 30, salaryNote: 120, accName: 80, bank: 80, branch: 80, upi: 60, prevWork: 2000, notes: 1000 };
  function empNext() { var n = 0; db.all('employees').forEach(function (e) { var m = /(\d+)$/.exec(String(e.id)); if (m && String(e.id).indexOf(EMP_PREFIX) === 0) n = Math.max(n, +m[1]); }); return EMP_PREFIX + String(n + 1).padStart(3, '0'); }
  function empMask(v, keep) { v = String(v || ''); return v ? (v.length > keep ? '•••• ' + v.slice(-keep) : v) : ''; }
  function empDocs(empId) { return db.all('empdocs').filter(function (d) { return d.emp === empId && !d.removed; }).map(function (d) { return { id: d.id, kind: d.kind, label: d.label, at: d.at }; }); }
  function empView(e, full) {
    var o = { id: e.id, name: e.name, job: e.job, director: yes(e.director), status: e.status || 'Active', joined: e.joined, left: e.left, phone: e.phone, salary: Number(e.salary || 0), salaryNote: e.salaryNote,
      blood: e.blood, emName: e.emName, emRel: e.emRel, emPhone: e.emPhone, docs: empDocs(e.id), photo: (db.all('empdocs').filter(function (d) { return d.emp === e.id && d.kind === 'photo' && !d.removed; })[0] || {}).id || '',
      aadhaar: empMask(e.aadhaar, 4), pan: empMask(e.pan, 4), accNo: empMask(e.accNo, 4), bank: e.bank, ifsc: e.ifsc, web: !!find('webteam', 'id', e.id), webOk: empWebOk(e) };
    if (full) Object.keys(EMP_TEXT).concat(['dob', 'aadhaar', 'pan', 'voter', 'uan', 'esic', 'accNo', 'ifsc', 'upi', 'edited', 'added', 'by']).forEach(function (k) { o[k] = e[k] == null ? '' : e[k]; });
    return o;
  }
  function empGet(id) { var e = find('employees', 'id', id); if (!e || e.removed) fail('not_found'); return e; }
  api.employees = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var list = db.all('employees').filter(function (e) { return !e.removed; }).map(function (e) { return empView(e); })
      .sort(function (a, b) { return (a.status === 'Left') - (b.status === 'Left') || (a.id < b.id ? -1 : 1); });
    return { list: list, next: empNext(), kinds: Object.keys(EMP_DOCS).map(function (k) { return { kind: k, label: EMP_DOCS[k][0], one: !!EMP_DOCS[k][1] }; }) };
  };
  api.employee = function (req) { var me = auth(req); needArea(me, 'employees'); return { employee: empView(empGet(req.id), true) }; };
  api.employeeSave = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var old = req.original ? empGet(req.original) : null, p = {};
    Object.keys(EMP_TEXT).forEach(function (k) { p[k] = text(req[k], EMP_TEXT[k]); });
    if (!p.name) fail('name_required');
    p.director = req.director ? 'Yes' : 'No'; p.status = req.status === 'Left' ? 'Left' : 'Active';
    ['joined', 'left', 'dob'].forEach(function (k) { p[k] = isYmd(req[k]) ? req[k] : ''; });
    if (p.status === 'Left' && !p.left) p.left = today();
    if (p.status === 'Active') p.left = '';
    p.phone = req.phone ? phoneOk(req.phone) : ''; p.emPhone = req.emPhone ? phoneOk(req.emPhone) : '';
    var sal = req.salary === '' || req.salary == null ? 0 : money(req.salary); if (isNaN(sal)) fail('invalid_amount'); p.salary = sal;
    var digits = function (v, n) { return String(v || '').replace(/\D/g, '').slice(0, n); };
    p.aadhaar = digits(req.aadhaar, 12); if (p.aadhaar && p.aadhaar.length !== 12) fail('bad_aadhaar');
    p.pan = String(req.pan || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (p.pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(p.pan)) fail('bad_pan');
    p.ifsc = String(req.ifsc || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (p.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(p.ifsc)) fail('bad_ifsc');
    p.accNo = String(req.accNo || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 20); if (p.accNo && p.accNo.length < 6) fail('bad_account');
    p.voter = String(req.voter || '').toUpperCase().replace(/[^A-Z0-9\/]/g, '').slice(0, 20); p.uan = digits(req.uan, 12); p.esic = digits(req.esic, 17);
    var want = String(req.id || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    if (old) {
      if (want && want !== old.id) { /* the owner may correct an ID, for example before the cards are printed */
        if (find('employees', 'id', want)) fail('id_taken');
        db.all('empdocs').forEach(function (d) { if (d.emp === old.id) db.set('empdocs', d, { emp: want }); });
        var wt = find('webteam', 'id', old.id); if (wt) db.set('webteam', wt, { id: want });
        p.id = want;
      }
      p.edited = stamp() + ' · ' + me.name; db.set('employees', old, p); empWebSync(old); return { employee: empView(old, true) };
    }
    var newId = want || empNext(); if (find('employees', 'id', newId)) fail('id_taken');
    var row = db.add('employees', Object.assign({ id: newId, added: stamp(), by: me.name, edited: '', removed: '' }, p));
    return { employee: empView(row, true) };
  };
  api.employeeRemove = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var e = empGet(req.id);
    db.all('empdocs').forEach(function (d) { if (d.emp === e.id && !d.removed) { db.set('empdocs', d, { removed: stamp() + ' · ' + me.name }); if (hooks.trashFile) try { hooks.trashFile(d.file); } catch (x) {} } });
    db.set('employees', e, { removed: stamp() + ' · ' + me.name });
    var wt = find('webteam', 'id', e.id); if (wt) db.del('webteam', wt);
    return { removed: e.id };
  };
  /* Website "Our team": the owner switches a person on with their permission. Only the photo (small copy),
     name, job and Employee ID go public. Directors are never shown; only managers, reception and housekeeping. */
  var EMP_WEB_JOBS = /manager|reception|front ?(desk|office)|house ?keep|room ?attendant/i;
  function empWebOk(e) { return !yes(e.director) && (e.status || 'Active') !== 'Left' && EMP_WEB_JOBS.test(String(e.job || '')); }
  function empWebSync(e) {
    var wt = find('webteam', 'id', e.id); if (!wt) return;
    if (!empWebOk(e)) db.del('webteam', wt); else if (wt.name !== e.name || wt.job !== e.job) db.set('webteam', wt, { name: e.name, job: e.job });
  }
  /* order on the website (owner, 28 Nov): senior managers, managers, then reception, then housekeeping; inside that, these people first in this order */
  var EMP_WEB_ORDER = ['debarun', 'sujit', 'khokon', 'sourav'];
  function empWebRank(t) { var j = String(t.job || ''); return /senior\s*manager/i.test(j) ? 0 : /manager/i.test(j) ? 1 : /reception|front ?(desk|office)/i.test(j) ? 2 : 3; }
  function empWebName(t) { var n = String(t.name || '').toLowerCase(); for (var i = 0; i < EMP_WEB_ORDER.length; i++) if (n.indexOf(EMP_WEB_ORDER[i]) === 0 || n.indexOf(' ' + EMP_WEB_ORDER[i]) >= 0) return i; return EMP_WEB_ORDER.length; }
  api.empWebSet = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var e = empGet(req.id), wt = find('webteam', 'id', e.id);
    if (!req.on) { if (wt) db.del('webteam', wt); return { web: false }; }
    if (yes(e.director)) fail('director_not_shown');
    if (!empWebOk(e)) fail('job_not_shown');
    var ph = String(req.photo || '');
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(ph) || ph.length > 45000) fail('bad_photo');
    var p = { name: e.name, job: e.job, photo: ph, at: stamp(), by: me.name };
    if (wt) db.set('webteam', wt, p); else db.add('webteam', Object.assign({ id: e.id }, p));
    return { web: true };
  };
  /* Public (no login): the website's team wall. */
  api.siteTeam = function () {
    var list = db.all('webteam').filter(function (t) { var e = find('employees', 'id', t.id); return e && !e.removed && empWebOk(e); })
      .sort(function (a, b) { return empWebRank(a) - empWebRank(b) || empWebName(a) - empWebName(b) || (a.id < b.id ? -1 : 1); })
      .map(function (t) { return { id: t.id, name: t.name, job: t.job, photo: t.photo }; });
    return { team: list };
  };
  api.empDocSave = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var e = empGet(req.emp), kind = EMP_DOCS[req.kind] ? req.kind : fail('bad_kind');
    if (!hooks.savePhoto) fail('photos_unavailable');
    var data = String(req.data || '').replace(/^data:image\/\w+;base64,/, '');
    if (!/^[A-Za-z0-9+\/=]+$/.test(data) || data.length > 4000000) fail('bad_photo');
    var label = EMP_DOCS[kind][0] + (req.page ? ' page ' + Math.round(Number(req.page)) : '') + (req.label ? ' · ' + text(req.label, 60) : '');
    var file = hooks.savePhoto(data, e.id + ' · ' + label.replace(/[^\w .()·-]+/g, ' ') + '.jpg', e.id + ' ' + String(e.name).replace(/[^\w .-]+/g, ''), 'Nikadi Staff Records');
    if (EMP_DOCS[kind][1]) db.all('empdocs').forEach(function (d) { if (d.emp === e.id && d.kind === kind && !d.removed) { db.set('empdocs', d, { removed: 'Replaced ' + stamp() + ' · ' + me.name }); if (hooks.trashFile) try { hooks.trashFile(d.file); } catch (x) {} } });
    var row = db.add('empdocs', { id: id('D'), emp: e.id, kind: kind, label: label, file: file, at: stamp(), by: me.name, removed: '' });
    return { doc: { id: row.id, kind: kind, label: label, at: row.at }, docs: empDocs(e.id) };
  };
  api.empDocGet = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var d = find('empdocs', 'id', req.id); if (!d || d.removed) fail('not_found');
    if (!hooks.getPhoto) fail('photos_unavailable');
    return { id: d.id, data: hooks.getPhoto(d.file) };
  };
  api.empDocRemove = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var d = find('empdocs', 'id', req.id); if (!d || d.removed) fail('not_found');
    db.set('empdocs', d, { removed: stamp() + ' · ' + me.name }); if (hooks.trashFile) try { hooks.trashFile(d.file); } catch (x) {}
    return { docs: empDocs(d.emp) };
  };
  /* ---------- Salaries and payslips (owner only) ----------
     One row per person per month. Pay is worked out on the server: monthly rate × paid days ÷ days in the month, plus extra earnings,
     minus deductions. A month is "final" once the owner finalises it: payslip numbers are given then and the rows are locked. */
  function ptWB(month, gross) { /* West Bengal profession tax per month (new slabs from October 2026) */
    var g = Number(gross) || 0;
    if (month >= '2026-10') return g <= 20000 ? 0 : g <= 30000 ? 100 : g <= 50000 ? 140 : g <= 100000 ? 170 : 208;
    return g <= 10000 ? 0 : g <= 15000 ? 110 : g <= 25000 ? 130 : g <= 40000 ? 150 : 200;
  }
  function monthDays(m) { var p = m.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  function payCalc(r, month) {
    var days = monthDays(month), lop = Math.max(0, Math.min(days, Number(r.lop) || 0)), paidDays = days - lop;
    var basic = Math.round((Number(r.rate) || 0) * paidDays / days), extra = Math.max(0, Math.round(Number(r.extra) || 0)), gross = basic + extra;
    var pt = r.ptAuto === false ? Math.max(0, Math.round(Number(r.pt) || 0)) : ptWB(month, gross);
    var d = { pt: pt, pf: Math.max(0, Math.round(Number(r.pf) || 0)), esi: Math.max(0, Math.round(Number(r.esi) || 0)), tds: Math.max(0, Math.round(Number(r.tds) || 0)), adv: Math.max(0, Math.round(Number(r.adv) || 0)), otherDed: Math.max(0, Math.round(Number(r.otherDed) || 0)) };
    var ded = d.pt + d.pf + d.esi + d.tds + d.adv + d.otherDed;
    return Object.assign({ days: days, lop: lop, paidDays: paidDays, basic: basic, extra: extra, gross: gross, ded: ded, net: gross - ded, ptAuto: r.ptAuto !== false }, d);
  }
  function payRows(month) { return db.all('payroll').filter(function (r) { return r.month === month && !r.removed; }); }
  function payView(r) { var o = {}; DESK_SCHEMA.payroll.cols.forEach(function (c) { o[c[0]] = r[c[0]] == null ? '' : r[c[0]]; }); ['rate', 'lop', 'days', 'paidDays', 'basic', 'extra', 'gross', 'pt', 'pf', 'esi', 'tds', 'adv', 'otherDed', 'ded', 'net'].forEach(function (k) { o[k] = Number(o[k]) || 0; }); o.ptAuto = o.ptAuto !== 'No'; return o; }
  api.payrollMonth = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var month = /^\d{4}-\d{2}$/.test(req.month || '') ? req.month : today().slice(0, 7), first = month + '-01', last = month + '-' + String(monthDays(month)).padStart(2, '0');
    var have = {}; payRows(month).forEach(function (r) { have[r.emp] = r; });
    var rows = db.all('employees').filter(function (e) { return !e.removed && (have[e.id] || ((!e.joined || e.joined <= last) && (!e.left || e.left >= first) && (e.status !== 'Left' || (e.left && e.left >= first)))); })
      .sort(function (a, b) { return a.id < b.id ? -1 : 1; }).map(function (e) {
        if (have[e.id]) return Object.assign(payView(have[e.id]), { saved: true });
        var c = payCalc({ rate: Number(e.salary) || 0 }, month);
        return Object.assign({ id: month + '|' + e.id, month: month, emp: e.id, name: e.name, job: yes(e.director) ? 'Director' : e.job, rate: Number(e.salary) || 0, extraNote: '', otherNote: '', mode: e.accNo ? 'Bank transfer' : 'Cash', paidOn: '', ref: '', slipNo: '', status: 'Draft', saved: false }, c);
      });
    var fin = rows.length && rows.every(function (r) { return r.status === 'Final'; });
    return { month: month, rows: rows, final: !!fin, days: monthDays(month), ptNote: month >= '2026-10' ? 'West Bengal profession tax, slabs from October 2026: nil up to ₹20,000; ₹100 up to ₹30,000; ₹140 up to ₹50,000; ₹170 up to ₹1,00,000; ₹208 above.' : 'West Bengal profession tax, slabs before October 2026: nil up to ₹10,000; ₹110 up to ₹15,000; ₹130 up to ₹25,000; ₹150 up to ₹40,000; ₹200 above.' };
  };
  api.payrollSave = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var month = /^\d{4}-\d{2}$/.test(req.month || '') ? req.month : fail('bad_month'), list = Array.isArray(req.rows) ? req.rows : [];
    var have = {}; payRows(month).forEach(function (r) { have[r.emp] = r; });
    var finalise = !!req.finalise, n = 0;
    payRows(month).forEach(function (r) { var m = /(\d+)$/.exec(String(r.slipNo || '')); if (m) n = Math.max(n, +m[1]); });
    list.forEach(function (x) {
      var e = find('employees', 'id', x.emp); if (!e || e.removed) return;
      var old = have[e.id]; if (old && old.status === 'Final') return; /* a finalised payslip is never changed by a save; reopen it first */
      var c = payCalc({ rate: money(x.rate), lop: x.lop, extra: x.extra, pt: x.pt, ptAuto: x.ptAuto !== false, pf: x.pf, esi: x.esi, tds: x.tds, adv: x.adv, otherDed: x.otherDed }, month);
      if (isNaN(money(x.rate))) fail('invalid_amount');
      var p = Object.assign({ id: month + '|' + e.id, month: month, emp: e.id, name: e.name, job: yes(e.director) ? 'Director' : (e.job || ''), rate: money(x.rate), extraNote: text(x.extraNote, 80), otherNote: text(x.otherNote, 80),
        mode: ['Bank transfer', 'UPI', 'Cash', 'Cheque'].indexOf(x.mode) >= 0 ? x.mode : 'Bank transfer', paidOn: isYmd(x.paidOn) ? x.paidOn : '', ref: text(x.ref, 60), edited: stamp() + ' · ' + me.name }, c);
      p.ptAuto = c.ptAuto ? 'Yes' : 'No';
      if (finalise) { p.status = 'Final'; p.slipNo = (old && old.slipNo) || ('NPPL/SAL/' + month + '/' + String(++n).padStart(3, '0')); p.finalOn = stamp(); }
      else p.status = 'Draft';
      if (old) db.set('payroll', old, p); else db.add('payroll', Object.assign({ by: me.name, at: stamp(), removed: '', slipNo: '', finalOn: '' }, p));
    });
    return api.payrollMonth({ token: req.token, month: month });
  };
  /* the employee's acknowledgement: the printed payslip, signed in ink, photographed or scanned and uploaded.
     The signed copy is the payslip kept for that month; uploading again replaces it and the older photo goes to the Drive bin. */
  api.payslipSign = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var r = find('payroll', 'id', String(req.month) + '|' + String(req.emp)); if (!r || r.removed) fail('not_found'); if (r.status !== 'Final') fail('not_final');
    var old = r.copyDoc, res = api.empDocSave({ token: req.token, emp: r.emp, kind: 'payslip', data: req.data, label: 'Signed payslip ' + r.month + ' · ' + r.slipNo });
    db.set('payroll', r, { copyDoc: res.doc.id, signed: stamp() + ' · uploaded by ' + me.name });
    if (old && old !== res.doc.id) { var od = find('empdocs', 'id', old); if (od && !od.removed) { db.set('empdocs', od, { removed: stamp() + ' · replaced' }); if (hooks.trashFile) try { hooks.trashFile(od.file); } catch (x) {} } }
    return { signed: r.signed, copyDoc: r.copyDoc };
  };
  /* one person's pay, every month: for their profile */
  api.empPay = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var e = find('employees', 'id', req.id); if (!e || e.removed) fail('not_found');
    var rows = db.all('payroll').filter(function (r) { return r.emp === e.id && !r.removed; }).map(payView).sort(function (a, b) { return a.month < b.month ? 1 : -1; });
    return { emp: e.id, rows: rows };
  };
  api.payrollReopen = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var month = /^\d{4}-\d{2}$/.test(req.month || '') ? req.month : fail('bad_month');
    payRows(month).forEach(function (r) { if (!req.emp || r.emp === req.emp) db.set('payroll', r, { status: 'Draft', edited: stamp() + ' · ' + me.name + ' (reopened)' }); });
    return api.payrollMonth({ token: req.token, month: month });
  };
  /* everything a payslip needs about the person (full bank and ID details stay on the server; the slip shows the last 4 digits) */
  api.payslipData = function (req) {
    var me = auth(req); needArea(me, 'employees');
    var month = /^\d{4}-\d{2}$/.test(req.month || '') ? req.month : fail('bad_month');
    var rows = payRows(month).filter(function (r) { return r.status === 'Final' && (!req.emp || r.emp === req.emp); });
    if (!rows.length) fail('not_final');
    return { month: month, slips: rows.map(function (r) { var e = find('employees', 'id', r.emp) || {}, last4 = function (v) { v = String(v || ''); return v ? 'XXXX' + v.slice(-4) : ''; };
      return Object.assign(payView(r), { father: e.father || '', joined: e.joined || '', bank: e.bank || '', accNo: last4(e.accNo), ifsc: e.ifsc || '', pan: e.pan ? e.pan.slice(0, 2) + 'XXXXX' + e.pan.slice(-3) : '', uan: e.uan || '', esic: e.esic || '', gender: e.gender || '' }); }) };
  };
  /* One-off tidy (owner, 8 Dec 2026): every guest and member name already saved goes to CAPITAL LETTERS, like new ones. */
  api.namesUpper = function (req) {
    var me = auth(req); needOwner(me);
    var F = { stays: 'guest', bookings: 'guest', bills: 'guest', commissions: 'guest', guestids: 'guest', regs: 'name', wa: 'name', ownbills: 'guest' }, out = {};
    Object.keys(F).forEach(function (t) { var f = F[t], n = 0;
      db.all(t).forEach(function (r) { var v = String(r[f] == null ? '' : r[f]), u = nameCase(v); if (v && u !== v) { var p = {}; p[f] = u; db.set(t, r, p); n++; } });
      out[t] = n; });
    if (hooks.membersUpper) try { out.members = hooks.membersUpper(); } catch (e) { out.members = 'error: ' + e; }
    return { changed: out };
  };
  api.backupAll = function (req) {
    var me = auth(req); needOwner(me);
    var skip = { sessions: 1, billpdfs: 1 }, out = {};
    Object.keys(DESK_SCHEMA).forEach(function (t) { if (skip[t]) return; var sc = DESK_SCHEMA[t], cols = sc.cols.map(function (c) { return c[0]; });
      var live = db.all(t), all = live;
      /* older records that were moved to the archive come back in, so the file is complete */
      if (db.oldRows && t !== 'config' && t !== 'staff') { var seen = {}; live.forEach(function (r) { seen[r[cols[0]]] = 1; }); var old = db.oldRows(t, cols[0], '', 'zzzzzzzz').filter(function (r) { return !seen[r[cols[0]]]; }); if (old.length) all = old.concat(live); }
      var rows = all.filter(function (r) { return t !== 'config' || !/login|key|token|secret|hash|sign/i.test(String(r[cols[0]] || '')); })
        .map(function (r) { return cols.map(function (c) { return t === 'staff' && c === 'pin' ? '(not in the backup)' : (r[c] == null ? '' : r[c]); }); });
      out[t] = { name: sc.sheet, cols: sc.cols.map(function (c) { return c[1] || c[0]; }), keys: cols, rows: rows }; });
    var m = null; if (hooks.membersAll) try { m = hooks.membersAll(); } catch (e) { m = null; }
    if (m) { out.members = { name: 'Members', cols: ['Phone', 'Name', 'City', 'Joined', 'Points', 'Lifetime points', 'Status', 'Level', 'Nights (2 years)', 'Nights (all)'], keys: ['phone', 'name', 'city', 'joined', 'points', 'lifetime', 'status', 'tier', 'nights2y', 'nightsAll'],
        rows: m.list.map(function (x) { return [x.phone, x.name, x.city, x.joined, x.points, x.lifetime, x.status, x.tier, x.nights2y, x.nightsAll]; }) };
      var tx = []; if (hooks.memberTxAll) try { tx = hooks.memberTxAll() || []; } catch (e) { tx = []; }
      out.memberPoints = { name: 'Member points history', cols: ['Date', 'Phone', 'Name', 'Type', 'Amount', 'Points', 'Balance', 'Note'], keys: ['date', 'phone', 'name', 'type', 'amount', 'points', 'balance', 'note'], rows: tx.map(function (x) { return [x.date, x.phone, x.name, x.type, x.amount, x.points, x.balance, x.note]; }) }; }
    return { made: stamp(), by: me.name, tables: out };
  };

  /* guests who walked in and were checked in straight away never had a booking made, so they are stays with no booking behind them; the admin page lists them with the bookings */
  function walkIns() {
    return db.all('stays').filter(function (x) { return !x.booking && x.status !== 'Reversed' && !x.comp; }).map(function (x) {
      return { id: x.id, walkin: true, status: x.status === 'Checked out' ? 'Checked out' : x.status || 'Checked in', source: 'Walk-in', guest: x.guest, phone: x.phone, rooms: String(x.room), roomType: '', guests: Number(x.guests) || 0,
        checkin: x.checkin, checkout: x.checkout, nights: Number(x.nights) || 0, total: Number(x.roomTotal) || 0, advancePaid: Number(x.paid) || 0, refunded: 0, created: String(x.inAt || x.checkin || ''), by: x.inBy || '' }; });
  }
  /* The owner corrects membership points (a wrong birthday bonus, any bonus) or a member's date of birth. Owner only; nothing is deleted. */
  api.memberEdit = function (req) {
    var me = auth(req); needOwner(me);
    if (!hooks.memberEdit) fail('not_available');
    try { return hooks.memberEdit({ phone: req.phone, kind: String(req.kind || ''), row: req.row, points: req.points, dob: req.dob, reason: req.reason }, me.name + ' (owner)'); }
    catch (e) { fail(String(e && e.message || e)); }
  };
  api.siteHistory = function (req) {
    var me = auth(req); needArea(me, 'admin');
    var what = String(req.what || ''), t = today();
    function top(o, n) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n); }
    function allDays() {
      var by = {}, out = [];
      db.all('visits').forEach(function (v) { (by[v.day] = by[v.day] || []).push(v); });
      db.all('visitdays').forEach(function (r) { if (by[r.date]) return; var x = vjson(r.data, {});
        out.push({ d: String(r.date), visits: Number(r.visits), visitors: Number(r.visitors), fresh: Number(r.fresh), pages: Number(r.pages), secs: Number(r.secs), mobile: Number(r.mobile), p: x.p || {}, r: x.r || {}, h: x.h || [], e: x.e || {}, full: false }); });
      Object.keys(by).forEach(function (d) { var o = vday(by[d]); o.d = String(d); o.full = true; out.push(o); });
      return out.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    }
    if (what === 'days') return { today: t, keep: VISIT_KEEP, days: allDays().map(function (x) { return { d: x.d, visits: x.visits, visitors: x.visitors, fresh: x.fresh, pages: x.pages, secs: x.secs, mobile: x.mobile, taps: x.e, full: x.full }; }) };
    if (what === 'day') {
      var d = String(req.day || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) fail('bad_date');
      var raw = db.all('visits').filter(function (v) { return String(v.day) === d; }), one = allDays().filter(function (x) { return x.d === d; })[0] || null;
      return { today: t, day: d, full: raw.length > 0, sum: one ? { visits: one.visits, visitors: one.visitors, fresh: one.fresh, pages: one.pages, secs: one.secs, mobile: one.mobile, taps: one.e, pages_: top(one.p, 40), refs: top(one.r, 30), hours: one.h } : null,
        visits: raw.slice().reverse().map(function (v) { return { at: v.at, last: v.last, secs: Number(v.secs) || 0, pages: Number(v.pages) || 0, paths: vjson(v.paths, []), ref: v.ref || '', dev: v.dev, tz: v.tz, lang: v.lang, isNew: yes(v.isNew), member: yes(v.member), ev: vjson(v.ev, {}) }; }) };
    }
    if (what === 'range') {
      var n = Math.max(1, Math.min(3660, Number(req.days) || 30)), from = addDays(t, -(n - 1)), o = { visits: 0, visitors: 0, fresh: 0, pages: 0, secs: 0, mobile: 0, p: {}, r: {}, e: {}, h: [] }, i, zones = {};
      for (i = 0; i < 24; i++) o.h.push(0);
      allDays().forEach(function (x) { if (x.d < from) return; ['visits', 'visitors', 'fresh', 'pages', 'secs', 'mobile'].forEach(function (f) { o[f] += x[f]; });
        ['p', 'r', 'e'].forEach(function (f) { Object.keys(x[f]).forEach(function (q) { o[f][q] = (o[f][q] || 0) + x[f][q]; }); }); (x.h || []).forEach(function (c, hh) { o.h[hh] += c || 0; }); });
      db.all('visits').forEach(function (v) { if (String(v.day) >= from) { var k = v.tz || 'Unknown'; zones[k] = (zones[k] || 0) + 1; } });
      return { today: t, days: n, from: from, visits: o.visits, visitorDays: o.visitors, fresh: o.fresh, pageViews: o.pages, secs: o.secs, mobile: o.mobile, taps: o.e, pages: top(o.p, 200), refs: top(o.r, 200), hours: o.h, zones: top(zones, 60), zonesKept: VISIT_KEEP };
    }
    function p10(x) { return String(x || '').replace(/\D/g, '').slice(-10); }
    if (what === 'member') {
      var ph = p10(req.phone); if (ph.length < 10) fail('bad_phone');
      var all = hooks.membersAll ? hooks.membersAll() : null, m = all ? all.list.filter(function (x) { return p10(x.phone) === ph; })[0] : null; if (!m) fail('not_found');
      var tx = []; if (hooks.memberHistory) try { tx = hooks.memberHistory(m.phone) || []; } catch (e) { tx = []; }
      var mvs = db.all('memvisits').filter(function (x) { return p10(x.phone) === ph; }).sort(function (a, b) { return String(a.at) < String(b.at) ? 1 : -1; })
        .map(function (x) { return { at: x.at, last: x.last, where: x.where || 'Website', dev: x.dev || '', dn: x.dn || '', pages: Number(x.pages) || 0, secs: Number(x.secs) || 0, paths: vjson(x.paths, []), ref: x.ref || '' }; });
      return { today: t, member: m, tx: tx, visits: mvs,
        bookings: db.all('bookings').filter(function (b) { return p10(b.phone) === ph; }).reverse().map(function (b) { return { id: b.id, status: b.status, source: b.source, rooms: b.rooms, roomType: b.roomType, checkin: b.checkin, checkout: b.checkout, nights: Number(b.nights) || 0, total: Number(b.total) || 0, advancePaid: Number(b.advancePaid) || 0, created: b.created }; }),
        stays: db.all('stays').filter(function (x) { return p10(x.phone) === ph; }).reverse().map(function (x) { return { id: x.id, room: x.room, checkin: x.checkin, checkout: x.checkout, nights: Number(x.nights) || 0, status: x.status, roomTotal: Number(x.roomTotal) || 0, extras: Number(x.extras) || 0, paid: Number(x.paid) || 0, bill: x.bill || '' }; }) };
    }
    if (what === 'bookings') {
      var mo = String(req.month || t.slice(0, 7)); if (!/^\d{4}-\d{2}$/.test(mo)) fail('bad_month');
      var months = {}; db.all('bookings').forEach(function (b) { var k = String(b.created).slice(0, 7); if (/^\d{4}-\d{2}$/.test(k)) months[k] = (months[k] || 0) + 1; });
      walkIns().forEach(function (w) { var k = w.created.slice(0, 7); if (/^\d{4}-\d{2}$/.test(k)) months[k] = (months[k] || 0) + 1; });
      return { today: t, month: mo, months: Object.keys(months).sort().reverse().map(function (k) { return [k, months[k]]; }),
        list: db.all('bookings').filter(function (b) { return String(b.created).slice(0, 7) === mo; }).reverse().map(function (b) { return { id: b.id, status: b.status, source: b.source || 'Other', guest: b.guest, phone: b.phone, rooms: b.rooms, roomType: b.roomType, guests: Number(b.guests) || 0, checkin: b.checkin, checkout: b.checkout, nights: Number(b.nights) || 0, total: Number(b.total) || 0, advancePaid: Number(b.advancePaid) || 0, refunded: Number(b.refunded) || 0, created: b.created, by: b.createdBy || '' }; })
          .concat(walkIns().filter(function (w) { return w.created.slice(0, 7) === mo; })).sort(function (a, b) { return String(a.created) < String(b.created) ? 1 : -1; }) };
    }
    fail('bad_request');
  };
  /* ---- Admin page login: a user name and password of its own. Only a scrambled form of the password is kept (never the password itself),
     and only the Owner can set or change it. ---- */
  function admHash(salt, pass) { var h = salt + ':' + pass, i; for (i = 0; i < 600; i++) h = hooks.hash(h + salt); return h; }
  function admGet() { try { var o = JSON.parse(cfgGet('adminLogin') || ''); return o && o.user && o.hash ? o : null; } catch (e) { return null; } }
  api.adminHasLogin = function () { return { set: !!admGet() }; };
  api.adminSetLogin = function (req) {
    var me = auth(req); if (me.role !== 'Owner') fail('not_allowed');
    if (!hooks.hash) fail('not_ready');
    var user = String(req.user || '').trim(), pass = String(req.pass || '');
    if (!/^[A-Za-z0-9._\-]{3,30}$/.test(user)) fail('bad_user');
    if (pass.length < 4 || pass.length > 64) fail('bad_pass');
    var salt = id('S') + Math.random().toString(36).slice(2);
    cfgSet('adminLogin', JSON.stringify({ user: user, salt: salt, hash: admHash(salt, pass), at: stamp() }));
    return { user: user };
  };
  api.adminLogin = function (req) {
    var fails = Number(db.kvGet('adm_fails') || 0); if (fails >= 8) fail('too_many_attempts');
    var a = admGet(); if (!a || !hooks.hash) fail('no_login');
    var user = String(req.user || '').trim(), pass = String(req.pass || '');
    if (user.toLowerCase() !== String(a.user).toLowerCase() || pass.length > 64 || admHash(a.salt, pass) !== a.hash) { db.kvSet('adm_fails', String(fails + 1), 900); fail('wrong_login'); }
    var owner = db.all('staff').filter(function (p) { return yes(p.active) && p.role === 'Owner'; })[0]; if (!owner) fail('no_owner');
    var token = id('T') + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), d = ist(Date.now() + 7 * 864e5);
    db.add('sessions', { token: token, name: owner.name, role: 'Owner', expires: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' 00:00' });
    return { token: token };
  };
  /* everything the admin page shows: Owner and Manager only */
  api.siteStats = function (req) {
    var me = auth(req); needArea(me, 'admin');
    var t = today(), now = stamp(), byDay = {}, days = [], i;
    db.all('visits').forEach(function (v) { (byDay[v.day] = byDay[v.day] || []).push(v); });
    var old = {}; db.all('visitdays').forEach(function (r) { old[r.date] = r; });
    function dayOf(d) {
      if (byDay[d]) { var o = vday(byDay[d]); o.d = d; return o; }
      var r = old[d]; if (r) { var x = vjson(r.data, {}); return { d: d, visits: Number(r.visits), visitors: Number(r.visitors), fresh: Number(r.fresh), pages: Number(r.pages), secs: Number(r.secs), mobile: Number(r.mobile), p: x.p || {}, r: x.r || {}, h: x.h || [], e: x.e || {} }; }
      return { d: d, visits: 0, visitors: 0, fresh: 0, pages: 0, secs: 0, mobile: 0, p: {}, r: {}, h: [], e: {} };
    }
    for (i = 89; i >= 0; i--) days.push(dayOf(addDays(t, -i)));
    function sum(list) {
      var o = { visits: 0, visitors: 0, fresh: 0, pages: 0, secs: 0, mobile: 0, p: {}, r: {}, h: [], e: {} }, k; for (k = 0; k < 24; k++) o.h.push(0);
      list.forEach(function (x) { ['visits', 'visitors', 'fresh', 'pages', 'secs', 'mobile'].forEach(function (f) { o[f] += x[f]; });
        ['p', 'r', 'e'].forEach(function (f) { Object.keys(x[f]).forEach(function (q) { o[f][q] = (o[f][q] || 0) + x[f][q]; }); }); (x.h || []).forEach(function (c, hh) { o.h[hh] += c || 0; }); });
      return o;
    }
    function top(o, n) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n); }
    function pack(o) { return { visits: o.visits, visitors: o.visitors, fresh: o.fresh, pages: o.pages, secs: o.secs, mobile: o.mobile, taps: o.e, avg: o.visits ? Math.round(o.secs / o.visits) : 0 }; }
    var d7 = sum(days.slice(-7)), d30 = sum(days.slice(-30)), p7 = sum(days.slice(-14, -7)), p30 = sum(days.slice(-60, -30));
    /* the same person on several days is one visitor for the week or month, where the single visits are still kept */
    function uniq(n) { var s = {}, c = 0, from = addDays(t, -(n - 1)); db.all('visits').forEach(function (v) { if (String(v.day) >= from && !s[v.vid]) { s[v.vid] = 1; c++; } }); return c; }
    d7.visitors = uniq(7); d30.visitors = uniq(30);
    var nowMin = dayNum(t) * 1440 + Number(now.slice(11, 13)) * 60 + Number(now.slice(14, 16));
    function ago(s) { s = String(s); return nowMin - (dayNum(s.slice(0, 10)) * 1440 + Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16))); }
    var recent = db.all('visits').slice(-60).reverse().map(function (v) { var ps = vjson(v.paths, []);
      return { at: v.at, last: v.last, secs: Number(v.secs) || 0, pages: Number(v.pages) || 0, entry: v.entry, lastPage: ps[ps.length - 1] || v.entry, ref: v.ref || '', dev: v.dev, tz: v.tz, isNew: yes(v.isNew), member: yes(v.member), ev: vjson(v.ev, {}), on: ago(v.last) <= 3 }; });
    var live = recent.filter(function (v) { return v.on; });
    var tz = {}; db.all('visits').forEach(function (v) { if (String(v.day) >= addDays(t, -29)) { var k = v.tz || 'Unknown'; tz[k] = (tz[k] || 0) + 1; } });
    var from30 = addDays(t, -29), bk = db.all('bookings').filter(function (b) { return String(b.created).slice(0, 10) >= from30; }), src = {};
    bk.forEach(function (b) { var k = b.source || 'Other'; src[k] = (src[k] || 0) + 1; });
    var wk = walkIns().filter(function (w) { return w.created.slice(0, 10) >= from30; }); if (wk.length) src['Walk-in'] = (src['Walk-in'] || 0) + wk.length;
    var members = null; if (hooks.membersAll) try { members = hooks.membersAll(); } catch (e) { members = null; }
    if (members && members.list) { var vc = {}; db.all('memvisits').forEach(function (x) { var k = String(x.phone).replace(/\D/g, '').slice(-10), o = vc[k] = vc[k] || { n: 0, last: '' }; o.n++; if (String(x.last || x.at) > o.last) o.last = String(x.last || x.at); });
      members.list.forEach(function (x) { var o = vc[String(x.phone).replace(/\D/g, '').slice(-10)]; x.visits = o ? o.n : 0; x.lastVisit = o ? o.last : ''; }); }
    return { today: t, now: now, live: live.length, liveList: live.slice(0, 12),
      day: pack(days[89]), yesterday: pack(days[88]), week: pack(d7), month: pack(d30), prevWeek: pack(p7), prevMonth: pack(p30),
      days: days.map(function (x) { return { d: x.d, visits: x.visits, visitors: x.visitors, pages: x.pages, secs: x.secs }; }),
      pages: top(d30.p, 12), refs: top(d30.r, 10), hours: d30.h, zones: top(tz, 10), recent: recent.slice(0, 40),
      bookings: { total: bk.length + wk.length, bySource: top(src, 8), regs: db.all('regs').filter(function (r) { return String(r.at).slice(0, 10) >= from30; }).length },
      members: members };
  };
  api.tonightDeal = function () { return tonightDeal(); }; // internal: the member booking code asks for it
  api.siteAvailability = function (req) {
    var days = Math.min(180, Math.max(7, Math.round(Number(req.days || 120)))), d = today(), out = [], names = null, show = siteShowGet(), wait = db.all('bookings').filter(function (b) { return b.status === 'Pending' && (b.payRef || holdLeft(b)); });
    for (var i = 0; i < days; i++) {
      var av = api.availability({ _internal: true, checkin: d, checkout: addDays(d, 1) }), row = { d: d, t: {}, n: {} }, minus = {};
      wait.forEach(function (b) { if (b.checkin <= d && b.checkout > d) typeList(b.roomType, b.roomsNeeded).forEach(function (k) { minus[k] = (minus[k] || 0) + 1; }); });
      av.types.forEach(function (t) { var left = t.free - (minus[roomTypeKey(t.type) || t.type] || 0); if (left >= 1 && left <= 3) row.n[t.type] = left; }); // the real number of rooms left, only when 3 or fewer: "Only 2 rooms left" (owner, 26 Dec 2026)
      if (!names) names = av.types.map(function (t) { return t.type; });
      av.types.forEach(function (t) { var o = show[d] && (show[d][t.type] || show[d]['*']); row.t[t.type] = o && SITE_SHOW[o] ? (o === 'few' ? 'fewset' : o) : t.free <= 0 ? 'full' : t.free <= 2 ? 'few' : 'free'; }); // 'fewset' = Almost full chosen by the front desk (the website always shows it); plain 'few' is counted from bookings
      out.push(row); d = addDays(d, 1);
    }
    return { from: today(), types: names || [], days: out, deal: tonightDeal() };
  };

  /* Public: the website's Advance Booking Form sends this (no login). Lands as Pending; never blocks rooms. */
  api.bookingRequest = function (req) {
    var n = Number(db.kvGet('web_bookings') || 0);
    if (n >= 30) fail('too_many_requests');
    db.kvSet('web_bookings', String(n + 1), 3600);
    var p = bookingInput({ guest: req.guest, phone: req.phone, email: req.email, guests: req.guests, roomsNeeded: req.roomsNeeded, roomType: req.roomType,
      checkin: req.checkin, checkout: req.checkout, notes: req.notes, rate: req._internal ? req.rate : null,
      waOk: req._internal && /WhatsApp/.test(String(req.source || '')) ? true : !!req.waOk }); // asked on WhatsApp = they wrote to us first; website: their own tick
    if (dayNum(p.checkin) < dayNum(today()) || dayNum(p.checkin) > dayNum(today()) + 400) fail('bad_dates');
    var dup = db.all('bookings').filter(function (b) { return b.status === 'Pending' && b.phone === p.phone && b.checkin === p.checkin && b.checkout === p.checkout; })[0];
    if (dup) return { id: dup.id, duplicate: true, hold: holdLeft(dup) };
    /* the website and the member app: no request for a night that is sold out (real rooms, or "Sold out" chosen by the front desk) */
    if (!req._internal || req.source === 'Member app') { if (db.all('bookings').filter(function (b) { return isOnline(b) && b.status === 'Pending' && b.phone === p.phone && !b.payRef && holdLeft(b); }).length >= 3) fail('too_many_requests'); if (siteClosed(p.checkin, p.checkout, typeList(p.roomType, p.roomsNeeded)) || !roomsFree(p.checkin, p.checkout, typeList(p.roomType, p.roomsNeeded), '')) fail('sold_out'); }
    var b = db.add('bookings', Object.assign(p, { id: id('B'), status: 'Pending', source: req._internal && req.source ? text(req.source, 30) : 'Website', rooms: '', nights: 0, total: 0, advanceDue: 0, advancePaid: 0, refunded: 0,
      created: stamp(), createdBy: req._internal && req.source ? text(req.source, 30) : 'Website form', confirmedBy: '', confirmedAt: '', closedBy: '', closedAt: '', closeNote: '' }));
    recomputeBooking(b);
    memberSync(b); // an online booking from a member's number gets the member price
    return { id: b.id, hold: holdLeft(b) };
  };

  /* ---- Paying the advance (owner, 26 Dec 2026: "we don't want to take payments and then refund") ----
     Payment details are never in the website's files. They open with a booking ID; the page asks the server first, and
     shows the QR only while the room is still free. After paying, the guest types the UPI number and it shows on the booking. */
  function payLink(b) { return DESK_PAY_LINK + '?b=' + b.id; }
  var PAY_CODE = { 'Deluxe Double': 'D', 'Deluxe Twin': 'T', 'Large Twin': 'L' };
  function payLinkEnq(ci, co, rooms, type, adv) { return DESK_PAY_LINK + '?q=' + ci.replace(/-/g, '').slice(2) + '-' + co.replace(/-/g, '').slice(2) + '-' + rooms + PAY_CODE[type] + '-' + adv; }
  function payEnq(q) {
    var m = /^(\d{6})-(\d{6})-(\d{1,2})([DTL])-(\d{3,6})$/.exec(String(q || '')); if (!m) fail('no_booking');
    var y = function (x) { return '20' + x.slice(0, 2) + '-' + x.slice(2, 4) + '-' + x.slice(4); }, o = { ci: y(m[1]), co: y(m[2]), rooms: Number(m[3]), adv: Number(m[5]) };
    o.type = Object.keys(PAY_CODE).filter(function (k) { return PAY_CODE[k] === m[4]; })[0];
    if (!isYmd(o.ci) || !isYmd(o.co) || dayNum(o.co) <= dayNum(o.ci) || dayNum(o.co) - dayNum(o.ci) > 60 || o.rooms < 1 || o.rooms > 11) fail('no_booking');
    return o;
  }
  function countTypes(list) { var c = {}; list.forEach(function (k) { c[k] = (c[k] || 0) + 1; }); return c; }
  /* enough free rooms of these types for every night? A guest who has already reported a payment holds a room until the desk checks it; a new online booking holds it for a while (holdFor). */
  function roomsFree(ci, co, list, skip) {
    var free = {}, all = 0, need = countTypes(list.length ? list : []);
    api.availability({ _internal: true, checkin: ci, checkout: co }).types.forEach(function (t) { var k = roomTypeKey(t.type) || t.type; free[k] = (free[k] || 0) + t.free; });
    db.all('bookings').forEach(function (b) {
      if (b.status !== 'Pending' || b.id === skip || !(b.payRef || holdLeft(b)) || !overlaps(b.checkin, b.checkout, ci, co)) return;
      typeList(b.roomType, b.roomsNeeded).forEach(function (k) { free[k] = (free[k] || 0) - 1; });
    });
    Object.keys(free).forEach(function (k) { all += Math.max(0, free[k]); });
    return list.length ? Object.keys(need).every(function (k) { return (free[k] || 0) >= need[k]; }) : all > 0;
  }
  /* a night the front desk shows as "Sold out" on the website */
  function siteClosed(ci, co, list) {
    var m = siteShowGet(), kinds = Object.keys(countTypes(list));
    for (var d = ci; d < co; d = addDays(d, 1)) { var r = m[d]; if (!r) continue; if (r['*'] === 'full' && !kinds.some(function (k) { return r[k] && r[k] !== 'full'; })) return true; if (kinds.some(function (k) { return r[k] === 'full'; })) return true; }
    return false;
  }
  function refKey(r) { return String(r || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }
  /* the same payment number already recorded for another guest → whose */
  function refUsed(ref, bid) {
    var k = refKey(ref); if (k.length < 6) return '';
    var p = db.all('payments').filter(function (x) { return !x.voided && Number(x.amount) > 0 && x.ref && refKey(x.ref) === k && x.booking !== bid; })[0], b = p && p.booking && find('bookings', 'id', p.booking), st = p && p.stay && find('stays', 'id', p.stay);
    if (p) return (b ? b.guest + ' (' + b.id + ')' : st ? st.guest + ' (room ' + st.room + ')' : 'another payment');
    var o = db.all('bookings').filter(function (x) { return x.id !== bid && x.status === 'Pending' && x.payRef && refKey(x.payRef) === k; })[0];
    return o ? o.guest + ' (' + o.id + ')' : '';
  }
  /* Booking online needs no work from the front desk (owner, 26 Dec 2026): if the room is free the guest gets a booking ID, the room is held
     (30 minutes for today, 1 hour for tomorrow, 2 hours within a week, 4 hours later) and the payment page is open at once. "Sold out" chosen by the desk closes it, unless the desk itself asked for the advance. */
  function holdFor(b) { var d = dayNum(b.checkin) - dayNum(String(b.created).slice(0, 10)); return d <= 0 ? 30 : d === 1 ? 60 : d <= 7 ? 120 : 240; }
  function isOnline(b) { return /^(Website|Member app)$/.test(String(b.source || '')); }
  function holdLeft(b) { // minutes this online request still holds its room
    if (!isOnline(b) || b.status !== 'Pending') return 0;
    var age = (Date.parse(stamp().replace(' ', 'T') + 'Z') - Date.parse(String(b.created).slice(0, 16).replace(' ', 'T') + 'Z')) / 60000;
    return age >= 0 && age < holdFor(b) ? Math.ceil(holdFor(b) - age) : 0;
  }
  function payAsked(b) {
    var ph = waPhone(b.phone || '');
    return db.all('wa').some(function (m) { return m.status === 'Sent' && /^hand:adv/.test(String(m.kind)) && (m.ref === b.id || (ph && m.to === ph && String(m.at) >= String(b.created))); });
  }
  function payState(b) {
    if (b.status === 'Confirmed' || b.status === 'Checked in') return 'confirmed';
    if (b.status === 'Cancelled' && closeKindOf(b) === 'house' && heldOf(b) > 0) return 'refund';
    if (b.status !== 'Pending' || b.checkin < today() || b.comp) return 'closed';
    if (b.payRef) return 'reported';
    var l = typeList(b.roomType, b.roomsNeeded);
    if (isOnline(b) && siteClosed(b.checkin, b.checkout, l) && !payAsked(b)) return 'full';
    return roomsFree(b.checkin, b.checkout, l, b.id) ? 'pay' : 'full';
  }
  function payDetails(o) { if (o.state === 'pay') { o.img = '/img/pay/nikadi-pay-qr.jpg'; o.upi = DESK_UPI; o.uri = DESK_UPI_URI; o.bank = { name: 'Gourdham Enterprise', no: '50200005796177', type: 'Current account', ifsc: 'HDFC0009856', at: 'HDFC Bank, Mayapur (Bamanpukur)' }; } return o; }
  /* Public: what the payment page shows. Only the first name leaves, never a phone number. */
  api.payInfo = function (req) {
    if (req.q) {
      var e = payEnq(req.q), l = typeList(e.type, e.rooms), tot = quoteOf(e.type, e.ci, e.co, e.rooms);
      return payDetails({ state: e.ci < today() ? 'closed' : roomsFree(e.ci, e.co, l, '') ? 'pay' : 'full', ask: true, checkin: e.ci, checkout: e.co, nights: nightsBetween(e.ci, e.co), rooms: e.rooms, type: e.type, total: Math.max(tot > e.adv * 2 + 1 || tot < e.adv ? e.adv * 2 : tot, 0), due: e.adv, full: Math.max(tot > e.adv * 2 + 1 || tot < e.adv ? e.adv * 2 : tot, 0), fest: deskFestDate(e.ci, e.co) });
    }
    var b = findBk(String(req.b || '').toUpperCase()) || fail('no_booking');
    var o = { state: payState(b), id: b.id, name: String(b.guest || '').split(/\s+/)[0], checkin: b.checkin, checkout: b.checkout, nights: Number(b.nights || 0), rooms: roomList(b.rooms).length || Number(b.roomsNeeded || 1), type: fitTypes(bookingTypes(b)).text || roomTypeKey(b.roomType) || '',
      total: Number(b.total || 0), due: Math.max(0, Number(b.advanceDue || 0) - Number(b.advancePaid || 0)), paid: Math.max(0, Number(b.advancePaid || 0) - Number(b.refunded || 0)), fest: deskFestDate(b.checkin, b.checkout) };
    o.full = Math.max(0, Number(b.total || 0) - o.paid);
    if (b.payRef) o.ref = String(b.payRef).slice(-4);
    if (b.cancelAsk && b.status !== 'Cancelled') o.asked = true;
    o.refunded = Number(b.refunded || 0); o.cancelled = b.status === 'Cancelled';
    if (o.state === 'pay' && holdLeft(b)) o.hold = holdLeft(b);
    return payDetails(o);
  };
  /* Public: "I have paid" on the payment page. Nothing is recorded as received: the desk checks the account first. */
  api.payReport = function (req) {
    var n = Number(db.kvGet('web_pays') || 0); if (n >= 40) fail('too_many_requests');
    db.kvSet('web_pays', String(n + 1), 3600);
    var ref = refKey(req.ref), how = req.method === 'Bank transfer' ? 'Bank transfer' : 'UPI', b;
    if (how === 'UPI' ? !/^\d{12}$/.test(ref) : !/^[A-Z0-9]{8,22}$/.test(ref)) fail('bad_ref');
    var amt = money(req.amount); if (!(amt > 0) || amt > 500000) fail('invalid_amount');
    if (req.q) {
      var e = payEnq(req.q), r = api.bookingRequest({ _internal: true, source: 'Payment link', guest: req.guest, phone: req.phone, guests: Math.max(1, Math.min(e.rooms * 3, Number(req.guests) || e.rooms * 2)), roomsNeeded: e.rooms, roomType: e.type, checkin: e.ci, checkout: e.co, waOk: true, notes: 'Paid from the payment link' });
      b = find('bookings', 'id', r.id);
      if (!r.duplicate && Number(b.advanceDue) !== e.adv) { db.set('bookings', b, { advanceSet: e.adv }); recomputeBooking(b); }
    } else b = findBk(String(req.b || '').toUpperCase()) || fail('no_booking');
    if (b.status !== 'Pending') fail('booking_closed');
    if (b.payRef && refKey(b.payRef) !== ref) fail('pay_reported');
    if (!b.payRef) db.set('bookings', b, { payRef: ref, payAmt: amt, payHow: how, payAt: stamp(), payFull: Number(b.total) > 0 && amt >= Number(b.total) - Number(b.advancePaid || 0) - 1 ? 'Yes' : '' });
    return { id: b.id, state: 'reported' };
  };

  /* Public: the website's Guest Registration Card arrives here (no login) and shows in the staff app → Registrations */
  api.guestRegister = function (req) {
    var n = Number(db.kvGet('web_regs') || 0);
    if (n >= 40) fail('too_many_requests');
    db.kvSet('web_regs', String(n + 1), 3600);
    var name = personName(req.name, 80); if (!name) fail('guest_required');
    var ph = phoneOk(req.phone || ''); if (!ph) fail('phone_required');
    var ci = isYmd(req.checkin) ? req.checkin : '', co = isYmd(req.checkout) ? req.checkout : '';
    var fields = Array.isArray(req.fields) ? req.fields.slice(0, 80).map(function (f) { return [text(f && f[0], 60), text(f && f[1], 300)]; }).filter(function (f) { return f[0] && f[1]; }) : [];
    var people = Array.isArray(req.people) ? req.people.slice(0, 8).map(function (x) { return text(x, 200); }).filter(Boolean) : [];
    var bk = db.all('bookings').filter(function (b) { return (b.status === 'Pending' || b.status === 'Confirmed') && waPhone(b.phone) === waPhone(ph) && (!ci || b.checkin === ci || overlaps(b.checkin, b.checkout, ci, co || addDays(ci, 1))); })[0];
    var r = db.add('regs', { id: id('G'), at: stamp(), name: name, phone: ph, email: text(req.email, 80), checkin: ci, checkout: co, booking: bk ? bk.id : '', status: 'New', seenBy: '', data: JSON.stringify({ fields: fields, people: people }) });
    return { id: r.id, booking: r.booking };
  };
  function regView(r) { var d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) {} return { id: r.id, at: r.at, name: r.name, phone: r.phone, email: r.email, checkin: r.checkin, checkout: r.checkout, booking: r.booking, status: r.status, seenBy: r.seenBy, fields: d.fields || [], people: d.people || [] }; }
  /* "Dummy bookings": some free rooms are shown as Booked on the Rooms screen (display only: availability, website and prices are not changed) */
  function dummyGet() { var d = {}; try { d = JSON.parse(cfgGet('dummy') || '{}'); } catch (e) {} return { on: !!d.on, rooms: Array.isArray(d.rooms) ? d.rooms : [1, 5, 6] }; }
  api.dummy = function (req) {
    var me = auth(req); needMgr(me);
    var d = dummyGet();
    if (req.on != null) d.on = !!req.on;
    if (Array.isArray(req.rooms)) { var all = db.all('rooms').map(function (r) { return Number(r.room); }); d.rooms = req.rooms.map(Number).filter(function (n, i, a) { return all.indexOf(n) >= 0 && a.indexOf(n) === i; }).sort(function (a, b) { return a - b; }); }
    cfgSet('dummy', JSON.stringify({ on: d.on, rooms: d.rooms, by: me.name, at: stamp() }));
    return dummyGet();
  };
  /* Front desk: registration cards (newest first); mark one as checked */
  api.registrations = function (req) {
    var me = auth(req); needMgr(me);
    if (req.seen) { var r = find('regs', 'id', req.seen) || fail('not_found'); db.set('regs', r, { status: 'Checked', seenBy: me.name + ' · ' + stamp() }); }
    var list = db.all('regs').slice().reverse().slice(0, 60);
    if (req.phone) list = list.filter(function (r) { return waPhone(r.phone) === waPhone(req.phone); });
    return { list: list.map(regView) };
  };
  api.bookings = function (req) {
    var me = auth(req), t = today();
    holdsTidy();
    var all = db.all('bookings').slice().reverse();
    var open = all.filter(function (b) { return b.status === 'Pending' || b.status === 'Confirmed'; })
      .sort(function (a, b) { return a.status === b.status ? (a.checkin < b.checkin ? -1 : 1) : a.status === 'Pending' ? -1 : 1; });
    var closed = all.filter(function (b) { return b.status !== 'Pending' && b.status !== 'Confirmed'; }).slice(0, 25);
    void t;
    open.forEach(memberSync); // guests who joined the membership after booking get the member price
    return { open: open.map(function (b) { return bookingView(b, me); }), closed: closed.map(function (b) { return bookingView(b, me); }) };
  };

  api.quote = quoteApi;
  api.booking = function (req) {
    var me = auth(req);
    var b1 = findBk(req.id) || fail('no_booking'); req.id = b1.id; memberSync(b1);
    return { booking: bookingView(b1, me) };
  };

  /* ---- The same booking twice? Same phone (or the same name) and the same dates; "near" = the same phone, dates that overlap ---- */
  function nameKey(n) { return String(n || '').toLowerCase().replace(/^(mr|mrs|ms|dr|sri|smt)[.\s]+/, '').replace(/[^a-z0-9\u0900-\u09ff]/g, ''); }
  function sameAs(p, skip, not) {
    var ph = String(p.phone || ''), nk = nameKey(p.guest), no = String(not || '').split(',');
    return db.all('bookings').filter(function (b) {
      if (b.id === skip || b.comp === DESK_HOLD || (b.status !== 'Pending' && b.status !== 'Confirmed' && b.status !== 'Checked in') || !overlaps(b.checkin, b.checkout, p.checkin, p.checkout)) return false;
      if (skip && (no.indexOf(b.id) >= 0 || String(b.notSame || '').split(',').indexOf(skip) >= 0)) return false;
      var sd = b.checkin === p.checkin && b.checkout === p.checkout, sp = !!ph && String(b.phone) === ph, sn = !!nk && nameKey(b.guest) === nk;
      return sp && !skip || sd && (sp || sn);
    }).map(function (b) {
      return { id: b.id, guest: b.guest, phone: b.phone, status: b.status, checkin: b.checkin, checkout: b.checkout, rooms: roomList(b.rooms), roomsNeeded: Number(b.roomsNeeded) || 1, roomType: b.roomType, guests: Number(b.guests), total: Number(b.total) || 0, paid: Number(b.advancePaid) || 0,
        source: b.source, created: b.created, createdBy: b.createdBy, dates: b.checkin === p.checkin && b.checkout === p.checkout, samePhone: !!ph && String(b.phone) === ph };
    });
  }
  /* a booking by its number, also by the number of one that was joined into it */
  function findBk(bid) { bid = String(bid || ''); return find('bookings', 'id', bid) || (bid.length > 4 && db.all('bookings').filter(function (b) { return b.merged && String(b.merged).split(',').indexOf(bid) >= 0; })[0]) || null; }
  /* "Yes, the same booking": this one vanishes and its number opens the other one. Never when money is recorded on it. */
  api.bookingMerge = function (req) {
    var me = auth(req); needMgr(me);
    var x = find('bookings', 'id', req.id) || fail('no_booking'), y = find('bookings', 'id', req.into) || fail('no_booking');
    if (x.id === y.id || !db.del) fail('no_booking');
    if ((x.status !== 'Pending' && x.status !== 'Confirmed') || (y.status !== 'Pending' && y.status !== 'Confirmed' && y.status !== 'Checked in')) fail('booking_closed');
    if (db.all('payments').some(function (p) { return p.booking === x.id && !p.voided; })) fail('merge_money');
    var set = { merged: [y.merged, x.id, x.merged].filter(Boolean).join(',') };
    if (x.payRef) { // the guest reported a payment on the copy: it moves to the booking that stays
      if (y.status !== 'Pending' || (y.payRef && refKey(y.payRef) !== refKey(x.payRef))) fail('merge_money');
      set.payRef = x.payRef; set.payAmt = x.payAmt; set.payHow = x.payHow; set.payAt = x.payAt; set.payFull = x.payFull;
    }
    if (!y.email && x.email) set.email = x.email;
    if (!y.phone && x.phone) set.phone = x.phone;
    if (x.waOk === 'Yes' && y.waOk !== 'Yes') set.waOk = 'Yes';
    if (x.notes && String(y.notes || '').indexOf(x.notes) < 0) set.notes = text((y.notes ? y.notes + ' · ' : '') + x.notes, 400);
    db.set('bookings', y, set);
    db.all('wa').forEach(function (m) { if (m.ref === x.id) db.set('wa', m, { ref: y.id }); });
    db.del('bookings', x);
    return { booking: bookingView(y, me) };
  };
  api.bookingNotSame = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'), l = sameAs(b, b.id, b.notSame).map(function (x) { return x.id; });
    db.set('bookings', b, { notSame: String(b.notSame || '').split(',').filter(Boolean).concat(l).join(',') });
    return { booking: bookingView(b, me) };
  };
  /* Discount on a booking or on a room, from the button beside the price */
  api.discount = function (req) {
    var me = auth(req); needMgr(me);
    if (req.stay) return api.updateStay(Object.assign({}, req, { id: req.stay }));
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Pending' && b.status !== 'Confirmed') fail('booking_closed');
    if (b.comp) fail('bad_discount');
    var d = discIn(req, b);
    if (discSame(d, b)) return { booking: bookingView(b, me) };
    if (b.status === 'Confirmed') { var g = gate(me, 'discount', req, 'Booking ' + b.id + ' · ' + b.guest + ': discount from ' + discSay(b) + ' to ' + discSay(d)); if (g) return g; }
    db.set('bookings', b, d); recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  api.bookingCreate = function (req) {
    var me = auth(req); needMgr(me);
    var p = bookingInput(req);
    if (dayNum(p.checkin) < dayNum(today()) - 1) fail('bad_dates');
    // the owner's rule: no booking unless the guest agrees to WhatsApp messages (booking, updates, bill, review)
    if (String(p.phone || '').replace(/\D/g, '') && req.waOk !== true && req.waOk !== 'Yes') fail('wa_consent_needed');
    /* the same guest and dates are already here: nothing is saved, the app asks "is it the same booking?" (owner, 26 Dec 2026) */
    var twin = sameAs(p, '', ''); if (twin.length && !req.newOk) return { same: twin };
    p.notSame = twin.map(function (x) { return x.id; }).join(',');
    var src = ['Phone', 'WhatsApp', 'Walk-in', 'Website', 'Other'].indexOf(req.source) >= 0 ? req.source : 'Phone';
    var b = db.add('bookings', Object.assign(p, { id: id('B'), status: 'Pending', source: src, rooms: '', nights: 0, total: 0, advanceDue: 0, advancePaid: 0, refunded: 0,
      created: stamp(), createdBy: me.name, confirmedBy: '', confirmedAt: '', closedBy: '', closedAt: '', closeNote: '' }));
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  api.bookingUpdate = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Pending' && b.status !== 'Confirmed') fail('booking_closed');
    var p = bookingInput(req, b), wasHold = b.comp === DESK_HOLD;
    if (wasHold && p.phone && p.waOk !== 'Yes') fail('wa_consent_needed'); // the same rule as for a new booking
    var discNew = !discSame(p, b);
    if (b.status === 'Confirmed' && !p.comp && !b.comp && (discNew || Number(p.rate) !== Number(b.rate) && !inputAuto)) {
      var g0 = gate(me, 'bookingUpdate', req, 'Booking ' + b.id + ' · ' + b.guest + ': ' + (discNew ? 'discount from ' + discSay(b) + ' to ' + discSay(p) : 'change rate from ₹' + b.rate + ' to ₹' + p.rate + ' per room per night'));
      if (g0) return g0;
    }
    if (b.status === 'Confirmed') {
      var rooms = req.rooms != null ? req.rooms.map(Number) : roomList(b.rooms);
      if (!rooms.length) fail('pick_rooms');
      rooms.forEach(function (n) { room(n); var c = roomClash(n, p.checkin, p.checkout, { booking: b.id }); if (c) clashFail(n, c); });
      p.rooms = rooms.join(', '); p.roomsNeeded = rooms.length;
      if (rooms.length * DESK_MAX_GUESTS < p.guests) fail('max_guests');
    }
    if (wasHold) { p.confirmedBy = me.name; p.confirmedAt = stamp(); }
    db.set('bookings', b, p);
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  /* ---- Hold a room for someone (owner, 26 Dec 2026): a rough name, rooms and dates. It really blocks the rooms, also on the website, until released or filled in. ---- */
  api.hold = function (req) {
    var me = auth(req); needMgr(me);
    var b = req.id ? find('bookings', 'id', req.id) || fail('no_booking') : null;
    if (b && (b.status !== 'Confirmed' || b.comp !== DESK_HOLD)) fail('booking_closed');
    var g = personName(req.guest, 80); if (!g) fail('hold_name');
    var ci = String(req.checkin), co = String(req.checkout);
    if (!isYmd(ci) || !isYmd(co) || dayNum(co) <= dayNum(ci) || dayNum(co) - dayNum(ci) > 60 || (!b && ci < today()) || co <= today()) fail('bad_dates');
    var rooms = (req.rooms || []).map(Number).filter(function (n, i, a) { return n && a.indexOf(n) === i; }).sort(function (x, y) { return x - y; });
    if (!rooms.length) fail('pick_rooms');
    rooms.forEach(function (n) { room(n); var c = roomClash(n, ci, co, { booking: b && b.id }); if (c) clashFail(n, c); });
    var kinds = kindsOf(roomTypes(rooms)), p = { guest: g, guests: rooms.length, roomsNeeded: rooms.length, rooms: rooms.join(', '), roomType: kinds.length === 1 ? kinds[0] : 'Any', checkin: ci, checkout: co, notes: text(req.notes, 400) };
    if (b) db.set('bookings', b, p);
    else b = db.add('bookings', Object.assign(p, { id: id('B'), status: 'Confirmed', source: 'Hold', phone: '', email: '', rate: 0, rateNote: '', rates: '', comp: DESK_HOLD, compRef: '', waOk: 'No', nights: 0, total: 0, advanceDue: 0, advancePaid: 0, refunded: 0,
      created: stamp(), createdBy: me.name, confirmedBy: me.name, confirmedAt: stamp(), closedBy: '', closedAt: '', closeNote: '' }));
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };
  function holdEnd(b, by, why) { db.set('bookings', b, { status: 'Cancelled', closedBy: by, closedAt: stamp(), closeKind: 'house', closeNote: why }); }
  api.holdRelease = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Confirmed' || b.comp !== DESK_HOLD) fail('booking_closed');
    holdEnd(b, me.name, 'Hold released');
    return { booking: bookingView(b, me) };
  };
  function holdsTidy() { db.all('bookings').forEach(function (b) { if (b.comp === DESK_HOLD && b.status === 'Confirmed' && b.checkout <= today()) holdEnd(b, 'System', 'Hold ended: the dates are over'); }); }

  /* Reception confirms ONLY after money is received: amount, method and reference are recorded with their name. */
  api.bookingConfirm = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Pending') fail('booking_closed');
    var rooms = (req.rooms || []).map(Number).filter(function (n, i, a) { return n && a.indexOf(n) === i; });
    if (!rooms.length) fail('pick_rooms');
    if (rooms.length * DESK_MAX_GUESTS < Number(b.guests)) fail('max_guests');
    rooms.forEach(function (n) { room(n); var c = roomClash(n, b.checkin, b.checkout, { booking: b.id }); if (c) clashFail(n, c); });
    memberSync(b);
    if (!b.comp) { // the rate follows the rooms really picked (twin / double), unless the desk typed its own rate
      var fair = confirmRate(b, rooms), rt = req.rate != null && req.rate !== '' ? money(req.rate) : fair;
      if (!(rt > 0)) fail('rate_required');
      var r0 = ratesOf(b), ck = kindsOf(roomTypes(rooms)), keep = rt === Number(b.rate) || rt === fair || Math.abs(rt - Number(b.rate)) < 1 || (r0 && ck.length === 1 && rt === (r0[ck[0]] || typeQuote(ck[0], b.phone, b.checkin, b.checkout))), wasAuto = bookingAuto(b);
      if (keep && ck.length > 1 && (r0 || wasAuto)) { // different room types: each type keeps (or gets) its own rate, so the total is exact
        var cm = {}; ck.forEach(function (k) { cm[k] = (r0 && r0[k]) || typeQuote(k, b.phone, b.checkin, b.checkout); });
        db.set('bookings', b, { rates: JSON.stringify(cm) });
      } else if (keep && r0 && ck.length === 1) db.set('bookings', b, { rate: r0[ck[0]] || fair, rates: '' });
      else if (keep) db.set('bookings', b, { rate: fair, rates: '' }); else db.set('bookings', b, { rate: rt, rateNote: '', rates: '' });
    }
    if (b.comp) { // free stay: just reserve the rooms
      db.set('bookings', b, { rooms: rooms.join(', '), roomsNeeded: rooms.length, status: 'Confirmed', confirmedBy: me.name, confirmedAt: stamp() });
      recomputeBooking(b);
      return { booking: bookingView(b, me) };
    }
    var amt = money(req.amount); if (!(amt > 0)) fail('advance_required');
    var PL = payList(req, amt); PL.forEach(function (x) { if ((x.method === 'UPI' || x.method === 'Bank transfer') && !x.ref) fail('ref_required'); if (x.ref && !req.refSure && refUsed(x.ref, b.id)) fail('ref_used'); }); // the same payment number is already on another booking: ask once
    db.set('bookings', b, { rooms: rooms.join(', '), roomsNeeded: rooms.length, status: 'Confirmed', confirmedBy: me.name, confirmedAt: stamp() });
    recomputeBooking(b);
    if (amt < Number(b.advanceDue)) db.set('bookings', b, { advanceSet: amt }); // the guest paid less than 50%: that is the agreed advance
    PL.forEach(function (x) { db.add('payments', { id: id('P'), at: stamp(), stay: '', room: rooms.join(', '), amount: x.amount, method: x.method, note: 'Booking advance', by: me.name, booking: b.id, ref: x.ref }); });
    recomputeBooking(b);
    if (b.waOk === 'Yes') waQueue('booking', b.phone, b.guest, b.id);
    var wc = find('wachats', 'phone', String(b.phone || '')); if (wc && wc.important) db.set('wachats', wc, { important: '', readBy: me.name, readAt: stamp() }); // advance checked
    return { booking: bookingView(b, me) };
  };

  /* front desk: the advance this guest has to pay (blank / 0 = the usual 50%) */
  api.bookingAdvance = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'); if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.status !== 'Pending' && b.status !== 'Confirmed') fail('booking_closed');
    var a = req.amount === '' || req.amount == null ? 0 : money(req.amount); if (isNaN(a) || a < 0) fail('invalid_amount');
    db.set('bookings', b, { advanceSet: a > 0 ? a : '' });
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  api.bookingPay = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Confirmed') fail('booking_closed');
    if (b.comp) fail('comp_no_money');
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    var PL = payList(req, amt); PL.forEach(function (x) { if ((x.method === 'UPI' || x.method === 'Bank transfer') && !x.ref) fail('ref_required'); if (x.ref && !req.refSure && refUsed(x.ref, b.id)) fail('ref_used'); });
    PL.forEach(function (x) { db.add('payments', { id: id('P'), at: stamp(), stay: '', room: b.rooms, amount: x.amount, method: x.method, note: text(req.note, 120) || 'Booking payment', by: me.name, booking: b.id, ref: x.ref }); });
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  /* Cancellation policy: stays from 24 December to 31 March (festival months) = the advance is never refunded.
     Other dates: 3+ days before check-in = full advance refunded; later, same day or no-show = nothing back.
     Only the Owner may give back a different amount (recorded with a note). */
  api.bookingCancel = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'); if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.status !== 'Pending' && b.status !== 'Confirmed') fail('booking_closed');
    var reason = text(req.reason, 160), why0 = reason;
    var kind = ['guest', 'house', 'nopay'].indexOf(req.kind) >= 0 ? req.kind : b.status === 'Pending' ? '' : 'guest';
    /* we refuse an online booking, but the guest's payment did reach the account: record it, so the whole amount shows as money to give back */
    var paidIn = b.status === 'Pending' && !!req.paidIn && !!b.payRef;
    if (paidIn) {
      var pa = money(req.paidAmount || b.payAmt); if (!(pa > 0)) fail('invalid_amount');
      if (!req.refSure && refUsed(b.payRef, b.id)) fail('ref_used');
      db.add('payments', { id: id('P'), at: stamp(), stay: '', room: '', amount: pa, method: b.payHow || 'UPI', note: 'Online payment, booking not accepted', by: me.name, booking: b.id, ref: b.payRef });
      recomputeBooking(b); kind = 'house'; req.later = true;
    }
    var policyRefund = kind === 'house' && (b.status === 'Confirmed' || paidIn) ? heldOf(b) : policyRefundOf(b); // when WE cancel, the whole advance goes back
    var later = kind === 'house' && !!req.later && policyRefund > 0; // refund still to be sent: it stays on the booking as money we owe
    if (req._approvedReq && req.policyRefund != null) policyRefund = Number(req.policyRefund); // policy as on the day reception asked
    if (later) { req.refund = ''; req.method = ''; }
    var refund = later ? 0 : policyRefund;
    if (b.status === 'Confirmed' && me.role === 'Receptionist') {
      if (req.refund != null && req.refund !== '' && Number(req.refund) !== policyRefund) fail('not_allowed');
      req.policyRefund = policyRefund;
      var g = gate(me, 'bookingCancel', req, 'Booking ' + b.id + ' · ' + b.guest + ': cancel (' + askDays(b) + ' days before check-in' + (kind === 'house' ? ', cancelled by the guest house' : festNoRefund(b) ? ', festival months: non-refundable advance' : '') + ') · ' + (later ? 'refund of ₹' + policyRefund + ' to be sent later' : policyRefund > 0 ? 'refund ₹' + policyRefund + ' by ' + req.method : 'no refund, ₹' + (Number(b.advancePaid || 0) - Number(b.refunded || 0)) + ' kept'));
      if (g) return g;
    }
    if (req.refund != null && req.refund !== '' && Number(req.refund) !== policyRefund) {
      needOwner(me);
      refund = money(req.refund); if (isNaN(refund) || refund > Number(b.advancePaid || 0)) fail('invalid_amount');
      reason = text((reason ? reason + ' · ' : '') + 'Owner changed refund from ₹' + policyRefund + ' to ₹' + refund, 200);
    }
    if (refund > 0) {
      if (METHODS.indexOf(req.method) < 0) fail('method_required');
      var ref = text(req.ref, 40);
      if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
      db.add('payments', { id: id('P'), at: stamp(), stay: '', room: b.rooms, amount: -refund, method: req.method, note: 'Refund on cancellation', by: who(me, req), booking: b.id, ref: ref, voided: '' });
    }
    var kept = Number(b.advancePaid || 0) - Number(b.refunded || 0) - refund;
    db.set('bookings', b, { status: 'Cancelled', closedBy: who(me, req), closedAt: stamp(), closeKind: kind, closeWhy: why0, closeEdited: '', closeLog: closeLogAdd(b, who(me, req) + ': cancelled' + (kind ? ' (' + CLOSE_KINDS[kind] + ')' : '')),
      closeNote: text((kind ? CLOSE_KINDS[kind] + ' · ' : '') + (reason ? reason + ' · ' : '') + (b.status === 'Confirmed' || paidIn ? askDays(b) + ' days before check-in · refunded ₹' + refund + (kept > 0 ? ' · ₹' + kept + (kind === 'house' ? ' still to refund' : ' kept (policy)') : '') : 'Not confirmed'), 300) });
    recomputeBooking(b);
    if (stmtFor(b)) stmtKey(b, true); // the cancellation invoice + advance receipt link
    return { booking: bookingView(b, me) };
  };

  /* the guest changed their mind about cancelling (told us by phone): the request is taken off */
  api.bookingKeep = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    db.set('bookings', b, { cancelAsk: '', cancelWhy: '', closeLog: closeLogAdd(b, me.name + ': cancellation request removed, the booking stays') });
    return { booking: bookingView(b, me) };
  };
  /* ---- From the member app, signed in (called only by Code.gs with the phone of the session) ----
     Nothing paid: cancelled at once. Money paid or reported: a request to the front desk, and the policy counts from that moment. */
  function guestBooking(req) {
    if (!req._internal) fail('unknown_action');
    var b = find('bookings', 'id', String(req.id || '')) || fail('no_booking'); if (!b.phone || String(b.phone) !== String(req.phone)) fail('no_booking'); return b;
  }
  api.guestCancel = function (req) {
    var b = guestBooking(req);
    if (b.status !== 'Pending' && b.status !== 'Confirmed') fail('booking_closed');
    if (req.undo) { if (b.cancelAsk) db.set('bookings', b, { cancelAsk: '', cancelWhy: '', closeLog: closeLogAdd(b, 'Guest (member app): wants to keep the booking') }); return { state: 'kept' }; }
    if (!req.agree) fail('agree_required');
    var why = text(req.reason, 120);
    if (b.status === 'Pending' && !b.payRef && !(Number(b.advancePaid) > 0)) {
      db.set('bookings', b, { status: 'Cancelled', closedBy: 'Guest (member app)', closedAt: stamp(), closeKind: 'guest', closeWhy: why, closeEdited: '', closeLog: closeLogAdd(b, 'Guest (member app): cancelled'), closeNote: text('Guest cancelled in the member app' + (why ? ' · ' + why : '') + ' · Not confirmed', 300) });
      return { state: 'cancelled' };
    }
    if (!b.cancelAsk) db.set('bookings', b, { cancelAsk: stamp(), cancelWhy: why, closeLog: closeLogAdd(b, 'Guest (member app): asked to cancel' + (why ? ' · ' + why : '')) });
    return { state: 'asked' };
  };
  api._guestInfo = function (b) { return { fest: deskFestDate(b.checkin, b.checkout) && festNoRefund(b), refund: policyRefundOf(b), days: askDays(b), asked: b.cancelAsk || '', reported: b.status === 'Pending' && !!b.payRef, owed: closeKindOf(b) === 'house' ? heldOf(b) : 0, type: fitTypes(bookingTypes(b)).text || roomTypeKey(b.roomType) || b.roomType }; };

  api.bookingNoShow = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'); if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.status !== 'Confirmed') fail('booking_closed');
    if (b.checkin > today()) fail('not_arrival_day');
    db.set('bookings', b, { status: 'No-show', closedBy: me.name, closedAt: stamp(), closeKind: 'noshow', closeWhy: text(req.reason, 120), closeEdited: '', closeLog: closeLogAdd(b, me.name + ': guest did not come'), closeNote: text('No-show · advance ₹' + b.advancePaid + ' kept (policy) ' + text(req.reason, 120), 300) });
    stmtKey(b, true);
    return { booking: bookingView(b, me) };
  };

  /* Correct a cancellation later: who cancelled (guest / did not come / we cancelled / no advance), the date and the reason.
     Money does not move here: refunds are recorded or corrected on their own lines. The invoice and the messages are built from this. */
  api.bookingCloseEdit = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'); if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.status !== 'Cancelled' && b.status !== 'No-show') fail('not_cancelled');
    var kind = CLOSE_KINDS[req.kind] ? req.kind : fail('close_kind'), was = closeKindOf(b), why = text(req.reason, 160), oldDay = String(b.closedAt || today()).slice(0, 10), d = isYmd(req.date) ? req.date : oldDay;
    if (d > today()) fail('close_date');
    if (kind === 'noshow') {
      if (!b.confirmedAt) fail('not_confirmed_ns');
      if (b.checkin > today()) fail('not_arrival_day');
      if (d < b.checkin) d = b.checkin; // a no-show can only be closed on or after the arrival day
    }
    if (d < String(b.created || d).slice(0, 10)) fail('close_date');
    if (Number(b.advancePaid || 0) > 0) {
      var g = gate(me, 'bookingCloseEdit', req, 'Booking ' + b.id + ' · ' + b.guest + ': change the cancellation from "' + CLOSE_KINDS[was] + '" to "' + CLOSE_KINDS[kind] + '", date ' + dd(d));
      if (g) return g;
    }
    var log = who(me, req) + ': ' + (kind !== was ? '"' + CLOSE_KINDS[was] + '" changed to "' + CLOSE_KINDS[kind] + '"' : 'details corrected') + (d !== oldDay ? ', date ' + dd(oldDay) + ' → ' + dd(d) : '') + (why && why !== b.closeWhy ? ' · ' + why : '');
    db.set('bookings', b, { status: kind === 'noshow' ? 'No-show' : 'Cancelled', closeKind: kind, closeWhy: why, closedAt: d === oldDay ? b.closedAt || stamp() : d + ' 12:00', closeEdited: stamp(), closeLog: closeLogAdd(b, log) });
    db.set('bookings', b, { closeNote: closeText(b, kind, why) });
    recomputeBooking(b);
    if (stmtFor(b)) stmtKey(b, true);
    return { booking: bookingView(b, me) };
  };

  /* Reverse a cancellation or no-show. With an advance still with us (or a free stay) the booking is Confirmed again and holds its rooms;
     with nothing held it goes back to Pending, waiting for the advance. undo = refunds that were never really sent. */
  api.bookingReopen = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking'); if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.status !== 'Cancelled' && b.status !== 'No-show') fail('not_cancelled');
    if (String(b.checkout) <= today()) fail('stay_over');
    var undo = (Array.isArray(req.undo) ? req.undo : []).map(function (pid) { var p = find('payments', 'id', pid); if (!p || p.booking !== b.id || p.stay || p.voided || !(Number(p.amount) < 0)) fail('no_payment'); return p; });
    var back = undo.reduce(function (a, p) { return a - Number(p.amount); }, 0), held = heldOf(b) + back, conf = !!b.confirmedAt && (!!b.comp || held > 0), rooms = [];
    if (conf) {
      rooms = (Array.isArray(req.rooms) && req.rooms.length ? req.rooms.map(Number) : roomList(b.rooms)).filter(function (n, i, a) { return n && a.indexOf(n) === i; });
      if (!rooms.length || rooms.length !== Math.max(1, Number(b.roomsNeeded || 1))) fail('pick_rooms');
      rooms.forEach(function (n) { room(n); var c = roomClash(n, b.checkin, b.checkout, { booking: b.id }); if (c) clashFail(n, c); });
    }
    if (b.confirmedAt) {
      var g = gate(me, 'bookingReopen', req, 'Booking ' + b.id + ' · ' + b.guest + ': reverse the cancellation' + (conf ? ', confirmed again in room ' + rooms.join(', ') : ', back to pending') + (back > 0 ? ', refund of ₹' + back + ' was not sent' : ''));
      if (g) return g;
    }
    undo.forEach(function (p) { db.set('payments', p, { voided: 'Refund not sent, cancellation reversed by ' + who(me, req) + ' ' + stamp() }); });
    db.set('bookings', b, Object.assign({ status: conf ? 'Confirmed' : 'Pending', closedBy: '', closedAt: '', closeNote: '', closeKind: '', closeWhy: '', closeEdited: '',
      closeLog: closeLogAdd(b, who(me, req) + ': cancellation reversed, ' + (conf ? 'confirmed again in room ' + rooms.join(', ') : 'back to pending') + (back > 0 ? ' (refund of ₹' + back + ' was not sent)' : '') + (text(req.reason, 160) ? ' · ' + text(req.reason, 160) : '')) },
      conf ? { rooms: rooms.join(', '), roomsNeeded: rooms.length } : { rooms: '', confirmedBy: '', confirmedAt: '' }));
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  /* Share one amount over rooms by what each room costs: paid in full = every room gets exactly its own price; part paid = the same part of each room.
     Whole rupees; anything above the total goes on the first room. */
  function shareOut(amt, costs) {
    var tot = costs.reduce(function (a, c) { return a + c; }, 0), use = Math.min(amt, tot), left = use;
    var out = costs.map(function (c) { var x = tot > 0 ? Math.floor(use * c / tot) : 0; left -= x; return x; });
    out.forEach(function (x, i) { var add = Math.min(left, costs[i] - x); if (add > 0) { out[i] += add; left -= add; } });
    out[0] += left + (amt - use);
    return out;
  }
  /* Guest arrives: one stay per room; the advance moves onto the room bills by each room's own price. */
  api.bookingCheckIn = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status !== 'Confirmed') fail('booking_closed');
    if (b.comp === DESK_HOLD) fail('hold_details');
    if (b.checkin > today()) fail('too_early');
    var rooms = roomList(b.rooms);
    rooms.forEach(function (n) { var r = room(n); if (r.status !== 'Ready') fail(r.status === 'Occupied' ? 'room_occupied' : 'room_not_clean'); });
    var cin = b.checkin < today() ? today() : b.checkin;
    if (dayNum(b.checkout) <= dayNum(cin)) fail('bad_dates');
    var left = Number(b.advancePaid || 0) - Number(b.refunded || 0), guestsLeft = Number(b.guests);
    var made = [];
    memberSync(b);
    /* rooms of different types on the usual / member price: each room is billed at its own type's price */
    var rt0 = roomTypes(rooms), split = !b.comp && rt0.some(function (k) { return k !== rt0[0]; }) && bookingAuto(b), avg0 = stdRate(rt0, b.checkin, b.checkout);
    var r1 = ratesOf(b);
    var rateOf = function (i) { return b.comp ? 0 : r1 && r1[rt0[i]] > 0 ? r1[rt0[i]] : split && avg0 ? Math.round(Number(b.rate) * stdRate([rt0[i]], b.checkin, b.checkout) / avg0) : b.rate; };
    var noteMem = isMemNote(b.rateNote) ? ' · ' + b.rateNote : '';
    var nn0 = nightsBetween(cin, b.checkout), gr = rooms.map(function (n, i) { return Number(rateOf(i)) * nn0; }), grT = gr.reduce(function (a, x) { return a + x; }, 0), dLeft = b.discKind === 'amt' ? Math.min(Number(b.discount) || 0, grT) : 0, dAll = dLeft;
    var discFor = function (i) { if (b.discKind !== 'amt') return Number(b.discVal) || 0; var d = i === rooms.length - 1 ? dLeft : Math.min(dLeft, grT ? Math.floor(dAll * gr[i] / grT) : 0); dLeft -= d; return d; };
    var made2 = [];
    rooms.forEach(function (n, i) {
      var g = Math.min(DESK_MAX_GUESTS, Math.max(1, Math.ceil(guestsLeft / (rooms.length - i)))); guestsLeft -= g;
      var s = db.add('stays', { id: id('S'), room: n, guest: b.guest, phone: b.phone, guests: g, checkin: cin, checkout: b.checkout, nights: nightsBetween(cin, b.checkout),
        rate: rateOf(i), discKind: b.discKind || '', discVal: discFor(i), rateNote: 'Booking ' + b.id + (rooms.length > 1 ? ' · ' + rooms.length + ' rooms' : '') + noteMem, status: 'In house', roomTotal: 0, extras: 0, paid: 0, balance: 0,
        notes: b.notes, inBy: me.name, inAt: stamp(), outBy: '', outAt: '', booking: b.id, comp: b.comp || '', compRef: b.comp ? b.compRef || '' : '', waOk: b.waOk === 'Yes' ? 'Yes' : 'No', waOffers: 'No' });
      recompute(s); made2.push(s);
      db.set('rooms', room(n), { status: 'Occupied', stay: s.id, updated: stamp(), by: me.name });
      freeWater(n, me.name, s.id);
      if (i === 0) welcomeMsgs(s);
      made.push(s.id);
    });
    if (left > 0) shareOut(left, made2.map(function (s) { return Math.max(0, Number(s.roomTotal) || 0); })).forEach(function (share, i) {
      var s = made2[i]; if (!(share > 0)) return;
      db.add('payments', { id: id('P'), at: stamp(), stay: s.id, room: s.room, amount: share, method: FROM_ADV, note: 'Advance from booking ' + b.id, by: me.name, booking: b.id, ref: '' });
      recompute(s);
    });
    db.set('bookings', b, { status: 'Checked in', closedBy: me.name, closedAt: stamp(), closeNote: 'Checked in to room ' + rooms.join(', ') });
    return { stays: made, booking: bookingView(b, me) };
  };

  /* Give back part or all of a booking advance without cancelling (e.g. fewer rooms needed, paid twice). */
  api.bookingRefund = function (req) {
    var me = auth(req); needMgr(me);
    var b = find('bookings', 'id', req.id) || fail('no_booking');
    if (b.status === 'Pending') fail('booking_closed');
    if (b.status === 'Checked in') fail('refund_from_room');
    var amt = money(req.amount); if (!(amt > 0)) fail('invalid_amount');
    if (amt > Number(b.advancePaid || 0) - Number(b.refunded || 0)) fail('refund_too_much');
    if (METHODS.indexOf(req.method) < 0) fail('method_required');
    var ref = text(req.ref, 40);
    if ((req.method === 'UPI' || req.method === 'Bank transfer') && !ref) fail('ref_required');
    if (!text(req.reason, 200)) fail('reason_required');
    var g = gate(me, 'bookingRefund', req, 'Booking ' + b.id + ' · ' + b.guest + ': refund ₹' + amt + ' of the advance by ' + req.method + (ref ? ' (' + ref + ')' : ''));
    if (g) return g;
    db.add('payments', { id: id('P'), at: stamp(), stay: '', room: b.rooms, amount: -amt, method: req.method, note: 'Refund: ' + text(req.reason, 120), by: who(me, req), booking: b.id, ref: ref, voided: '' });
    recomputeBooking(b);
    return { booking: bookingView(b, me) };
  };

  /* ================= Sales report (Owner only) ================= */
  /* Sales = room + extras of stays, counted in the month the guest checked out.
     Collected = money received (net of refunds), counted on the day it was received. */
  api.report = function (req) {
    var me = auth(req); needArea(me, 'reports');
    var year = String(req.year || today().slice(0, 4)).replace(/\D/g, '').slice(0, 4);
    var nRooms = db.all('rooms').length || 11, years = {};
    function blank(m) { return { month: m, rooms: 0, extras: 0, sales: 0, nights: 0, stays: 0, guests: 0, collected: 0, refunds: 0, byMethod: {}, occupancy: 0, adr: 0 }; }
    var months = []; for (var i = 1; i <= 12; i++) months.push(blank(i));
    var items = {};
    db.all('stays').forEach(function (st) {
      if (st.status !== 'Checked out' || !st.checkout) return;
      var y = String(st.checkout).slice(0, 4); years[y] = 1;
      if (y !== year) return;
      var mo = months[Number(String(st.checkout).slice(5, 7)) - 1];
      mo.rooms += Number(st.roomTotal || 0); mo.extras += Number(st.extras || 0); mo.nights += Number(st.nights || 0); mo.stays++; mo.guests += Number(st.guests || 0);
    });
    db.all('charges').forEach(function (c) {
      if (c.removed || String(c.at).slice(0, 4) !== year) return;
      var k = c.item; items[k] = items[k] || { item: k, qty: 0, free: 0, amount: 0 };
      if (c.free === 'Yes') items[k].free += Number(c.qty || 0); else { items[k].qty += Number(c.qty || 0); items[k].amount += Number(c.total || 0); }
    });
    db.all('payments').forEach(function (p) {
      if (p.voided || p.method === FROM_ADV || !p.at) return;
      var y = String(p.at).slice(0, 4); years[y] = 1;
      if (y !== year) return;
      var mo = months[Number(String(p.at).slice(5, 7)) - 1], a = Number(p.amount || 0);
      if (a >= 0) mo.collected += a; else mo.refunds += -a;
      mo.byMethod[p.method] = (mo.byMethod[p.method] || 0) + a;
    });
    db.all('summary').forEach(function (r) { // months whose records moved to the archive Sheet
      var y = String(r.month).slice(0, 4); years[y] = 1; if (y !== year) return;
      var mo = months[Number(String(r.month).slice(5, 7)) - 1];
      ['rooms', 'extras', 'nights', 'stays', 'guests', 'collected', 'refunds'].forEach(function (f) { mo[f] += Number(r[f] || 0); });
      var bm = jsonOr(r.byMethod, {}); Object.keys(bm).forEach(function (m) { mo.byMethod[m] = (mo.byMethod[m] || 0) + bm[m]; });
      var it = jsonOr(r.items, {}); Object.keys(it).forEach(function (k) { var t = items[k] = items[k] || { item: k, qty: 0, free: 0, amount: 0 }; t.qty += it[k].qty; t.free += it[k].free; t.amount += it[k].amount; });
    });
    var tot = blank(0); tot.byMethod = {};
    months.forEach(function (mo) {
      mo.sales = mo.rooms + mo.extras;
      var dim = new Date(Date.UTC(Number(year), mo.month, 0)).getUTCDate();
      mo.occupancy = Math.round(mo.nights / (nRooms * dim) * 1000) / 10;
      mo.adr = mo.nights ? Math.round(mo.rooms / mo.nights) : 0;
      ['rooms', 'extras', 'sales', 'nights', 'stays', 'guests', 'collected', 'refunds'].forEach(function (k) { tot[k] += mo[k]; });
      Object.keys(mo.byMethod).forEach(function (k) { tot.byMethod[k] = (tot.byMethod[k] || 0) + mo.byMethod[k]; });
    });
    var leap = Number(year) % 4 === 0 && (Number(year) % 100 !== 0 || Number(year) % 400 === 0);
    tot.occupancy = Math.round(tot.nights / (nRooms * (leap ? 366 : 365)) * 1000) / 10;
    tot.adr = tot.nights ? Math.round(tot.rooms / tot.nights) : 0;
    years[today().slice(0, 4)] = 1;
    var bk = db.all('bookings').filter(function (b) { return String(b.created).slice(0, 4) === year; });
    return { year: year, years: Object.keys(years).sort().reverse(), months: months, total: tot, rooms: nRooms,
      items: Object.keys(items).map(function (k) { return items[k]; }).sort(function (a, b) { return b.amount - a.amount; }),
      bookings: { made: bk.length, cancelled: bk.filter(function (b) { return b.status === 'Cancelled'; }).length, noShow: bk.filter(function (b) { return b.status === 'No-show'; }).length },
      partial: today().slice(0, 4) === year };
  };

  /* ================= Approvals ================= */
  var APPROVABLE = ['laundryEdit', 'laundryDelete', 'editCharge', 'refund', 'voidPayment', 'payAmount', 'payEdit', 'updateStay', 'bookingUpdate', 'discount', 'bookingCancel', 'bookingCloseEdit', 'bookingReopen', 'bookingRefund', 'undoCheckout', 'undoCheckin', 'shift'];
  function reqView(r) { return { id: r.id, at: r.at, by: r.by, type: r.type, summary: r.summary, reason: r.reason, status: r.status, decidedBy: r.decidedBy, decidedAt: r.decidedAt, decisionNote: r.decisionNote }; }
  api.requests = function (req) {
    var me = auth(req); needMgr(me);
    var all = db.all('requests').slice().reverse();
    if (!canApprove(me)) all = all.filter(function (r) { return r.by === me.name; });
    return { pending: all.filter(function (r) { return r.status === 'Pending'; }).map(reqView),
      done: all.filter(function (r) { return r.status !== 'Pending'; }).slice(0, 30).map(reqView), canApprove: canApprove(me) };
  };
  api.requestDecide = function (req) {
    var me = auth(req); needApprover(me);
    var r = find('requests', 'id', req.id) || fail('no_request');
    if (r.status !== 'Pending') fail('request_done');
    var note = text(req.note, 200);
    if (req.approve) {
      if (APPROVABLE.indexOf(r.type) < 0) fail('unknown_action');
      var payload = JSON.parse(r.payload || '{}');
      payload.token = req.token; payload._for = r.by; payload._approvedReq = r.id;
      api[r.type](payload); // runs as the approver; errors leave the request pending
      db.set('requests', r, { status: 'Approved', decidedBy: me.name, decidedAt: stamp(), decisionNote: note });
    } else {
      db.set('requests', r, { status: 'Rejected', decidedBy: me.name, decidedAt: stamp(), decisionNote: note || 'Not approved' });
    }
    return api.requests(req);
  };

  /* Calendar: every room, what holds it on each day from `from` for `days` days. */
  api.calendar = function (req) {
    var me = auth(req), mgr = isMgr(me);
    var from = isYmd(req.from) ? req.from : today(), days = Math.min(62, Math.max(1, Math.round(Number(req.days || 31)))), to = addDays(from, days);
    function nm(g) { return !can(me, 'guest') ? '' : mgr ? g : String(g || '').split(/\s+/)[0]; }
    var bars = [];
    db.all('stays').forEach(function (s) {
      var end = s.status === 'In house' && s.checkout < today() ? today() : s.checkout; // a guest leaving today does not hold tonight (owner, 30 Dec 2026)
      if ((s.status === 'In house' || s.status === 'Checked out') && overlaps(s.checkin, end, from, to))
        legsOf(s).forEach(function (g, i, L) { // one bar for each room of the stay
          var to2 = i === L.length - 1 ? end : g.to; if (!(g.from < to2) || !overlaps(g.from, to2, from, to)) return;
          var b = { room: g.room, kind: s.status === 'In house' ? 'stay' : 'past', id: s.id, guest: nm(s.guest), guests: s.guests, from: g.from, to: to2 };
          if (L.length > 1) { b.shift = [i && L[i - 1].nights > 0 ? 'from room ' + L[i - 1].room : '', i < L.length - 1 ? 'to room ' + L[i + 1].room : ''].filter(Boolean).join(', then '); if (!g.done) b.planned = true; }
          bars.push(b);
        });
    });
    db.all('bookings').forEach(function (b) {
      if (b.status === 'Confirmed' && overlaps(b.checkin, b.checkout, from, to))
        roomList(b.rooms).forEach(function (n) { bars.push({ room: n, kind: 'booked', id: b.id, guest: nm(b.guest), guests: b.guests, from: b.checkin, to: b.checkout, comp: b.comp || '' }); });
    });
    var pending = db.all('bookings').filter(function (b) { return b.status === 'Pending' && overlaps(b.checkin, b.checkout, from, to); }).map(function (b) { return bookingView(b, me); });
    var rooms = db.all('rooms').map(function (r) { return { room: r.room, type: r.type, beds: r.beds, status: r.status }; }).sort(function (a, b) { return a.room - b.room; });
    return { from: from, days: days, today: today(), rooms: rooms, bars: bars, pending: pending, site: mgr ? siteShowFrom(siteShowGet(), from, to) : {} };
  };

  /* remember which action is running, so auth() can keep the laundry team to their own screen */
  Object.keys(api).forEach(function (k) {
    if (k.charAt(0) === '_') return;
    var f = api[k];
    api[k] = function (req) { var was = curAction; curAction = curAction || k; try { return f(req); } finally { curAction = was; } };
  });
  return api;
}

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

/* ------------------------------------------------------------------ */
/* Google Sheet storage for the staff app                              */
/* ------------------------------------------------------------------ */

function deskDb_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), cache = {};
  var checked = {}, rowOk = {};
  function sh(t) {
    var def = DESK_SCHEMA[t], s = ss.getSheetByName(def.sheet);
    if (!s) {
      if (t !== 'bills' && t !== 'billpdfs' && !def.lazy) throw new Error('not_setup');
      s = ss.insertSheet(def.sheet); s.appendRow(def.cols.map(function (c) { return c[1]; }));
      s.getRange(1, 1, 1, def.cols.length).setFontWeight('bold').setBackground('#1b1714').setFontColor('#e0be7a'); s.setFrozenRows(1);
      def.cols.forEach(function (c, j) { if (c[2] === 's') s.getRange(1, j + 1, s.getMaxRows(), 1).setNumberFormat('@'); });
      if (def.hidden) s.hideSheet();
    }
    if (!checked[t]) { // add headings for columns added in newer versions
      checked[t] = true;
      var have = s.getLastColumn();
      if (have < def.cols.length) {
        s.getRange(1, have + 1, 1, def.cols.length - have).setValues([def.cols.slice(have).map(function (c) { return c[1]; })])
          .setFontWeight('bold').setBackground('#1b1714').setFontColor('#e0be7a');
        def.cols.forEach(function (c, j) { if (j >= have && c[2] === 's') s.getRange(1, j + 1, s.getMaxRows(), 1).setNumberFormat('@'); });
      }
    }
    return s;
  }
  function read(v, type) {
    if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kolkata', type === 'd' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
    if (type === 'n') return v === '' || v == null ? 0 : Number(v);
    return v == null ? '' : String(v);
  }
  function colIndex(t, key) {
    var c = DESK_SCHEMA[t].cols;
    for (var j = 0; j < c.length; j++) if (c[j][0] === key) return j;
    return -1;
  }
  return {
    all: function (t) {
      if (cache[t]) return cache[t];
      var hit = deskTblGet_(t); if (hit) return (cache[t] = hit);
      var ver = deskTblVer_(t);
      var s = sh(t), c = DESK_SCHEMA[t].cols, n = s.getLastRow(), out = [];
      if (n > 1) s.getRange(2, 1, n - 1, c.length).getValues().forEach(function (r, i) {
        var o = { _r: i + 2 };
        c.forEach(function (col, j) { o[col[0]] = read(r[j], col[2]); });
        out.push(o);
      });
      cache[t] = out;
      deskTblPut_(t, ver, out);
      return out;
    },
    add: function (t, o) {
      var s = sh(t), c = DESK_SCHEMA[t].cols;
      this.all(t);
      s.appendRow(c.map(function (col) { var v = o[col[0]]; return v === undefined ? '' : v; }));
      o._r = s.getLastRow();
      SpreadsheetApp.flush(); deskTblBump_(t); // new version only once the Sheet really has the row
      cache[t].push(o);
      return o;
    },
    set: function (t, o, patch) {
      if (o._old) throw new Error('old_record'); // records in the archive Sheet are read-only
      var s = sh(t);
      if (!rowOk[t + o._r]) { // rows can move if someone deletes a row in the Sheet: check the row still holds this record
        var k0 = DESK_SCHEMA[t].cols[0], got = read(s.getRange(o._r, 1).getValue(), k0[2]);
        if (String(got) !== String(o[k0[0]])) {
          var col = s.getRange(2, 1, Math.max(1, s.getLastRow() - 1), 1).getValues(), at = -1;
          for (var i = 0; i < col.length; i++) if (String(read(col[i][0], k0[2])) === String(o[k0[0]])) { at = i + 2; break; }
          if (at < 0) throw new Error('busy_retry');
          o._r = at;
        }
        rowOk[t + o._r] = true;
      }
      Object.keys(patch).forEach(function (k) {
        var j = colIndex(t, k); if (j < 0) return;
        o[k] = patch[k];
        s.getRange(o._r, j + 1).setValue(patch[k]);
      });
      SpreadsheetApp.flush(); deskTblBump_(t);
    },
    /* move old records to the archive Sheet (checked row by row first; then removed from this Sheet) */
    moveOut: function (t, rows) {
      if (!rows || !rows.length) return 0;
      var s = sh(t), c = DESK_SCHEMA[t].cols, n = s.getLastRow();
      var now = n > 1 ? s.getRange(2, 1, n - 1, c.length).getValues() : [];
      var ok = rows.every(function (o) {
        var r = now[o._r - 2]; if (!r) return false;
        return c.every(function (col, j) { return String(read(r[j], col[2])) === String(o[col[0]] == null ? '' : o[col[0]]); });
      });
      if (!ok) { deskTblBump_(t); cache[t] = null; return 0; } // the Sheet changed under us: try again next night
      var arch = deskArchiveTab_(t);
      arch.getRange(arch.getLastRow() + 1, 1, rows.length, c.length).setValues(rows.map(function (o) { return c.map(function (col) { var v = o[col[0]]; return v == null ? '' : v; }); }));
      SpreadsheetApp.flush();
      var nums = rows.map(function (o) { return o._r; }).sort(function (a, b) { return b - a; });
      for (var i = 0; i < nums.length;) { // delete runs of rows from the bottom up
        var end = nums[i], start = end; i++;
        while (i < nums.length && nums[i] === start - 1) { start = nums[i]; i++; }
        s.deleteRows(start, end - start + 1);
      }
      SpreadsheetApp.flush(); deskTblBump_(t); cache[t] = null;
      return rows.length;
    },
    /* look up one record in the archive Sheet by its first column (e.g. an old bill opened from its QR code) */
    findOld: function (t, key, field) {
      var id = PropertiesService.getScriptProperties().getProperty('ARCHIVE_SS'); if (!id || !key) return null;
      try {
        var tab = SpreadsheetApp.openById(id).getSheetByName(DESK_SCHEMA[t].sheet); if (!tab) return null;
        var j0 = field ? colIndex(t, field) : 0; if (j0 < 0) return null;
        var hits = tab.getRange(1, j0 + 1, tab.getLastRow(), 1).createTextFinder(String(key)).matchEntireCell(true).findAll(); if (!hits.length) return null;
        var hit = hits[hits.length - 1];
        var c = DESK_SCHEMA[t].cols, r = tab.getRange(hit.getRow(), 1, 1, c.length).getValues()[0], o = {};
        c.forEach(function (col, j) { o[col[0]] = read(r[j], col[2]); });
        o._old = true;
        return o;
      } catch (e) { return null; }
    },
    kvGet: function (k) { return CacheService.getScriptCache().get('desk_' + k); },
    kvSet: function (k, v, sec) { CacheService.getScriptCache().put('desk_' + k, String(v), sec || 600); }
  };
}

/* ---- fast reads: each table is kept in the script cache (in pieces) and re-read from the Sheet only after a change ----
   Every write gives the table a new version, so a stale copy is never used. Edits made by hand in the Sheet clear it (onEdit),
   and "Nikadi → Refresh staff app data" clears everything. */
var DESK_NOCACHE_ = { billpdfs: 1 };
function deskTblVer_(t) {
  var c = CacheService.getScriptCache(), v = c.get('dv_' + t);
  if (!v) { v = String(Date.now()) + Math.floor(Math.random() * 1e6); c.put('dv_' + t, v, 21600); }
  return v;
}
function deskTblBump_(t) { try { CacheService.getScriptCache().put('dv_' + t, String(Date.now()) + Math.floor(Math.random() * 1e6), 21600); } catch (e) {} }
function deskTblKey_(t, v) { return 'dt_' + t + '_' + DESK_SCHEMA[t].cols.length + '_' + v; }
function deskTblGet_(t) {
  if (DESK_NOCACHE_[t]) return null;
  try {
    var c = CacheService.getScriptCache(), v = c.get('dv_' + t); if (!v) return null;
    var k = deskTblKey_(t, v), head = c.get(k); if (!head) return null;
    var n = Number(head), keys = []; for (var i = 0; i < n; i++) keys.push(k + '_' + i);
    var got = n ? c.getAll(keys) : {}, txt = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; txt += got[keys[j]]; }
    return n ? JSON.parse(txt) : [];
  } catch (e) { return null; }
}
function deskTblPut_(t, v, rows) {
  if (DESK_NOCACHE_[t]) return;
  try {
    var txt = JSON.stringify(rows), size = 90000, parts = {}, k = deskTblKey_(t, v), n = Math.ceil(txt.length / size);
    if (txt.length > 2400000) return;
    for (var i = 0; i < n; i++) parts[k + '_' + i] = txt.slice(i * size, (i + 1) * size);
    var c = CacheService.getScriptCache();
    if (n) c.putAll(parts, 21600);
    c.put(k, String(n), 21600);
  } catch (e) {}
}
/* a hand edit in the Sheet: forget the cached copy of that tab */
function deskSheetEdited_(sheetName) {
  Object.keys(DESK_SCHEMA).forEach(function (t) { if (!sheetName || DESK_SCHEMA[t].sheet === sheetName) deskTblBump_(t); });
}
function deskRefreshData() { deskSheetEdited_(''); SpreadsheetApp.getActive().toast('Staff app will read the Sheet fresh now.'); }

/* The archive Sheet: "Nikadi Records Archive" in the Nikadi Guest House Records folder, same tab names as this Sheet. */
function deskArchiveSS_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ARCHIVE_SS'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('Nikadi Records Archive');
    try { DriveApp.getFileById(ss.getId()).moveTo(deskArchiveRoot_()); } catch (e) {}
    p.setProperty('ARCHIVE_SS', ss.getId());
  }
  return ss;
}
function deskArchiveTab_(t) {
  var ss = deskArchiveSS_(), def = DESK_SCHEMA[t], tab = ss.getSheetByName(def.sheet);
  if (!tab) {
    tab = ss.insertSheet(def.sheet); tab.getRange(1, 1, 1, def.cols.length).setValues([def.cols.map(function (c) { return c[1]; })]).setFontWeight('bold'); tab.setFrozenRows(1);
    def.cols.forEach(function (c, j) { if (c[2] === 's') tab.getRange(1, j + 1, tab.getMaxRows(), 1).setNumberFormat('@'); });
    var first = ss.getSheetByName('Sheet1'); if (first && ss.getSheets().length > 1) ss.deleteSheet(first);
  }
  return tab;
}
/** Sheet menu "Nikadi → Move old records to the archive now" (also runs by itself every night). */
function deskArchiveNow() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var r = deskTimerCore_()._archiveOld({ force: true }), m = r.moved || {}, n = Object.keys(m).reduce(function (a, k) { return a + m[k]; }, 0);
    try { SpreadsheetApp.getActive().toast(n ? n + ' old records moved to "Nikadi Records Archive".' : 'Nothing old enough to move yet (kept: the last ' + 13 + ' months).'); } catch (e) {}
    return r;
  } finally { lock.releaseLock(); }
}

/** Called by doPost in Code.gs for every action that starts with "desk". */
function deskHandle_(req) {
  var name = String(req.action).slice(4);
  name = name.charAt(0).toLowerCase() + name.slice(1);
  var clean = {};
  Object.keys(req).forEach(function (k) { if (k.charAt(0) !== '_') clean[k] = req[k]; }); // private flags only from inside the script
  var api = deskCore(deskDb_(), { onCheckout: typeof memberStayPoints_ === 'function' ? memberStayPoints_ : null,
    memberInfo: typeof memberDesk_ === 'function' ? memberDesk_ : null,
    membersAll: typeof membersAdmin_ === 'function' ? membersAdmin_ : null,
    memberEdit: typeof memberAdminEdit_ === 'function' ? memberAdminEdit_ : null,
    hash: typeof hash_ === 'function' ? hash_ : null,
    memberHistory: typeof history_ === 'function' ? function (ph) { return history_(String(ph), 300); } : null,
    memberTxAll: typeof history_ === 'function' ? function () { return history_(null, 200000); } : null,
    membersUpper: typeof membersUpper_ === 'function' ? membersUpper_ : null,
    memberByToken: typeof sessionGet_ === 'function' ? function (tk) { return sessionGet_(tk, 'member'); } : null,
    onStayChange: typeof memberStayAdjust_ === 'function' ? memberStayAdjust_ : null,
    onCheckoutUndo: typeof memberCheckoutUndo_ === 'function' ? memberCheckoutUndo_ : null,
    newId: function () { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); },
    waReady: deskWaReady_, waInfo: deskWaInfo_, waSave: deskWaSave_, gstInfo: deskGstInfo_, gstSave: deskGstSave_, gstFetch: deskGstFetch_, waSend: deskWaSend_, claim: typeof nkClaim_ === 'function' ? nkClaim_ : null,
    savePhoto: deskSavePhoto_, getPhoto: deskGetPhoto_, stayFolder: deskStayFolder_, trashFile: deskTrash_,
    changeLog: typeof nkChangeLog_ === 'function' && typeof CTX !== 'undefined' && CTX ? nkChangeLog_ : null,
    sendBill: deskSendBill_, ownBillFile: deskOwnBillFile_, laundryFile: deskLaundryFile_, alert: typeof nkAlert_ === 'function' ? nkAlert_ : null, waReply: typeof waStaffReply_ === 'function' && typeof ycReady_ === 'function' && ycReady_() ? waStaffReply_ : null });
  if (name.charAt(0) === '_' || !api.hasOwnProperty(name)) throw new Error('unknown_action');
  var out = api[name](clean);
  if (typeof DESK_NO_LOCK_ !== 'undefined' && DESK_NO_LOCK_) return out; // read-only call without the lock: leave the bill timer to locked calls
  try { // send bills that are due (at most every 10 minutes), so emails go out even without the timer
    var c = CacheService.getScriptCache();
    var now1 = /^(checkIn|bookingConfirm|bookingCheckIn)$/.test(name); // check-in / booking confirmed: the WhatsApp welcome goes out right away
    if (now1 || !c.get('desk_due_check')) { c.put('desk_due_check', '1', 120); api._sendDue({ waOnly: true }); } // only quick WhatsApp messages here; bills go by the 15-minute timer
  } catch (e) {}
  return out;
}

/** Timer: emails bills 12 hours after check-out. Set in Apps Script → Triggers → sendDueBills → Time-driven → every 15 minutes. */
function sendDueBills() {
  if (PropertiesService.getScriptProperties().getProperty('NK_LIVE') === '1') { // the new server does the bills now: only the weekly backup here
    var h0 = +Utilities.formatDate(new Date(), 'Asia/Kolkata', 'H'), d0 = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'u');
    if (h0 >= 3 && h0 < 5 && d0 === '7') try { deskWeeklyBackup_(); } catch (e) { deskAlert_('Weekly backup failed', e); }
    return;
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var core = deskTimerCore_();
    try { core._sendDue({ archive: true, limit: 8 }); } catch (e) { deskAlert_('Bills / WhatsApp timer failed', e); }
    var h = +Utilities.formatDate(new Date(), 'Asia/Kolkata', 'H'), dow = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'u');
    if (h >= 2 && h < 5) try { core._archiveOld(); } catch (e) { deskAlert_('Night archive of old records failed', e); } // once a night: move old records out so the app stays fast
    if (h >= 3 && h < 5 && dow === '7') try { deskWeeklyBackup_(); } catch (e) { deskAlert_('Weekly backup failed', e); } // Sunday night
  } finally { lock.releaseLock(); }
}

function deskAlert_(subject, e) { console.error(subject, e); if (typeof nkAlert_ === 'function') nkAlert_(subject, typeof nkErr_ === 'function' ? nkErr_(e) : String(e)); }
/** Weekly backup (Sunday night, or menu "Nikadi → Back up now"): a full copy of this Sheet in
    Drive "Nikadi Guest House Records / Backups", named with the date. The last 8 copies are kept. */
function deskWeeklyBackup_(force) {
  var p = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  if (!force && p.getProperty('LAST_BACKUP') === day) return '';
  var folder = deskCachedFolder_('ARCH_BACKUPS', function () { return deskChild_(deskArchiveRoot_(), 'Backups'); });
  var ss = SpreadsheetApp.getActiveSpreadsheet(), copy = DriveApp.getFileById(ss.getId()).makeCopy('Nikadi backup ' + day + ' · ' + ss.getName(), folder);
  p.setProperty('LAST_BACKUP', day);
  var all = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (/^Nikadi backup /.test(f.getName())) all.push(f); }
  all.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  all.slice(8).forEach(function (f) { try { f.setTrashed(true); } catch (e) {} });
  return copy.getUrl();
}
function deskBackupNow() {
  var url = deskWeeklyBackup_(true);
  try { SpreadsheetApp.getActive().toast('Backup saved in Drive → Nikadi Guest House Records → Backups.'); } catch (e) {}
  return url;
}
function deskTimerCore_() {
  return deskCore(deskDb_(), { sendBill: deskSendBill_, waReady: deskWaReady_, waSend: deskWaSend_, claim: typeof nkClaim_ === 'function' ? nkClaim_ : null, alert: typeof nkAlert_ === 'function' ? nkAlert_ : null,
    memberInfo: typeof memberDesk_ === 'function' ? memberDesk_ : null,
    membersAll: typeof membersAdmin_ === 'function' ? membersAdmin_ : null,
    memberEdit: typeof memberAdminEdit_ === 'function' ? memberAdminEdit_ : null,
    hash: typeof hash_ === 'function' ? hash_ : null,
    memberHistory: typeof history_ === 'function' ? function (ph) { return history_(String(ph), 300); } : null,
    memberTxAll: typeof history_ === 'function' ? function () { return history_(null, 200000); } : null,
    archive: deskArchive_, stayFolder: deskStayFolder_, trashFile: deskTrash_, laundryFile: deskLaundryFile_ });
}

/* ---------------- WhatsApp (Meta WhatsApp Cloud API) ----------------
   The owner saves the Phone number ID and a permanent access token in the staff app (Settings → WhatsApp).
   They are kept in this script's private Script Properties, not in the sheet. */
var WA_API = 'https://graph.facebook.com/v21.0/';
function deskWaProps_() { var p = PropertiesService.getScriptProperties(); return { phoneId: p.getProperty('WA_PHONE_ID') || '', token: p.getProperty('WA_TOKEN') || '' }; }
function deskWaReady_() { if (typeof ycReady_ === 'function' && ycReady_()) return true; var w = deskWaProps_(); return !!(w.phoneId && w.token); }
function deskWaInfo_() { var w = deskWaProps_(); return { phoneId: w.phoneId, hasToken: !!w.token }; }
function deskWaSave_(o) {
  var p = PropertiesService.getScriptProperties();
  if (o.clear) { p.deleteProperty('WA_PHONE_ID'); p.deleteProperty('WA_TOKEN'); return; }
  if (o.phoneId) { if (!/^\d{6,30}$/.test(o.phoneId)) throw new Error('bad_phone_id'); p.setProperty('WA_PHONE_ID', o.phoneId); }
  if (o.token) { if (o.token.length < 40) throw new Error('bad_token'); p.setProperty('WA_TOKEN', o.token); }
}
/* GST number → company name and address (gstinapi.in). The key is the owner's, kept in the private settings, never sent back to the app. */
function deskGstInfo_() { var p = PropertiesService.getScriptProperties(); return { hasKey: !!p.getProperty('GST_API_KEY'), left: p.getProperty('GST_LEFT') || '' }; }
function deskGstSave_(key) { var p = PropertiesService.getScriptProperties(); p.deleteProperty('GST_LEFT'); if (key) p.setProperty('GST_API_KEY', key); else p.deleteProperty('GST_API_KEY'); }
function deskGstFetch_(gstin) {
  var p = PropertiesService.getScriptProperties();
  var r = UrlFetchApp.fetch('https://www.gstinapi.in/v1/gstin/' + gstin, { headers: { 'x-api-key': p.getProperty('GST_API_KEY') }, muteHttpExceptions: true }), j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (j.credits_remaining != null) p.setProperty('GST_LEFT', String(j.credits_remaining));
  return { code: r.getResponseCode(), data: j.success && j.data || null };
}
function deskWaCall_(path, opts) {
  var w = deskWaProps_();
  opts = opts || {}; opts.headers = { Authorization: 'Bearer ' + w.token }; opts.muteHttpExceptions = true;
  var r = UrlFetchApp.fetch(WA_API + path, opts), j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (r.getResponseCode() >= 300 || j.error) throw new Error('WhatsApp: ' + (j.error ? (j.error.error_user_msg || j.error.message || '') + (j.error.code ? ' (' + j.error.code + ')' : '') : 'HTTP ' + r.getResponseCode()));
  return j;
}
/** Sends an approved template. params fill {{1}}, {{2}}… in the body; pdf (base64) goes as the document header. */
function deskWaSend_(template, to10, params, pdf, fileName, url, lang) {
  if (typeof ycReady_ === 'function' && ycReady_()) return ycDeskSend_(template, to10, params, pdf, fileName, url, lang); // YCloud (same number as the phone app)
  var w = deskWaProps_(); if (!w.phoneId || !w.token) throw new Error('wa_not_connected');
  var comps = [];
  if (pdf) {
    var blob = Utilities.newBlob(Utilities.base64Decode(pdf), 'application/pdf', fileName || 'bill.pdf');
    var media = deskWaCall_(w.phoneId + '/media', { method: 'post', payload: { file: blob, type: 'application/pdf', messaging_product: 'whatsapp' } });
    comps.push({ type: 'header', parameters: [{ type: 'document', document: { id: media.id, filename: fileName || 'bill.pdf' } }] });
  } else if (template === 'nikadi_bill') throw new Error('no_pdf');
  if (params && params.length) comps.push({ type: 'body', parameters: params.map(function (t) { return { type: 'text', text: String(t) }; }) });
  var body = { messaging_product: 'whatsapp', to: phoneIntl_(to10).slice(1), type: 'template',
    template: { name: template, language: { code: lang || 'en' }, components: comps } };
  var j = deskWaCall_(w.phoneId + '/messages', { method: 'post', contentType: 'application/json', payload: JSON.stringify(body) });
  return j.messages && j.messages[0] ? j.messages[0].id : '';
}

/* ---------------- Expense bill photos: kept in Google Drive, folder "Nikadi Expense Bills" / month ---------------- */
function deskPhotoFolder_(month, rootName) {
  rootName = rootName || 'Nikadi Expense Bills';
  var root, it = DriveApp.getFoldersByName(rootName);
  root = it.hasNext() ? it.next() : DriveApp.createFolder(rootName);
  var m = root.getFoldersByName(month);
  return m.hasNext() ? m.next() : root.createFolder(month);
}
function deskSavePhoto_(b64, name, month, rootName, folderId) {
  var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name);
  var folder = folderId ? DriveApp.getFolderById(folderId) : deskPhotoFolder_(month, rootName);
  return folder.createFile(blob).getId(); // files stay private to the owner's Drive
}
function deskGetPhoto_(fileId) {
  var f = DriveApp.getFileById(fileId);
  return 'data:' + (f.getMimeType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(f.getBlob().getBytes());
}
/* ---------------- Permanent stay records in Google Drive ----------------
   Nikadi Guest House Records / 2026 / 11 November / 17 Nov 2026 / Room 3 · Guest · 5 nights
     Stay details – Room 3.pdf · Bill NGH-26-27-0001.pdf · ID · Person 1 front · Guest.jpg …
   18, 19, 20, 21 Nov get a shortcut: "Room 3 · Guest · night 2 of 5 → … saved in 17 Nov 2026".
   Every day of a month gets its folder when the month is first used. */
var DESK_ARCHIVE_ROOT = 'Nikadi Guest House Records';
var DESK_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function deskLive_(id) { try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { return null; } }
function deskChild_(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function deskCachedFolder_(key, make) {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(key), f = id ? deskLive_(id) : null;
  if (!f) { f = make(); p.setProperty(key, f.getId()); }
  return f;
}
function deskArchiveRoot_() {
  return deskCachedFolder_('ARCH_ROOT', function () { var it = DriveApp.getFoldersByName(DESK_ARCHIVE_ROOT); return it.hasNext() ? it.next() : DriveApp.createFolder(DESK_ARCHIVE_ROOT); });
}
function deskDayFolder_(ymd) {
  var y = ymd.slice(0, 4), m = +ymd.slice(5, 7), d = +ymd.slice(8, 10);
  var month = deskCachedFolder_('ARCH_M_' + ymd.slice(0, 7), function () {
    var mf = deskChild_(deskCachedFolder_('ARCH_Y_' + y, function () { return deskChild_(deskArchiveRoot_(), y); }), (m < 10 ? '0' : '') + m + ' ' + DESK_MONTHS[m - 1]);
    var days = new Date(+y, m, 0).getDate(), have = {}, it = mf.getFolders();
    while (it.hasNext()) have[it.next().getName()] = 1;
    for (var i = 1; i <= days; i++) { var n = deskDayName_(y, m, i); if (!have[n]) mf.createFolder(n); } // 01 Nov 2026 … 30 Nov 2026
    return mf;
  });
  return deskCachedFolder_('ARCH_D_' + ymd, function () { return deskChild_(month, deskDayName_(y, m, d)); });
}
function deskDayName_(y, m, d) { return (d < 10 ? '0' : '') + d + ' ' + DESK_MONTHS[m - 1].slice(0, 3) + ' ' + y; }
function deskTrash_(id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }
/** The stay's own folder, filed under its check-in day (moved if the check-in date changed, renamed if the name changed). */
function deskStayFolder_(rec, oldId) {
  var day = deskDayFolder_(rec.checkin), f = oldId ? deskLive_(oldId) : null;
  if (!f) return day.createFolder(rec.folderName).getId();
  var parents = f.getParents(), inDay = false;
  while (parents.hasNext()) if (parents.next().getId() === day.getId()) inDay = true;
  if (!inDay) f.moveTo(day);
  if (f.getName() !== rec.folderName) f.setName(rec.folderName);
  return f.getId();
}
/** Saves / refreshes one stay in Drive. Returns the file ids so the next run only changes what changed. */
function deskArchive_(rec, was) {
  var folderId = deskStayFolder_(rec, was.folder), folder = DriveApp.getFolderById(folderId), out = { folder: folderId, details: was.details, bill: was.bill, notes: {} };
  if (!was.details || was.key !== rec.key || folderId !== was.folder) { // stay details as a PDF
    var pdf = Utilities.newBlob(rec.html, 'text/html', 'details.html').getAs('application/pdf').setName('Stay details – Room ' + rec.room + '.pdf');
    deskTrash_(was.details);
    out.details = folder.createFile(pdf).getId();
  }
  if (rec.billPdf) {
    deskTrash_(was.bill);
    out.bill = folder.createFile(Utilities.newBlob(Utilities.base64Decode(rec.billPdf), 'application/pdf', rec.billName)).getId();
  }
  (rec.ids || []).forEach(function (x) { if (x.folder !== folderId) try { DriveApp.getFileById(x.file).moveTo(folder); } catch (e) {} });
  /* the other nights: one short link per day, back to the check-in day's folder */
  var want = {}; rec.notes.forEach(function (n) { want[n.date] = n.name; });
  Object.keys(was.notes || {}).forEach(function (date) {
    var o = was.notes[date];
    if (want[date] === o.name && o.target === folderId) { try { if (!DriveApp.getFileById(o.id).isTrashed()) { out.notes[date] = o; return; } } catch (e) {} }
    deskTrash_(o.id);
  });
  rec.notes.forEach(function (n) {
    if (out.notes[n.date]) return;
    var day = deskDayFolder_(n.date), fid;
    try { var sc = day.createShortcut(folderId); sc.setName(n.name); fid = sc.getId(); }
    catch (e) { fid = day.createFile(n.name + '.txt', n.name + '\nFolder: https://drive.google.com/drive/folders/' + folderId + '\n', MimeType.PLAIN_TEXT).getId(); }
    out.notes[n.date] = { id: fid, name: n.name, target: folderId };
  });
  return out;
}
/** Owner's own bills as PDFs: Nikadi Guest House Records / Owner bills / 2026-11 November */
function deskOwnBillFile_(b64, name, ym) {
  var root = deskCachedFolder_('ARCH_OWNBILLS', function () { return deskChild_(deskArchiveRoot_(), 'Owner bills'); });
  var m = +String(ym).slice(5, 7), folder = deskChild_(root, String(ym).slice(0, 4) + '-' + String(ym).slice(5, 7) + ' ' + (DESK_MONTHS[m - 1] || ''));
  return folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'application/pdf', name)).getId();
}
/** One laundry list as a PDF in Drive "Nikadi Guest House Records/Laundry/<yyyy-mm Month>" (the old copy is replaced). */
function deskLaundryFile_(html, name, ym, oldId) {
  var root = deskCachedFolder_('ARCH_LAUNDRY', function () { return deskChild_(deskArchiveRoot_(), 'Laundry'); });
  var m = +String(ym).slice(5, 7), folder = deskChild_(root, String(ym).slice(0, 4) + '-' + String(ym).slice(5, 7) + ' ' + (DESK_MONTHS[m - 1] || ''));
  deskTrash_(oldId);
  return folder.createFile(Utilities.newBlob(html, 'text/html', 'laundry.html').getAs('application/pdf').setName(name)).getId();
}
/** Run once from the editor to file every stay now (otherwise the 15-minute timer does 8 stays at a time). */
function archiveAllStays() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
  var core = deskTimerCore_();
  for (var i = 0; i < 20; i++) { var r = core._sendDue({ archive: true, limit: 10 }); if (!r.archived.length) break; }
  } finally { lock.releaseLock(); }
}

/** Run once from the editor so Google asks for Drive permission (for expense bill photos). */
function authorizeDrive() { var it = DriveApp.getFoldersByName('Nikadi Expense Bills'); return it.hasNext() ? it.next().getName() : DriveApp.createFolder('Nikadi Expense Bills').getName(); }

/** Emails a guest their bill: a warm message, with the PDF bill attached (made by the staff app). */
function deskSendBill_(d, to, pdf) {
  var msg = { to: to, name: 'Nikadi Guest House', replyTo: 'nikadiguesthouse@gmail.com',
    subject: NikadiBill.billEmailSubject(d),
    htmlBody: NikadiBill.billEmail(d),
    body: NikadiBill.billWhatsApp(d, { link: !pdf }).replace(/\*/g, '') };
  if (pdf) msg.attachments = [Utilities.newBlob(Utilities.base64Decode(pdf), 'application/pdf', 'Nikadi-Bill-' + String(d.no).replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf')];
  MailApp.sendEmail(msg);
}

/** Creates the staff app tabs. Called from setup() in Code.gs; safe to run again. */
function deskSetup_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  Object.keys(DESK_SCHEMA).forEach(function (t) {
    var def = DESK_SCHEMA[t], s = ss.getSheetByName(def.sheet) || ss.insertSheet(def.sheet);
    if (s.getLastRow() === 0) {
      s.appendRow(def.cols.map(function (c) { return c[1]; }));
      s.getRange(1, 1, 1, def.cols.length).setFontWeight('bold').setBackground('#1b1714').setFontColor('#e0be7a');
      s.setFrozenRows(1);
      def.cols.forEach(function (c, j) { if (c[2] === 's') s.getRange(1, j + 1, s.getMaxRows(), 1).setNumberFormat('@'); });
      var rows = DESK_DEFAULTS[t];
      if (rows) rows.forEach(function (o) { s.appendRow(def.cols.map(function (c) { var v = o[c[0]]; return v === undefined ? '' : v; })); });
      s.autoResizeColumns(1, def.cols.length);
    }
    if (def.hidden) s.hideSheet();
  });
  return 'Staff app tabs ready';
}
