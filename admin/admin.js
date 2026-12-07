(() => {
  const $ = (selector) => document.querySelector(selector);
  const state = { client: null, session: null, enquiries: [], payments: [] };
  const money = paise => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(paise || 0) / 100);
  const date = value => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const showMessage = (message, error = false) => {
    const el = $('#appMessage'); el.textContent = message; el.classList.toggle('show', Boolean(message)); el.style.background = error ? '#fff0ed' : ''; el.style.color = error ? '#9d4939' : '';
  };
  const setLoginMessage = message => { $('#loginMessage').textContent = message || ''; };
  const api = async (path, options = {}) => {
    const token = state.session?.access_token;
    const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }, cache: 'no-store' });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
    return body;
  };
  const switchView = view => {
    document.querySelectorAll('.view-panel').forEach(panel => panel.classList.toggle('active', panel.id === `${view}Panel`));
    document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    $('#pageTitle').textContent = ({ overview: 'Overview', enquiries: 'Enquiries', payments: 'Payments' })[view] || 'Overview';
    if (view === 'enquiries') renderEnquiries();
    if (view === 'payments') renderPayments();
  };
  const renderRecent = rows => {
    $('#recentEnquiries').innerHTML = rows.length ? `<table class="data-table"><thead><tr><th>Person</th><th>Interest</th><th>Received</th><th>Status</th></tr></thead><tbody>${rows.map(row => `<tr><td><strong>${escapeHtml(row.name)}</strong><small>${escapeHtml(row.phone)}</small></td><td>${escapeHtml(row.interest || row.category || '—')}</td><td>${date(row.created_at)}</td><td><span class="status-pill ${escapeHtml(row.status)}">${escapeHtml(row.status)}</span></td></tr>`).join('')}</tbody></table>` : '<div class="empty-state">No enquiries recorded yet.</div>';
  };
  const loadOverview = async () => {
    const data = await api('/api/admin/overview');
    $('#metricEnquiries').textContent = data.metrics.enquiries.toLocaleString('en-IN');
    $('#metricIntents').textContent = data.metrics.paymentIntents.toLocaleString('en-IN');
    $('#metricPayments').textContent = data.metrics.paymentRecords.toLocaleString('en-IN');
    $('#metricRevenue').textContent = money(data.metrics.capturedRevenuePaise);
    $('#enquiryBadge').textContent = data.metrics.enquiries ? data.metrics.enquiries : '';
    renderRecent(data.recentEnquiries || []);
  };
  const loadEnquiries = async () => {
    const data = await api('/api/admin/enquiries');
    state.enquiries = data.enquiries || [];
    $('#enquiryCount').textContent = `${state.enquiries.length} records (latest 200)`;
    renderEnquiries();
  };
  const renderEnquiries = () => {
    const query = ($('#enquirySearch')?.value || '').trim().toLowerCase();
    const filter = $('#statusFilter')?.value || 'all';
    const rows = state.enquiries.filter(row => {
      const haystack = [row.name,row.phone,row.email,row.interest,row.category,row.message].join(' ').toLowerCase();
      return (!query || haystack.includes(query)) && (filter === 'all' || row.status === filter);
    });
    $('#enquiriesTable').innerHTML = rows.length ? `<table class="data-table"><thead><tr><th>Enquiry</th><th>Interest / category</th><th>Message</th><th>Received</th><th>Status</th></tr></thead><tbody>${rows.map(row => `<tr><td><strong>${escapeHtml(row.name)}</strong><small>${escapeHtml(row.phone)} · ${escapeHtml(row.email || 'No email')}</small></td><td>${escapeHtml(row.interest || '—')}<small>${escapeHtml(row.category || '')}</small></td><td title="${escapeHtml(row.message || '')}">${escapeHtml((row.message || '—').slice(0,75))}</td><td>${date(row.created_at)}</td><td><select class="status-select" data-enquiry-status="${escapeHtml(row.id)}" aria-label="Update status for ${escapeHtml(row.name)}"><option value="new" ${row.status === 'new' ? 'selected' : ''}>New</option><option value="contacted" ${row.status === 'contacted' ? 'selected' : ''}>Contacted</option><option value="closed" ${row.status === 'closed' ? 'selected' : ''}>Closed</option></select></td></tr>`).join('')}</tbody></table>` : '<div class="empty-state">No matching enquiries.</div>';
  };
  const loadPayments = async () => {
    const data = await api('/api/admin/payments');
    state.payments = data.payments || [];
    $('#paymentCount').textContent = `${state.payments.length} records (latest 200)`;
    renderPayments();
  };
  const renderPayments = () => {
    const rows = state.payments;
    $('#paymentsTable').innerHTML = rows.length ? `<table class="data-table"><thead><tr><th>Contributor</th><th>Reference</th><th>Amount</th><th>Payment ID</th><th>Status</th><th>Received</th></tr></thead><tbody>${rows.map(row => { const intent = row.support_intents || {}; return `<tr><td><strong>${escapeHtml(intent.name || '—')}</strong><small>${escapeHtml(intent.category || '')}</small></td><td>${escapeHtml(intent.reference || '—')}</td><td><strong>${money(intent.amount_paise)}</strong></td><td>${escapeHtml(row.razorpay_payment_id || '—')}</td><td><span class="status-pill ${escapeHtml(row.status)}">${escapeHtml(row.status)}</span></td><td>${date(row.created_at)}</td></tr>`; }).join('')}</tbody></table>` : '<div class="empty-state">No payment records found. Payment requests that have not produced a payment record are not shown here.</div>';
  };
  const refreshAll = async () => {
    showMessage('');
    $('#refreshBtn').disabled = true;
    try { await Promise.all([loadOverview(), loadEnquiries(), loadPayments()]); }
    catch (error) { showMessage(error.message, true); if (/authorised|authentication/i.test(error.message)) await signOut(false); }
    finally { $('#refreshBtn').disabled = false; }
  };
  const signOut = async (remote = true) => {
    if (remote && state.client) await state.client.auth.signOut().catch(() => {});
    state.session = null;
    $('#appView').hidden = true; $('#loginView').hidden = false;
    $('#loginForm').reset(); setLoginMessage('');
  };
  const showApp = async session => {
    state.session = session;
    $('#loginView').hidden = true; $('#appView').hidden = false;
    $('#adminEmail').textContent = session.user?.email || '';
    $('#todayLabel').textContent = new Date().toLocaleDateString('en-IN', { dateStyle: 'long' });
    await refreshAll();
  };

  async function init() {
    try {
      const config = await fetch('/api/admin/config', { cache: 'no-store' }).then(async response => {
        const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Admin configuration unavailable'); return body;
      });
      if (!window.supabase?.createClient) throw new Error('Secure login library could not be loaded. Refresh and try again.');
      state.client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      const { data } = await state.client.auth.getSession();
      if (data.session) await showApp(data.session);
      state.client.auth.onAuthStateChange((_event, session) => {
        if (session && $('#loginView').hidden) { state.session = session; $('#adminEmail').textContent = session.user?.email || ''; }
        if (!session) { state.session = null; $('#appView').hidden = true; $('#loginView').hidden = false; }
      });
    } catch (error) { setLoginMessage(error.message); }
  }

  $('#loginForm').addEventListener('submit', async event => {
    event.preventDefault(); setLoginMessage('');
    const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true;
    try {
      if (!state.client) throw new Error('Login is not configured. Ask the site administrator to finish the setup.');
      const email = $('#email').value.trim();
      const password = $('#password').value;
      const { data, error } = await state.client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await showApp(data.session);
    } catch (error) { setLoginMessage(error.message || 'Unable to sign in.'); }
    finally { button.disabled = false; }
  });
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
  document.querySelectorAll('[data-open-view]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.openView)));
  $('#refreshBtn').addEventListener('click', refreshAll);
  $('#logoutBtn').addEventListener('click', () => signOut(true));
  $('#enquirySearch').addEventListener('input', renderEnquiries);
  $('#statusFilter').addEventListener('change', renderEnquiries);
  $('#enquiriesTable').addEventListener('change', async event => {
    const select = event.target.closest('[data-enquiry-status]');
    if (!select) return;
    select.disabled = true;
    try {
      await api('/api/admin/enquiries', { method: 'PATCH', body: JSON.stringify({ id: select.dataset.enquiryStatus, status: select.value }) });
      const row = state.enquiries.find(item => item.id === select.dataset.enquiryStatus);
      if (row) row.status = select.value;
      showMessage('Enquiry status updated.');
      await loadOverview();
    } catch (error) { showMessage(error.message, true); await loadEnquiries(); }
    finally { select.disabled = false; }
  });
  init();
})();
