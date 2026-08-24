import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { HiOutlineEllipsisHorizontal, HiOutlineUserPlus } from 'react-icons/hi2';
import { api } from '../api.js';
import { formatAmount } from '../formatAmount.js';
import { formatWhen } from '../formatWhen.js';
import Modal from '../components/Modal.jsx';
import Pagination from '../components/Pagination.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import PasswordHints from '../components/PasswordHints.jsx';
import UserActionModal from '../components/UserActionModal.jsx';
import { isStrongPassword, PASSWORD_POLICY } from '../password.js';

const emptyForm = { name: '', username: '', password: '' };

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [activeUser, setActiveUser] = useState(null);

  async function refresh(nextPage = page) {
    const data = await api(`/admin/users?page=${nextPage}&page_size=10`);
    setRows(data.data.items);
    setPage(data.data.page);
    setPages(data.data.pages);
    setTotal(data.data.total);
  }

  useEffect(() => {
    refresh(1)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function createUser(e) {
    e.preventDefault();
    if (!isStrongPassword(form.password)) {
      toast.error(PASSWORD_POLICY);
      return;
    }
    try {
      await api('/admin/users', { method: 'POST', body: form });
      setForm(emptyForm);
      setCreateOpen(false);
      toast.success('User created');
      await refresh(1);
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <PageSkeleton cols={8} />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Users</h1>
          <p>Create member accounts, credit or debit USDT, and reset passwords. Admins are not listed here.</p>
        </div>
        <button className="btn-primary" type="button" onClick={() => setCreateOpen(true)}>
          <HiOutlineUserPlus /> Create user
        </button>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Username</th>
              <th>Available</th>
              <th>Reserved</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.filter((u) => u.role !== 'admin').map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.name}</td>
                <td>{u.username}</td>
                <td>{formatAmount(u.available)}</td>
                <td>{formatAmount(u.reserved)}</td>
                <td className="muted">{formatWhen(u.created_at)}</td>
                <td>
                  <button className="btn-ghost" type="button" onClick={() => setActiveUser(u)}>
                    <HiOutlineEllipsisHorizontal /> Actions
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} pages={pages} total={total} onPage={(p) => refresh(p).catch((e) => toast.error(e.message))} />
      </div>

      <UserActionModal
        user={activeUser}
        onClose={() => setActiveUser(null)}
        onChanged={() => refresh().catch((e) => toast.error(e.message))}
      />

      <Modal
        open={createOpen}
        title="Create user"
        subtitle="The member can sign in immediately with this username and password."
        onClose={() => setCreateOpen(false)}
      >
        <form className="form-grid" onSubmit={createUser}>
          <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
          <input type="password" placeholder="Strong password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <PasswordHints value={form.password} />
          <div className="btn-row">
            <button className="btn-primary" type="submit">Create</button>
            <button className="btn-ghost" type="button" onClick={() => setCreateOpen(false)}>Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
