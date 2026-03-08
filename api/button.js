import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const ADMIN_PASS = process.env.ADMIN_PASS || 'tbeamdabeamer';
  const ADMIN_USER = process.env.ADMIN_USER || 'tbeam';

  // GET — public, returns buttons list
  if (req.method === 'GET') {
    const buttons = await kv.get('tbeam_buttons') || [];
    return res.status(200).json(buttons);
  }

  // All other methods require auth
  const auth = req.headers.authorization || '';
  const [user, pass] = Buffer.from(auth.replace('Basic ', ''), 'base64').toString().split(':');
  if (user !== ADMIN_USER || pass !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // POST — add button
  if (req.method === 'POST') {
    const { name, url } = req.body;
    if (!name || !url) return res.status(400).json({ error: 'Missing name or url' });
    const buttons = await kv.get('tbeam_buttons') || [];
    const newBtn = { id: Date.now(), name, url };
    buttons.push(newBtn);
    await kv.set('tbeam_buttons', buttons);
    return res.status(200).json(buttons);
  }

  // PUT — edit button
  if (req.method === 'PUT') {
    const { id, name, url } = req.body;
    if (!id || !name || !url) return res.status(400).json({ error: 'Missing fields' });
    const buttons = await kv.get('tbeam_buttons') || [];
    const updated = buttons.map(b => b.id === id ? { ...b, name, url } : b);
    await kv.set('tbeam_buttons', updated);
    return res.status(200).json(updated);
  }

  // DELETE — remove button
  if (req.method === 'DELETE') {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: 'Missing id' });
    const buttons = await kv.get('tbeam_buttons') || [];
    const filtered = buttons.filter(b => b.id !== id);
    await kv.set('tbeam_buttons', filtered);
    return res.status(200).json(filtered);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
