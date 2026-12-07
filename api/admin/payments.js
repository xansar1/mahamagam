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
    const { data, error } = await auth.supabase
      .from('payments')
      .select('id,created_at,razorpay_order_id,razorpay_payment_id,status,verified_at,support_intents(reference,name,phone,category,amount_paise,currency,status)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return res.status(200).json({ payments: data || [] });
  } catch (error) {
    console.error('admin payments error', error);
    return res.status(500).json({ error: 'Unable to load payment records' });
  }
}
