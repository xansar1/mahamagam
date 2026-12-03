import { getSupabaseAdmin } from '../../_lib/supabase.js';

export async function requireAdmin(req, res) {
  const header = String(req.headers.authorization || '');
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }

  const allowed = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.length) {
    res.status(503).json({ error: 'Admin access is not configured' });
    return null;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(match[1]);
    const email = String(data?.user?.email || '').toLowerCase();
    if (error || !email || !allowed.includes(email)) {
      res.status(403).json({ error: 'This account is not authorised for the admin dashboard' });
      return null;
    }
    return { supabase, user: data.user };
  } catch (error) {
    console.error('admin auth error', error);
    res.status(500).json({ error: 'Unable to verify admin access' });
    return null;
  }
}
