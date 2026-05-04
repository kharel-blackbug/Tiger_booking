const router        = require('express').Router();
const requireAdmin  = require('../middleware/auth');
const Booking       = require('../config/Booking');
const { sendEmail } = require('../config/mailer');
const { createCalendarEvent, deleteCalendarEvent } = require('../config/googleCalendar');
const { hasConflict } = require('./bookings');

// All routes below require valid admin JWT
router.use(requireAdmin);

// ── GET /api/admin/bookings ───────────────────────────────────────────────────
router.get('/bookings', async (_req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── PUT /api/admin/bookings/:id/approve ──────────────────────────────────────
router.put('/bookings/:id/approve', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (booking.status === 'Approved') return res.status(400).json({ message: 'Already approved.' });

    // Re-check conflict (another booking may have been approved in the meantime)
    if (await hasConflict(booking.date, booking.start, booking.end, booking._id))
      return res.status(409).json({ message: 'Time conflict with an already-approved booking.' });

    // Create Google Calendar event
    let calendarEventId = null;
    try {
      calendarEventId = await createCalendarEvent(booking);
    } catch (calErr) {
      console.warn('Google Calendar event creation failed:', calErr.message);
      // Don't block approval if calendar fails
    }

    booking.status          = 'Approved';
    booking.calendarEventId = calendarEventId;
    await booking.save();

    // Email requester
    await sendEmail({
      to:      booking.email,
      subject: '✅ Booking Confirmed — Conference Room',
      html: `
        <h2>Your booking is confirmed!</h2>
        <p>Dear ${booking.name},</p>
        <p>Your conference room booking has been <strong>approved</strong>.</p>
        <table>
          <tr><td><strong>Date</strong></td><td>${booking.date}</td></tr>
          <tr><td><strong>Time</strong></td><td>${booking.start} – ${booking.end}</td></tr>
          <tr><td><strong>Organisation</strong></td><td>${booking.org}</td></tr>
        </table>
        <p>A Google Calendar invitation will be sent separately if configured.</p>
      `
    });

    res.json({ message: 'Booking approved.', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── PUT /api/admin/bookings/:id/reject ───────────────────────────────────────
router.put('/bookings/:id/reject', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    // Remove Google Calendar event if one was created
    if (booking.calendarEventId) {
      try { await deleteCalendarEvent(booking.calendarEventId); }
      catch (calErr) { console.warn('Calendar delete failed:', calErr.message); }
    }

    booking.status = 'Rejected';
    booking.calendarEventId = null;
    await booking.save();

    await sendEmail({
      to:      booking.email,
      subject: '❌ Booking Request Declined — Conference Room',
      html: `
        <h2>Booking request declined</h2>
        <p>Dear ${booking.name},</p>
        <p>Unfortunately your conference room request for <strong>${booking.date}</strong>
        (${booking.start}–${booking.end}) has been declined.</p>
        <p>Please contact us if you would like to discuss an alternative time.</p>
      `
    });

    res.json({ message: 'Booking rejected.', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── PUT /api/admin/bookings/:id (edit) ───────────────────────────────────────
router.put('/bookings/:id', async (req, res) => {
  try {
    const { name, designation, phone, org, date, start, end, purpose } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    if (toMin(end) <= toMin(start))
      return res.status(400).json({ message: 'End time must be after start time.' });

    // Conflict check (exclude self)
    if (await hasConflict(date, start, end, booking._id))
      return res.status(409).json({ message: 'New time conflicts with another booking.' });

    Object.assign(booking, { name, designation, phone, org, date, start, end, purpose });
    await booking.save();
    res.json({ message: 'Booking updated.', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── DELETE /api/admin/bookings/:id ───────────────────────────────────────────
router.delete('/bookings/:id', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });

    if (booking.calendarEventId) {
      try { await deleteCalendarEvent(booking.calendarEventId); }
      catch (calErr) { console.warn('Calendar delete failed:', calErr.message); }
    }

    res.json({ message: 'Booking deleted.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

function toMin(t) { const [h, m] = t.split(':'); return +h * 60 + +m; }

module.exports = router;
