/**
 * calendar.js — Public availability calendar
 * Fetches approved + pending bookings (no names exposed for pending)
 * and renders a mini month calendar with colour-coded dots.
 */

let calDate      = new Date();
let selectedDay  = null;
let allBookings  = [];   // [{date, start, end, status, org}]

// ── Formatting helpers ──────────────────────────────────────────────────────
function fmt12(t) {
  const [h, m] = t.split(':');
  const hh = +h;
  return (hh % 12 || 12) + ':' + m + (hh < 12 ? ' am' : ' pm');
}
function isoDate(d) { return d.toISOString().split('T')[0]; }
function todayStr()  { return isoDate(new Date()); }

// ── Fetch public availability ───────────────────────────────────────────────
async function loadAvailability() {
  try {
    const data = await api.get('/availability');
    allBookings = data.bookings || [];
  } catch {
    allBookings = [];
  }
  renderCalendar();
  if (selectedDay) renderDaySlots(selectedDay);
}

// ── Calendar render ─────────────────────────────────────────────────────────
function renderCalendar() {
  const y = calDate.getFullYear();
  const m = calDate.getMonth();
  document.getElementById('cal-title').textContent =
    new Date(y, m).toLocaleString('default', { month: 'long', year: 'numeric' });

  const firstDow = new Date(y, m, 1).getDay();
  const daysInM  = new Date(y, m + 1, 0).getDate();
  const today    = todayStr();

  const dows = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join('');

  // Leading empty cells
  for (let i = 0; i < firstDow; i++) html += `<div class="cal-day empty"></div>`;

  for (let d = 1; d <= daysInM; d++) {
    const ds      = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayBks  = allBookings.filter(b => b.date === ds);
    const hasApp  = dayBks.some(b => b.status === 'Approved');
    const hasPend = dayBks.some(b => b.status === 'Pending');
    const isPast  = ds < today;
    const isSel   = ds === selectedDay;
    const isToday = ds === today;

    const classes = ['cal-day',
      isPast  ? 'past'     : '',
      isToday ? 'today'    : '',
      isSel   ? 'selected' : ''
    ].filter(Boolean).join(' ');

    let dots = '';
    if (hasApp)  dots += `<span class="dot dot-approved"></span>`;
    if (hasPend) dots += `<span class="dot dot-pending"></span>`;

    html += `<div class="${classes}" onclick="selectDay('${ds}')" title="${ds}">
      ${d}
      ${dots ? `<div class="day-dot">${dots}</div>` : ''}
    </div>`;
  }

  document.getElementById('cal-grid').innerHTML = html;
}

// ── Day slot view ───────────────────────────────────────────────────────────
function selectDay(ds) {
  selectedDay = ds;

  // Also sync the booking form date field
  const dateInput = document.getElementById('f-date');
  if (dateInput) dateInput.value = ds;

  renderCalendar();
  renderDaySlots(ds);

  const card = document.getElementById('day-slots-card');
  if (card) card.style.display = 'block';
  document.getElementById('day-label').textContent =
    new Date(ds + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderDaySlots(ds) {
  const slots = allBookings.filter(b => b.date === ds).sort((a, b) => a.start.localeCompare(b.start));
  const el    = document.getElementById('day-slots');

  if (!slots.length) {
    el.innerHTML = `<div class="slot-item slot-free" style="background:var(--bg2);color:var(--ink2)">
      <span class="dot dot-free" style="width:8px;height:8px;border-radius:50%;flex-shrink:0"></span>
      No bookings — room is free all day
    </div>`;
    return;
  }

  el.innerHTML = slots.map(b => {
    const cls  = b.status === 'Approved' ? 'slot-approved' : 'slot-pending';
    const dot  = b.status === 'Approved' ? 'dot-approved'  : 'dot-pending';
    const org  = b.status === 'Approved' ? b.org : 'Pending review';
    return `<div class="slot-item ${cls}">
      <span class="dot ${dot}" style="width:8px;height:8px;border-radius:50%;flex-shrink:0"></span>
      <span class="slot-name">${org}</span>
      <span class="slot-time">${fmt12(b.start)} – ${fmt12(b.end)}</span>
    </div>`;
  }).join('');
}

// ── Month navigation ────────────────────────────────────────────────────────
document.getElementById('prev-month').addEventListener('click', () => {
  calDate = new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById('next-month').addEventListener('click', () => {
  calDate = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1);
  renderCalendar();
});

// ── Init ────────────────────────────────────────────────────────────────────
loadAvailability();

// Set today's date as default for the form
const today = todayStr();
const dateInput = document.getElementById('f-date');
if (dateInput && !dateInput.value) dateInput.value = today;
