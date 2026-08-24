import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  HiOutlineUsers,
  HiOutlineBanknotes,
  HiOutlineInboxArrowDown,
  HiOutlineArrowUpTray,
  HiOutlineBuildingLibrary,
  HiOutlineClock,
} from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { formatWhen } from '../formatWhen.js';
import toast from 'react-hot-toast';
import { StatSkeleton, TableSkeleton } from '../components/Skeleton.jsx';

function amount(map, status) {
  return formatAmount(map?.[status]?.amount || '0');
}
function count(map, status) {
  return map?.[status]?.count || 0;
}

export default function DashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api('/admin/stats')
      .then((res) => setData(res.data))
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Live ledger, load, payout, and treasury totals for this environment.</p>
        </div>
      </div>
      {!data ? (
        <div className="stack">
          <StatSkeleton count={6} />
          <div className="split">
            <TableSkeleton cols={3} rows={3} />
            <TableSkeleton cols={3} rows={4} />
          </div>
        </div>
      ) : (
        <>
          <div className="cards">
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineUsers /></span> Users</div>
              <div className="stat-value">{data.users.total}</div>
              <p className="muted">{data.users.members} members · {data.users.admins} admins · {data.users.active} active</p>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineBanknotes /></span> Available USDT</div>
              <div className="stat-value" style={{ fontSize: 26 }}>{formatAmount(data.balances.available)}</div>
              <p className="muted">Reserved {formatAmount(data.balances.reserved)}</p>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineInboxArrowDown /></span> Pending loads</div>
              <div className="stat-value">{count(data.loads, 'pending')}</div>
              <p className="muted">{amount(data.loads, 'pending')} USDT awaiting review</p>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineArrowUpTray /></span> Pending withdrawals</div>
              <div className="stat-value">{count(data.withdrawals, 'pending')}</div>
              <p className="muted">{amount(data.withdrawals, 'pending')} USDT queued</p>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineBuildingLibrary /></span> Payout wallets</div>
              <div className="stat-value">{data.payout_wallets.active}/{data.payout_wallets.total}</div>
              <p className="muted">Active / total treasury wallets</p>
            </motion.div>
            <motion.div className="stat" whileHover={{ y: -4 }}>
              <div className="stat-label"><span className="stat-icon"><HiOutlineClock /></span> Completed payouts</div>
              <div className="stat-value">{count(data.withdrawals, 'completed')}</div>
              <p className="muted">{amount(data.withdrawals, 'completed')} USDT sent</p>
            </motion.div>
          </div>

          <div className="split">
            <div className="panel">
              <h2 className="panel-title">Load status</h2>
              <table>
                <tbody>
                  {['pending', 'approved', 'rejected'].map((status) => (
                    <tr key={status}>
                      <td><span className={`badge ${status}`}>{status}</span></td>
                      <td>{count(data.loads, status)}</td>
                      <td>{amount(data.loads, status)} USDT</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panel">
              <h2 className="panel-title">Withdrawal status</h2>
              <table>
                <tbody>
                  {['pending', 'processing', 'broadcasted', 'confirming', 'completed', 'failed', 'cancelled'].map((status) => (
                    <tr key={status}>
                      <td><span className={`badge ${status}`}>{status}</span></td>
                      <td>{count(data.withdrawals, status)}</td>
                      <td>{amount(data.withdrawals, status)} USDT</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="split">
            <div className="panel table-wrap">
              <h2 className="panel-title">Recent loads</h2>
              <table>
                <thead>
                  <tr><th>ID</th><th>User</th><th>Amount</th><th>Status</th><th>When</th></tr>
                </thead>
                <tbody>
                  {data.recent_loads.map((row) => (
                    <tr key={row.id}>
                      <td>{row.id}</td>
                      <td>{row.name}<br /><span className="muted">{row.username}</span></td>
                      <td>{formatAmount(row.amount)}</td>
                      <td><span className={`badge ${row.status}`}>{row.status}</span></td>
                      <td className="muted">{formatWhen(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panel table-wrap">
              <h2 className="panel-title">Recent withdrawals</h2>
              <table>
                <thead>
                  <tr><th>ID</th><th>Amount</th><th>Status</th><th>When</th></tr>
                </thead>
                <tbody>
                  {data.recent_withdrawals.map((row) => (
                    <tr key={row.id}>
                      <td>{row.id}</td>
                      <td>{formatAmount(row.amount)}</td>
                      <td><span className={`badge ${row.status}`}>{row.status}</span></td>
                      <td className="muted">{formatWhen(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
