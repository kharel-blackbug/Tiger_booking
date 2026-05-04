/**
 * dashboard.js — Admin dashboard logic
 */

// ── Auth guard ──────────────────────────────────────────────────────────────
const token = localStorage.getItem('admin_token');
if (!token) window.location.href = 'login.html';

document.getElementById('admin-email-label').textContent =
  localStorage.getItem('admin_email') || '';

function logout() {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_email');
  window.location.href = 'login.html';
}

// ── State ───────────────────────────────────────────────────────────────────
let allBookings  = [];
let filterStatus = 'all';
let editingId    = null;

// ── Fetch all bookings ──────────────────────────────────────────────────────
async function loadBookings() {
  try {
    const data = await api.get('/admin/bookings');
    allBookings = data.bookings || [];
    renderStats();
    renderTable();
  } catch (err) {
    if (err.message.includes('401') || err.message.includes('403')) {
      logout();
    }
    document.getElementById('bookings-tbody').innerHTML =
      `<tr><td colspan="8" class="table-loading">Failed to load bookings.</td></tr>`;
  }
}

// ── Stats ───────────────────────────────────────────────────────────────────
function renderStats() {
  document.getElementById('stat-total').textContent    = allBookings.length;
  document.getElementById('stat-pending').textContent  = allBookings.filter(b => b.status === 'Pending').length;
  document.getElementById('stat-approved').textContent = allBookings.filter(b => b.status === 'Approved').length;
  document.getElementById('stat-rejected').textContent = allBookings.filter(b => b.status === 'Rejected').length;
}

// ── Filter ──────────────────────────────────────────────────────────────────
function setFilter(status, event) {
  filterStatus = status;
  document.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p.dataset.status === status));
  renderTable();
}

function clearFilters() {
  document.getElementById('filter-date').value = '';
  document.getElementById('filter-org').value  = '';
  setFilter('all');
}

// ── Table render ─────────────────────────────────────────────────────────────
function renderTable() {
  const dateF = document.getElementById('filter-date').value;
  const orgF  = document.getElementById('filter-org').value.toLowerCase();

  const rows = allBookings
    .filter(b => {
      if (filterStatus !== 'all' && b.status !== filterStatus) return false;
      if (dateF && b.date !== dateF) return false;
      if (orgF  && !b.org.toLowerCase().includes(orgF)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const tbody = document.getElementById('bookings-tbody');

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="table-loading">No bookings match your filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((b, i) => `
    <tr>
      <td style="color:var(--ink3)">${i + 1}</td>
      <td>
        <div class="requester-name">${esc(b.name)}</div>
        <div class="requester-title">${esc(b.designation)} · ${esc(b.phone)}</div>
      </td>
      <td>${esc(b.org)}</td>
      <td style="white-space:nowrap">${fmtDate(b.date)}</td>
      <td style="white-space:nowrap">${fmt12(b.start)} – ${fmt12(b.end)}</td>
      <td style="color:var(--ink2);max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
          title="${esc(b.purpose)}">${esc(b.purpose) || '—'}</td>
      <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
      <td>
        <div class="actions-cell">
          ${b.status === 'Pending' ? `
            <button class="btn btn-sm btn-approve" onclick="approveBooking('${b._id || b.id}')">✓ Approve</button>
            <button class="btn btn-sm btn-reject"  onclick="rejectBooking('${b._id || b.id}')">✗ Reject</button>
          ` : ''}
          <button class="btn btn-sm btn-edit"   onclick="openEdit('${b._id || b.id}')">✏</button>
          <button class="btn btn-sm btn-delete" onclick="deleteBooking('${b._id || b.id}')">🗑</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ── Actions ─────────────────────────────────────────────────────────────────
async function approveBooking(id) {
  try {
    await api.put(`/admin/bookings/${id}/approve`);
    showToast('Booking approved and calendar event created.');
    await loadBookings();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

async function rejectBooking(id) {
  if (!confirm('Reject this booking request?')) return;
  try {
    await api.put(`/admin/bookings/${id}/reject`);
    showToast('Booking rejected.');
    await loadBookings();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

async function deleteBooking(id) {
  if (!confirm('Permanently delete this booking?')) return;
  try {
    await api.del(`/admin/bookings/${id}`);
    showToast('Booking deleted.');
    await loadBookings();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

// ── Edit modal ───────────────────────────────────────────────────────────────
function openEdit(id) {
  const b = allBookings.find(x => (x._id || x.id) === id);
  if (!b) return;
  editingId = id;
  document.getElementById('e-name').value        = b.name;
  document.getElementById('e-designation').value = b.designation;
  document.getElementById('e-phone').value       = b.phone;
  document.getElementById('e-org').value         = b.org;
  document.getElementById('e-date').value        = b.date;
  document.getElementById('e-start').value       = b.start;
  document.getElementById('e-end').value         = b.end;
  document.getElementById('e-purpose').value     = b.purpose || '';
  document.getElementById('edit-alert').style.display = 'none';
  document.getElementById('edit-modal').style.display = 'flex';
}

function closeEditModal(event) {
  if (event && event.target !== document.getElementById('edit-modal')) return;
  document.getElementById('edit-modal').style.display = 'none';
  editingId = null;
}

async function saveEdit() {
  const alertEl = document.getElementById('edit-alert');
  alertEl.style.display = 'none';

  const payload = {
    name:        document.getElementById('e-name').value.trim(),
    designation: document.getElementById('e-designation').value.trim(),
    phone:       document.getElementById('e-phone').value.trim(),
    org:         document.getElementById('e-org').value.trim(),
    date:        document.getElementById('e-date').value,
    start:       document.getElementById('e-start').value,
    end:         document.getElementById('e-end').value,
    purpose:     document.getElementById('e-purpose').value.trim(),
  };

  const startMin = toMin(payload.start), endMin = toMin(payload.end);
  if (endMin <= startMin) {
    alertEl.textContent = 'End time must be after start time.'; alertEl.style.display = 'block'; return;
  }

  try {
    await api.put(`/admin/bookings/${editingId}`, payload);
    document.getElementById('edit-modal').style.display = 'none';
    editingId = null;
    showToast('Booking updated successfully.');
    await loadBookings();
  } catch (err) {
    alertEl.textContent = err.message || 'Save failed.'; alertEl.style.display = 'block';
  }
}

// ── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmt12(t) {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const hh = +h;
  return (hh % 12 || 12) + ':' + m + (hh < 12 ? ' am' : ' pm');
}
function fmtDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function esc(s = '') {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function toMin(t) { const [h, m] = t.split(':'); return +h * 60 + +m; }

// ── Init ─────────────────────────────────────────────────────────────────────
loadBookings();
