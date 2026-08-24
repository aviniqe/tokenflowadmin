import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  HiOutlineArrowLeft,
  HiOutlineBanknotes,
  HiOutlineKey,
  HiOutlineMinusCircle,
} from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { sanitizeIntegerAmount } from '../integerAmount.js';
import { isStrongPassword, PASSWORD_POLICY } from '../password.js';
import Modal from './Modal.jsx';
import PasswordHints from './PasswordHints.jsx';

function initials(user) {
  const source = String(user?.name || user?.username || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function UserActionModal({ user, onClose, onChanged }) {
  const [view, setView] = useState('menu');
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setView('menu');
    setAmount('');
    setPassword('');
    setBusy(false);
  }, [user?.id]);

  function close() {
    if (busy) return;
    onClose();
  }

  function backToMenu() {
    if (busy) return;
    setView('menu');
    setAmount('');
    setPassword('');
  }

  async function sendCredit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/admin/users/${user.id}/credit`, { method: 'POST', body: { amount } });
      toast.success('Balance credited');
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendDebit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/admin/users/${user.id}/debit`, { method: 'POST', body: { amount } });
      toast.success('Balance debited');
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (!isStrongPassword(password)) {
      toast.error(PASSWORD_POLICY);
      return;
    }
    setBusy(true);
    try {
      await api(`/admin/users/${user.id}/password`, { method: 'PATCH', body: { password } });
      toast.success('Password updated');
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const titles = {
    menu: 'Manage user',
    credit: 'Credit USDT',
    debit: 'Debit USDT',
    password: 'Reset password',
  };
  const subtitles = {
    menu: 'Pick an action for this member account.',
    credit: 'The amount is added to available balance immediately.',
    debit: 'Cannot exceed available USDT. Reserved funds stay untouched.',
    password: 'They will use this password on the next sign-in.',
  };

  return (
    <Modal
      open={Boolean(user)}
      title={titles[view]}
      subtitle={subtitles[view]}
      onClose={close}
      footer={view !== 'menu' ? (
        <div className="btn-row">
          {view === 'credit' && (
            <button className="btn-primary" type="submit" form="user-credit-form" disabled={busy}>
              {busy ? 'Crediting…' : 'Credit fund'}
            </button>
          )}
          {view === 'debit' && (
            <button className="btn-danger" type="submit" form="user-debit-form" disabled={busy}>
              {busy ? 'Debiting…' : 'Debit fund'}
            </button>
          )}
          {view === 'password' && (
            <button className="btn-primary" type="submit" form="user-password-form" disabled={busy}>
              {busy ? 'Saving…' : 'Save password'}
            </button>
          )}
          <button className="btn-ghost" type="button" onClick={backToMenu} disabled={busy}>
            <HiOutlineArrowLeft /> Back
          </button>
        </div>
      ) : null}
    >
      {user ? (
        <div className="user-sheet">
          <div className="user-sheet-hero">
            <div className="user-sheet-avatar" aria-hidden="true">{initials(user)}</div>
            <div>
              <strong>{user.name || user.username}</strong>
              <p>@{user.username} · ID {user.id}</p>
            </div>
          </div>
          <div className="user-sheet-stats">
            <div>
              <span>Available</span>
              <strong>{formatAmount(user.available)} USDT</strong>
            </div>
            <div>
              <span>Reserved</span>
              <strong>{formatAmount(user.reserved)} USDT</strong>
            </div>
          </div>

          {view === 'menu' && (
            <div className="action-list">
              <button className="action-item" type="button" onClick={() => setView('credit')}>
                <span className="action-item-icon"><HiOutlineBanknotes size={20} /></span>
                <span>
                  <strong>Credit USDT</strong>
                  <small>Add funds to this user’s available balance</small>
                </span>
              </button>
              <button className="action-item danger" type="button" onClick={() => setView('debit')}>
                <span className="action-item-icon"><HiOutlineMinusCircle size={20} /></span>
                <span>
                  <strong>Debit USDT</strong>
                  <small>Remove available funds from this user</small>
                </span>
              </button>
              <button className="action-item" type="button" onClick={() => setView('password')}>
                <span className="action-item-icon"><HiOutlineKey size={20} /></span>
                <span>
                  <strong>Change password</strong>
                  <small>Set a new sign-in password</small>
                </span>
              </button>
            </div>
          )}

          {view === 'credit' && (
            <form id="user-credit-form" className="form-grid" onSubmit={sendCredit}>
              <div className="amount-panel">
                <label htmlFor="user-credit-amount">Amount to credit (USDT)</label>
                <input
                  id="user-credit-amount"
                  value={amount}
                  onChange={(e) => setAmount(sanitizeIntegerAmount(e.target.value))}
                  placeholder="100"
                  inputMode="numeric"
                  pattern="[1-9][0-9]*"
                  required
                  autoFocus
                />
              </div>
            </form>
          )}

          {view === 'debit' && (
            <form id="user-debit-form" className="form-grid" onSubmit={sendDebit}>
              <div className="amount-panel">
                <label htmlFor="user-debit-amount">Amount to debit (USDT)</label>
                <input
                  id="user-debit-amount"
                  value={amount}
                  onChange={(e) => setAmount(sanitizeIntegerAmount(e.target.value))}
                  placeholder="100"
                  inputMode="numeric"
                  pattern="[1-9][0-9]*"
                  required
                  autoFocus
                />
              </div>
            </form>
          )}

          {view === 'password' && (
            <form id="user-password-form" className="form-grid" onSubmit={changePassword}>
              <div>
                <label htmlFor="user-new-password">New password</label>
                <input
                  id="user-new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Strong password"
                  required
                  autoFocus
                  autoComplete="new-password"
                />
                <PasswordHints value={password} />
              </div>
            </form>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
