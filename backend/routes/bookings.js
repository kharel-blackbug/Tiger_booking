const router  = require('express').Router();
const Booking = require('../config/Booking');
const { sendEmail } = require('../config/mailer');

// ── Helper: check time conflict ──────────────────────────────────────────────
function toMin(t) { const [h, m] = t.split(':'); return +h * 60 + +m; }

async function hasConflict(date, start, end, excludeId = null) {
  const dayBookings = await Booking.find({
    date,
    status: { $in: ['Pending', 'Approved'] },
    ...(excludeId ? { _id: { $ne: excludeId } } : {})
  });
  const ns = toMin(start), ne = toMin(end);
  return dayBookings.some(b => {
    const bs = toMin(b.start), be = toMin(b.end);
    return ns < be && ne > bs;
  });
}

// ── GET /api/availability ─────────────────────────────────────────────────────
// Returns approved + pending bookings (no personal info for non-admin view)
router.get('/availability', async (_req, res) => {
  try {
    const bookings = await Booking.find(
      { status: { $in: ['Approved', 'Pending'] } },
      'date start end status org -_id'   // only expose these fields publicly
    ).sort({ date: 1, start: 1 });
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/bookings ────────────────────────────────────────────────────────
// Submit a new booking request
router.post('/', async (req, res) => {
  const { name, designation, phone, org, email, date, start, end, purpose } = req.body;

  // Validation
  if (!name || !designation || !phone || !org || !email || !date || !start || !end)
    return res.status(400).json({ message: 'All required fields must be provided.' });

  if (toMin(end) <= toMin(start))
    return res.status(400).json({ message: 'End time must be after start time.' });

  if (new Date(date) < new Date(new Date().toDateString()))
    return res.status(400).json({ message: 'Cannot book a date in the past.' });

  // Conflict check
  if (await hasConflict(date, start, end))
    return res.status(409).json({ message: 'This time slot conflicts with an existing booking. Please choose a different time.' });

  try {
    const booking = await Booking.create({ name, designation, phone, org, email, date, start, end, purpose });

    // Notify admin
    await sendEmail({
      to:      process.env.ADMIN_EMAIL,
      subject: `New Booking Request — ${org}`,
      html: `
        <h2>New Booking Request</h2>
        <p><strong>From:</strong> ${name} (${designation})<br>
        <strong>Organisation:</strong> ${org}<br>
        <strong>Phone:</strong> ${phone}<br>
        <strong>Email:</strong> ${email}<br>
        <strong>Date:</strong> ${date} &nbsp; ${start}–${end}<br>
        <strong>Purpose:</strong> ${purpose || 'Not specified'}</p>
        <p><a href="${process.env.FRONTEND_URL}/admin/dashboard.html">Open Admin Dashboard →</a></p>
      `
    });

    // Notify requester
    await sendEmail({
      to:      email,
      subject: 'Booking Request Received — Pending Approval',
      html: `
        <h2>Your booking request has been received</h2>
        <p>Dear ${name},</p>
        <p>Your request for the conference room on <strong>${date}</strong> from <strong>${start} to ${end}</strong> is now <strong>pending admin approval</strong>.</p>
        <p>You will receive a confirmation email once your request is reviewed.</p>
      `
    });

    res.status(201).json({ message: 'Booking request submitted.', id: booking._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
module.exports.hasConflict = hasConflict;
