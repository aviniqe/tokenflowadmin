import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api.js';
import { FormSkeleton } from '../components/Skeleton.jsx';

const empty = {
  withdrawal_mode: 'manual',
  deposit_mode: 'manual',
  min_withdrawal_usdt: '',
  max_withdrawal_usdt: '',
  confirmation_blocks: '',
  gas_limit_buffer_percent: '',
};

const emptyRange = () => ({ min: '', max: '', percent: '' });

export default function SettingsPage() {
  const [form, setForm] = useState(empty);
  const [ranges, setRanges] = useState([emptyRange()]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const result = await api('/admin/settings');
    const data = result.data || {};
    setMeta(data);
    setForm({
      withdrawal_mode: data.withdrawal_mode || 'manual',
      deposit_mode: data.deposit_mode || 'manual',
      min_withdrawal_usdt: data.min_withdrawal_usdt || '',
      max_withdrawal_usdt: data.max_withdrawal_usdt || '',
      confirmation_blocks: String(data.confirmation_blocks ?? ''),
      gas_limit_buffer_percent: String(data.gas_limit_buffer_percent ?? ''),
    });
    const nextRanges = Array.isArray(data.deposit_fee_ranges) && data.deposit_fee_ranges.length
      ? data.deposit_fee_ranges.map((row) => ({
        min: row.min ?? '',
        max: row.max ?? '',
        percent: row.percent ?? '',
      }))
      : [emptyRange()];
    setRanges(nextRanges);
  }

  useEffect(() => {
    refresh().catch((e) => toast.error(e.message)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setRange(index, key, value) {
    setRanges((current) => current.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function addRange() {
    setRanges((current) => [...current, emptyRange()]);
  }

  function removeRange(index) {
    setRanges((current) => (current.length <= 1 ? [emptyRange()] : current.filter((_, i) => i !== index)));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const deposit_fee_ranges = ranges
        .filter((row) => String(row.min).trim() || String(row.percent).trim() || String(row.max).trim())
        .map((row) => ({
          min: String(row.min).trim(),
          max: String(row.max).trim(),
          percent: String(row.percent).trim(),
        }));
      await api('/admin/settings', {
        method: 'PATCH',
        body: { ...form, deposit_fee_ranges },
      });
      toast.success('Settings saved');
      await refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>
            Payout min/max, deposit fee bands, confirmation depth, withdrawal mode, and deposit verification mode are stored in the database.
            Database, Redis, JWT, and RPC secrets stay in the server environment file.
          </p>
        </div>
      </div>

      {loading ? (
        <FormSkeleton fields={7} />
      ) : (
        <>
          <div className="cards">
            <div className="stat">
              <div className="stat-label">Network</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{meta?.network} / {meta?.chain_id}</div>
            </div>
            <div className="stat">
              <div className="stat-label">USDT contract</div>
              <div className="stat-value mono" style={{ fontSize: 14 }}>{meta?.usdt_contract}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Withdrawal mode</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{form.withdrawal_mode}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Deposit mode</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{form.deposit_mode}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Client deposit address</div>
              <div className="stat-value mono" style={{ fontSize: 14 }}>
                {meta?.deposit_address || 'Set from Treasury'}
              </div>
            </div>
          </div>

          <form className="panel form-grid" onSubmit={save}>
            <div>
              <label>Withdrawal mode</label>
              <select value={form.withdrawal_mode} onChange={(e) => setField('withdrawal_mode', e.target.value)}>
                <option value="manual">manual (admin must approve)</option>
                <option value="automatic">automatic (worker pays after request)</option>
              </select>
            </div>
            <div>
              <label>Deposit mode</label>
              <select value={form.deposit_mode} onChange={(e) => setField('deposit_mode', e.target.value)}>
                <option value="manual">manual (admin approves after BscScan review)</option>
                <option value="automatic">automatic (verify on-chain and auto-approve)</option>
              </select>
            </div>
            <div>
              <label>Min withdrawal (USDT)</label>
              <input value={form.min_withdrawal_usdt} onChange={(e) => setField('min_withdrawal_usdt', e.target.value)} required />
            </div>
            <div>
              <label>Max withdrawal (USDT)</label>
              <input value={form.max_withdrawal_usdt} onChange={(e) => setField('max_withdrawal_usdt', e.target.value)} required />
            </div>
            <div>
              <label>Confirmation blocks</label>
              <input value={form.confirmation_blocks} onChange={(e) => setField('confirmation_blocks', e.target.value)} required />
            </div>
            <div>
              <label>Gas limit buffer (%)</label>
              <input value={form.gas_limit_buffer_percent} onChange={(e) => setField('gas_limit_buffer_percent', e.target.value)} required />
            </div>

            <div className="fee-ranges">
              <label>Deposit fee ranges</label>
              <p className="muted" style={{ margin: '0 0 12px', textTransform: 'none', letterSpacing: 0 }}>
                Charged when a user fund deposit is approved. Example: 100–2000 at 0.5%, then 2001–5000 at 0.3%.
                Leave To blank for that amount and above. Only amounts inside a listed range can be deposited.
              </p>
              {ranges.map((row, index) => (
                <div className="fee-range-row" key={index}>
                  <div>
                    <label>From (USDT)</label>
                    <input value={row.min} onChange={(e) => setRange(index, 'min', e.target.value)} placeholder="100" />
                  </div>
                  <div>
                    <label>To (USDT)</label>
                    <input value={row.max} onChange={(e) => setRange(index, 'max', e.target.value)} placeholder="2000" />
                  </div>
                  <div>
                    <label>Fee %</label>
                    <input value={row.percent} onChange={(e) => setRange(index, 'percent', e.target.value)} placeholder="0.5" />
                  </div>
                  <button className="btn-ghost" type="button" onClick={() => removeRange(index)}>Remove</button>
                </div>
              ))}
              <button className="btn-ghost" type="button" onClick={addRange}>Add range</button>
            </div>

            <button className="btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
