// CREATEpeace signup endpoint (Vercel Function).
// Forwards each signup to wherever Angie's list lives:
//   HUBSPOT_TOKEN       -> creates/updates a HubSpot contact (private app token, scope crm.objects.contacts.write)
//   SIGNUP_WEBHOOK_URL  -> POSTs the signup as JSON (Zapier, Make, Kit, etc.)
// Set either one in Vercel > Project > Settings > Environment Variables.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const name = String(body.name || '').trim().slice(0, 80);
  const interest = String(body.interest || '7-day-challenge').slice(0, 60);
  if (body.company) return res.status(200).json({ ok: true }); // honeypot: quietly ignore bots
  if (!EMAIL.test(email)) return res.status(400).json({ ok: false, error: 'invalid_email' });

  const signup = { email, name, interest, source: 'createpeace', at: new Date().toISOString() };
  const jobs = [];

  if (process.env.HUBSPOT_TOKEN) {
    jobs.push(fetch('https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.HUBSPOT_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: [{ id: email, idProperty: 'email', properties: { email, firstname: name, lifecyclestage: 'subscriber' } }] })
    }).then(r => { if (!r.ok) throw new Error('hubspot ' + r.status); }));
  }
  if (process.env.SIGNUP_WEBHOOK_URL) {
    jobs.push(fetch(process.env.SIGNUP_WEBHOOK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(signup)
    }).then(r => { if (!r.ok) throw new Error('webhook ' + r.status); }));
  }

  if (!jobs.length) {
    console.warn('[createpeace] signup received but no destination is configured', { interest, at: signup.at });
    return res.status(200).json({ ok: true, stored: false });
  }
  const results = await Promise.allSettled(jobs);
  const failed = results.filter(r => r.status === 'rejected');
  failed.forEach(f => console.error('[createpeace] signup forward failed:', f.reason && f.reason.message));
  if (failed.length === results.length) return res.status(502).json({ ok: false });
  return res.status(200).json({ ok: true, stored: true });
};
