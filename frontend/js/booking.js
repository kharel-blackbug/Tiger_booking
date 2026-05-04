/**
 * booking.js — Public booking form submission
 */

function resetForm() {
  document.getElementById('booking-form').reset();
  document.getElementById('form-success').style.display = 'none';
  document.getElementById('booking-form').style.display = 'block';
  document.getElementById('form-alert').style.display   = 'none';
}

document.getElementById('booking-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertEl = document.getElementById('form-alert');
  const btnText = document.getElementById('btn-text');
  const btnLoad = document.getElementById('btn-loader');

  alertEl.style.display = 'none';
  btnText.style.display = 'none';
  btnLoad.style.display = 'inline';

  const payload = {
    name:        document.getElementById('f-name').value.trim(),
    designation: document.getElementById('f-designation').value.trim(),
    phone:       document.getElementById('f-phone').value.trim(),
    org:         document.getElementById('f-org').value.trim(),
    email:       document.getElementById('f-email').value.trim(),
    date:        document.getElementById('f-date').value,
    start:       document.getElementById('f-start').value,
    end:         document.getElementById('f-end').value,
    purpose:     document.getElementById('f-purpose').value.trim(),
  };

  // Basic client-side validation
  const required = ['name', 'designation', 'phone', 'org', 'email', 'date', 'start', 'end'];
  for (const k of required) {
    if (!payload[k]) {
      alertEl.textContent = 'Please fill in all required fields.';
      alertEl.style.display = 'block';
      btnText.style.display = 'inline';
      btnLoad.style.display = 'none';
      return;
    }
  }

  const startMin = toMin(payload.start);
  const endMin   = toMin(payload.end);
  if (endMin <= startMin) {
    alertEl.textContent = 'End time must be after start time.';
    alertEl.style.display = 'block';
    btnText.style.display = 'inline';
    btnLoad.style.display = 'none';
    return;
  }

  try {
    await api.post('/bookings', payload);
    // Refresh calendar so the new pending slot shows
    await loadAvailability();
    document.getElementById('booking-form').style.display = 'none';
    document.getElementById('form-success').style.display = 'block';
  } catch (err) {
    alertEl.textContent = err.message || 'Submission failed. Please try again.';
    alertEl.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    btnLoad.style.display = 'none';
  }
});

function toMin(t) {
  const [h, m] = t.split(':');
  return +h * 60 + +m;
}
