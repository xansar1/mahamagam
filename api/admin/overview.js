import { noStore } from '../_lib/http.js';
import { requireAdmin } from './_lib/auth.js';

export default async function handler(req, res) {
  noStore(res);
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = await requireAdmin(req, res);
  if (!auth) return;

  try {
    const { supabase } = auth;
    const [enquiriesCount, intentsCount, paymentsCount, paidRows, recentEnquiries] = await Promise.all([
      supabase.from('support_enquiries').select('id', { count: 'exact', head: true }),
      supabase.from('support_intents').select('id', { count: 'exact', head: true }),
      supabase.from('payments').select('id', { count: 'exact', head: true }),
      supabase.from('support_intents').select('amount_paise').eq('status', 'paid').limit(5000),
      supabase.from('support_enquiries').select('id,name,phone,email,interest,category,status,created_at').order('created_at', { ascending: false }).limit(8)
    ]);

    for (const result of [enquiriesCount, intentsCount, paymentsCount, paidRows, recentEnquiries]) {
      if (result.error) throw result.error;
    }

    const revenuePaise = (paidRows.data || []).reduce((sum, row) => sum + Number(row.amount_paise || 0), 0);
    return res.status(200).json({
      metrics: {
        enquiries: enquiriesCount.count || 0,
        paymentIntents: intentsCount.count || 0,
        paymentRecords: paymentsCount.count || 0,
        capturedRevenuePaise: revenuePaise
      },
      recentEnquiries: recentEnquiries.data || []
    });
  } catch (error) {
    console.error('admin overview error', error);
    return res.status(500).json({ error: 'Unable to load dashboard overview' });
  }
}
