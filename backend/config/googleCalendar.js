/**
 * googleCalendar.js — Google Calendar API integration
 * Uses a Service Account for server-to-server auth (no user OAuth needed).
 *
 * Setup steps (also documented in README):
 * 1. Create a Google Cloud project → enable Calendar API
 * 2. Create a Service Account → download JSON key
 * 3. Share your calendar with the service account email (as "Make changes to events")
 * 4. Put the service account JSON values in .env as GOOGLE_* vars
 */
const { google } = require('googleapis');

function getCalendarClient() {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
    return null; // Calendar not configured
  }

  const auth = new google.auth.JWT({
    email:  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key:    (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/calendar'],
  });
  return google.calendar({ version: 'v3', auth });
}

/**
 * Create a Google Calendar event when a booking is approved.
 * Returns the event ID (to store for later deletion).
 */
async function createCalendarEvent(booking) {
  const cal = getCalendarClient();
  if (!cal) {
    console.log('[CALENDAR] Not configured — skipping event creation.');
    return null;
  }

  const timeZone = process.env.CALENDAR_TIMEZONE || 'UTC';
  const dateTime = (timeStr) => `${booking.date}T${timeStr}:00`;

  const event = {
    summary:     `Meeting – ${booking.org}`,
    description: [
      `Booked by: ${booking.name}`,
      `Designation: ${booking.designation}`,
      `Phone: ${booking.phone}`,
      `Email: ${booking.email}`,
      booking.purpose ? `Purpose: ${booking.purpose}` : ''
    ].filter(Boolean).join('\n'),
    start: { dateTime: dateTime(booking.start), timeZone },
    end:   { dateTime: dateTime(booking.end),   timeZone },
    attendees: [{ email: booking.email }],
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };

  const response = await cal.events.insert({
    calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
    resource:   event,
    sendUpdates: 'all',
  });

  return response.data.id;
}

/**
 * Delete a calendar event when a booking is rejected or deleted.
 */
async function deleteCalendarEvent(eventId) {
  const cal = getCalendarClient();
  if (!cal || !eventId) return;

  await cal.events.delete({
    calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
    eventId,
    sendUpdates: 'all',
  });
}

module.exports = { createCalendarEvent, deleteCalendarEvent };
