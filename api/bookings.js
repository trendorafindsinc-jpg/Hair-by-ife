const { neon } = require('@neondatabase/serverless');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  // Quietly accept honeypot submissions without storing spam.
  if (typeof body.website === 'string' && body.website.trim()) {
    return res.status(200).json({ ok: true });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
  const service = typeof body.service === 'string' ? body.service.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Please enter your name (up to 100 characters).' });
  }
  if (!contact || contact.length > 160) {
    return res.status(400).json({ error: 'Please enter a valid phone number or email address.' });
  }
  if (!service || service.length > 160 || notes.length > 2000) {
    return res.status(400).json({ error: 'Please check your service selection and message.' });
  }
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not configured');
    return res.status(500).json({ error: 'Booking is temporarily unavailable. Please try again later.' });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      INSERT INTO public.appointment_enquiries
        (customer_name, contact, service, notes, source)
      VALUES
        (${name}, ${contact}, ${service}, ${notes}, 'website')
      RETURNING id, created_at
    `;
    return res.status(201).json({ ok: true, reference: String(rows[0].id), receivedAt: rows[0].created_at });
  } catch (error) {
    console.error('Appointment enquiry insert failed:', error.message);
    return res.status(500).json({ error: 'We could not save your enquiry. Please try again shortly.' });
  }
};
