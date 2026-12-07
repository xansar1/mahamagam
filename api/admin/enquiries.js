import { noStore, getJsonBody, cleanText } from '../_lib/http.js';
import { requireAdmin } from './_lib/auth.js';

export default async function handler(req, res) {
  noStore(res);
  const auth = await requireAdmin(req, res);
  if (!auth) return;

  try {
    if (req.method === 'GET') {
      const { data, error } = await auth.supabase
        .from('support_enquiries')
        .select('id,created_at,name,phone,email,interest,category,message,source,status')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json({ enquiries: data || [] });
    }

    if (req.method === 'PATCH') {
      const body = getJsonBody(req);
      const id = cleanText(body.id, 80);
      const status = cleanText(body.status, 20);
      if (!id || !['new', 'contacted', 'closed'].includes(status)) {
        return res.status(400).json({ error: 'A valid enquiry ID and status are required' });
      }
      const { data, error } = await auth.supabase
        .from('support_enquiries')
        .update({ status })
        .eq('id', id)
        .select('id,status')
        .single();
      if (error) throw error;
      return res.status(200).json({ enquiry: data });
    }

    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('admin enquiries error', error);
    return res.status(500).json({ error: 'Unable to process enquiries' });
  }
}
