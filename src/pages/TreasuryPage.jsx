import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HiOutlineCpuChip, HiOutlineBolt, HiOutlinePower, HiOutlineMapPin } from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { formatWhen } from '../formatWhen.js';
import toast from 'react-hot-toast';
import Pagination from '../components/Pagination.jsx';
import ActionMenu from '../components/ActionMenu.jsx';
import { StatSkeleton, TableSkeleton } from '../components/Skeleton.jsx';

export default function TreasuryPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [walletPage, setWalletPage] = useState(1);
  const walletPageSize = 8;

  async function refresh() {
    const result = await api('/admin/payout-wallet/status');
    setData(result.data);
  }

  useEffect(() => {
    refresh().catch((e) => toast.error(e.message)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function setDeposit(id) {
    try {
      await api(`/admin/payout-wallets/${id}/deposit`, { method: 'POST' });
      toast.success('This address is now shown to clients for USDT deposits');
      await refresh();
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function toggle(id, isActive) {
    try {
      await api(`/admin/payout-wallets/${id}/active`, {
        method: 'PATCH',
        body: { is_active: !isActive },
      });
      toast.success(isActive ? 'Wallet deactivated' : 'Wallet activated');
      await refresh();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const wallets = data?.wallets || [];
  const walletPages = Math.max(1, Math.ceil(wallets.length / walletPageSize));
  const walletSlice = wallets.slice((walletPage - 1) * walletPageSize, walletPage * walletPageSize);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Treasury</h1>
          <p>
            All treasury wallets live in the database. Activate one, then set it as the client deposit address.
            Users send BEP-20 USDT there and submit the transaction hash for you to approve.
          </p>
        </div>
      </div>
      {loading ? (
        <>
          <StatSkeleton count={3} />
          <TableSkeleton cols={8} rows={5} />
        </>
      ) : data ? (
        <>
          <div className="cards">
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineCpuChip /></span> Network</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{data.network} / {data.chain_id}</div>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineBolt /></span> Withdrawals</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{data.withdrawal_mode}</div>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineBolt /></span> Deposits</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{data.deposit_mode || data.settings?.deposit_mode || 'manual'}</div>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineMapPin /></span> Client deposit</div>
              <div className="stat-value mono" style={{ fontSize: 14 }}>{data.deposit_address || 'Not set'}</div>
            </motion.div>
          </div>

          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Address</th>
                  <th>USDT</th>
                  <th>BNB</th>
                  <th>Key</th>
                  <th>Active</th>
                  <th>Added</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {walletSlice.map((w) => (
                  <tr key={w.id}>
                    <td>{w.label}</td>
                    <td className="mono">{w.address}</td>
                    <td>{formatAmount(w.usdt_balance)}</td>
                    <td>{formatAmount(w.bnb_balance)}</td>
                    <td>{w.has_signer ? 'stored' : 'missing'}</td>
                    <td>
                      <span className={`badge ${w.is_active ? 'active' : 'pending'}`}>
                        {w.is_active ? 'active' : 'off'}{w.can_pay ? ' · funded' : ''}
                      </span>
                      {w.is_deposit ? <span className="badge confirmed" style={{ marginLeft: 6 }}>deposit</span> : null}
                    </td>
                    <td className="muted">{formatWhen(w.created_at)}</td>
                    <td>
                      <ActionMenu
                        options={[
                          {
                            label: w.is_active ? 'Deactivate wallet' : 'Activate wallet',
                            hint: w.is_active ? 'Stop using this wallet for payouts' : 'Allow this wallet to send payouts',
                            icon: <HiOutlinePower />,
                            danger: w.is_active,
                            onClick: () => toggle(w.id, w.is_active),
                          },
                          ...(w.is_active && !w.is_deposit
                            ? [{
                              label: 'Use as deposit address',
                              hint: 'Show this address on the client deposit page',
                              icon: <HiOutlineMapPin />,
                              onClick: () => setDeposit(w.id),
                            }]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={walletPage} pages={walletPages} total={wallets.length} onPage={setWalletPage} />
          </div>
        </>
      ) : null}
    </div>
  );
}
