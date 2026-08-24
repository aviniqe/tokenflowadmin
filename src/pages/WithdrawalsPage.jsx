import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineCheck, HiOutlineXMark, HiOutlineArrowPath, HiOutlineEye } from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { formatWhen } from '../formatWhen.js';
import Modal from '../components/Modal.jsx';
import Pagination from '../components/Pagination.jsx';
import ActionMenu from '../components/ActionMenu.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';

export default function WithdrawalsPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');

  async function refresh(nextPage = page) {
    const data = await api(`/admin/withdrawals?page=${nextPage}&page_size=10`);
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
      await api(`/admin/withdrawals/${selected.id}/${action}`, {
        method: 'POST',
        body: action === 'reject' ? { reason } : undefined,
      });
      toast.success(`Withdrawal ${action}d`);
      setSelected(null);
      setReason('');
      await refresh();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const canAct = selected && (
    selected.status === 'pending'
    || ['pending', 'failed', 'processing', 'broadcasted', 'confirming'].includes(selected.status)
  );

  if (loading) return <PageSkeleton cols={7} />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Withdrawals</h1>
          <p>Open Actions to review a payout, then approve, reject, or retry.</p>
        </div>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Amount</th>
              <th>Wallet</th>
              <th>Source</th>
              <th>Status</th>
              <th>Requested</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{formatAmount(row.amount || row.payout_amount)}</td>
                <td className="mono">{row.wallet_address}</td>
                <td><span className="badge">{row.source === 'api' ? 'api' : 'manual'}</span></td>
                <td><span className={`badge ${row.status}`}>{row.status}</span></td>
                <td className="muted">{formatWhen(row.created_at)}</td>
                <td>
                  <ActionMenu
                    options={[
                      {
                        label: 'Review withdrawal',
                        hint: 'Inspect amount, wallet, and status',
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
        title={selected ? `Withdrawal #${selected.id}` : 'Withdrawal'}
        subtitle={selected ? `${formatAmount(selected.amount || selected.payout_amount)} USDT · ${formatWhen(selected.created_at)}` : ''}
        onClose={() => setSelected(null)}
        wide
        footer={canAct ? (
          <div className="btn-row">
            {(selected.status === 'pending' || selected.status === 'processing') && (
              <>
                {selected.status === 'pending' || !selected.tx_hash ? (
                  <button className="btn-primary" type="button" onClick={() => act(selected.status === 'processing' ? 'retry' : 'approve')}>
                    <HiOutlineCheck /> {selected.status === 'processing' ? 'Continue payout' : 'Approve'}
                  </button>
                ) : null}
                {selected.status === 'pending' && (
                  <button className="btn-danger" type="button" onClick={() => act('reject')}><HiOutlineXMark /> Reject</button>
                )}
              </>
            )}
            {['pending', 'failed', 'processing', 'broadcasted', 'confirming'].includes(selected.status) && (
              <button className="btn-ghost" type="button" onClick={() => act('retry')}><HiOutlineArrowPath /> Retry</button>
            )}
          </div>
        ) : null}
      >
        {selected && (
          <div className="stack">
            <div className="kv-grid">
              <div className="kv">
                <span>Amount</span>
                <strong>{formatAmount(selected.amount || selected.payout_amount)} USDT</strong>
              </div>
              <div className="kv">
                <span>Status</span>
                <strong><span className={`badge ${selected.status}`}>{selected.status}</span></strong>
              </div>
              <div className="kv">
                <span>Source</span>
                <strong><span className="badge">{selected.source === 'api' ? 'api' : 'manual'}</span></strong>
              </div>
              <div className="kv">
                <span>Requested</span>
                <strong>{formatWhen(selected.created_at)}</strong>
              </div>
              <div className="kv span">
                <span>Wallet</span>
                <strong className="mono">{selected.wallet_address}</strong>
              </div>
              {selected.failure_reason ? (
                <div className="kv span">
                  <span>Last error</span>
                  <strong>{selected.failure_reason}</strong>
                </div>
              ) : null}
              {selected.explorer_url ? (
                <div className="kv span">
                  <span>Explorer</span>
                  <strong><a href={selected.explorer_url} target="_blank" rel="noreferrer">View on explorer</a></strong>
                </div>
              ) : null}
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
