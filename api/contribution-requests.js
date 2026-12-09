import { getSupabaseAdmin } from './_lib/supabase.js';
import { methodNotAllowed, noStore, applyCors, getJsonBody, cleanText } from './_lib/http.js';

export default async function handler(req, res) {
  noStore(res);
  if (applyCors(req, res, 'POST,OPTIONS')) return;
  if (req.method !== 'POST') return methodNotAllowed(res);

  try {
    const body = getJsonBody(req);
    const name = cleanText(body.name, 120);
    const amountRupees = Number(body.amount);
    const kind = cleanText(body.kind, 40) || 'donation';
    const category = cleanText(body.category, 160) || 'General contribution';
    const optionKey = cleanText(body.optionKey, 100) || null;

    if (!name) return res.status(400).json({ error: 'Name is required' });
    if (!Number.isSafeInteger(amountRupees) || amountRupees < 1 || amountRupees > 10000000) {
      return res.status(400).json({ error: 'Enter a valid contribution amount' });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('contribution_requests')
      .insert({
        name,
        amount_paise: amountRupees * 100,
        currency: 'INR',
        kind,
        category,
        option_key: optionKey,
        status: 'pending_payment',
        source: 'website'
      })
      .select('id,created_at')
      .single();

    if (error) throw error;
    return res.status(201).json({ ok: true, requestId: data.id });
  } catch (error) {
    console.error('contribution request error', error);
    return res.status(500).json({ error: 'Unable to save contribution details' });
  }
}
