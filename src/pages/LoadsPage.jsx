import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineCheck, HiOutlineXMark, HiOutlineEye } from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { formatWhen } from '../formatWhen.js';
import Modal from '../components/Modal.jsx';
import Pagination from '../components/Pagination.jsx';
import ActionMenu from '../components/ActionMenu.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';

export default function LoadsPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');

  async function refresh(nextPage = page) {
    const data = await api(`/admin/loads?page=${nextPage}&page_size=10`);
    setRows(data.data.items);
    setPage(data.data.page);
    setPages(data.data.pages);
    setTotal(data.data.total);
  }

  useEffect(() => {
    refresh(1).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function act(action) {
    try {
      await api(`/admin/loads/${selected.id}/${action}`, {
        method: 'POST',
        body: action === 'reject' ? { reason } : undefined,
      });
      toast.success(action === 'approve' ? 'Load approved' : 'Load rejected');
      setSelected(null);
      setReason('');
      await refresh();
    } catch (e) {
      toast.error(e.message);
    }
  }

  if (loading) return <PageSkeleton cols={9} />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Wallet loads</h1>
          <p>Users send USDT to the deposit address, then submit the transaction hash. In automatic mode the server verifies on-chain and credits the wallet; otherwise review on BscScan and approve manually.</p>
        </div>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>User</th>
              <th>Deposit</th>
              <th>Fee</th>
              <th>Credited</th>
              <th>Status</th>
              <th>Verification</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.user_name || row.user_name}<br /><span className="muted">{row.user_username || row.user_username}</span></td>
                <td>{formatAmount(row.amount)}</td>
                <td>{row.fee_amount != null ? `${formatAmount(row.fee_amount)} (${formatAmount(row.fee_percent)}%)` : '—'}</td>
                <td>{formatAmount(row.credited_amount)}</td>
                <td><span className={`badge ${row.status}`}>{row.status}</span></td>
                <td className="muted">
                  {row.status === 'pending' && row.verification_attempts > 0 ? (
                    <>
                      {row.verification_attempts}/4
                      {row.verification_note ? ` · ${row.verification_note}` : ''}
                    </>
                  ) : '—'}
                </td>
                <td className="muted">{formatWhen(row.created_at)}</td>
                <td>
                  <ActionMenu
                    options={[
                      {
                        label: 'Review load',
                        hint: 'View hash, amount, and decide',
                        icon: <HiOutlineEye />,
                        onClick: () => { setSelected(row); setReason(''); },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} pages={pages} total={total} onPage={(p) => refresh(p).catch((e) => toast.error(e.message))} />
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected ? `Load #${selected.id}` : 'Load'}
        subtitle={selected ? `${selected.user_name || ''} · ${formatWhen(selected.created_at)}` : ''}
        onClose={() => setSelected(null)}
        wide
        footer={selected?.status === 'pending' ? (
          <div className="btn-row">
            <button className="btn-primary" type="button" onClick={() => act('approve')}><HiOutlineCheck /> Approve</button>
            <button className="btn-danger" type="button" onClick={() => act('reject')}><HiOutlineXMark /> Reject</button>
          </div>
        ) : null}
      >
        {selected && (
          <div className="stack">
            <div className="kv-grid">
              <div className="kv">
                <span>User</span>
                <strong>{selected.user_name || '—'} <span className="muted">@{selected.user_username || '—'}</span></strong>
              </div>
              <div className="kv">
                <span>Status</span>
                <strong><span className={`badge ${selected.status}`}>{selected.status}</span></strong>
              </div>
              <div className="kv">
                <span>Deposit</span>
                <strong>{formatAmount(selected.amount)} {selected.token || 'USDT'}</strong>
              </div>
              <div className="kv">
                <span>Fee</span>
                <strong>{selected.fee_amount != null ? `${formatAmount(selected.fee_amount)} USDT (${formatAmount(selected.fee_percent)}%)` : '—'}</strong>
              </div>
              <div className="kv">
                <span>Credited to user</span>
                <strong>{selected.credited_amount != null ? `${formatAmount(selected.credited_amount)} USDT` : '—'}</strong>
              </div>
              <div className="kv">
                <span>Submitted</span>
                <strong>{formatWhen(selected.created_at)}</strong>
              </div>
              <div className="kv">
                <span>Verification</span>
                <strong>
                  {selected.status === 'pending' && selected.verification_attempts > 0
                    ? `${selected.verification_attempts}/4${selected.verification_note ? ` · ${selected.verification_note}` : ''}`
                    : '—'}
                </strong>
              </div>
              <div className="kv span">
                <span>Sent to</span>
                <strong className="mono">{selected.deposit_to_address || '—'}</strong>
              </div>
              <div className="kv span">
                <span>Tx hash</span>
                <strong className="mono">
                  {selected.explorer_url ? (
                    <a href={selected.explorer_url} target="_blank" rel="noreferrer">{selected.deposit_tx_hash}</a>
                  ) : (
                    selected.deposit_tx_hash || '—'
                  )}
                </strong>
              </div>
            </div>
            {selected.status === 'pending' && (
              <textarea placeholder="Reject reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
