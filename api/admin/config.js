import { noStore } from '../_lib/http.js';

export default function handler(req, res) {
  noStore(res);
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const url = process.env.SUPABASE_URL || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
  if (!url || !anonKey) {
    return res.status(503).json({ error: 'Admin login is not configured. Ask the site administrator to complete the deployment settings.' });
  }

  return res.status(200).json({ supabaseUrl: url, supabaseAnonKey: anonKey });
}
