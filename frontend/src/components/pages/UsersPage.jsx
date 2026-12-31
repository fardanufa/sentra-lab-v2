import { useMemo, useState } from 'react';
import { MOCK_UNITS } from '../../services/mockModuleData';
import { getMockUsersDirectory } from '../../services/moduleServices';
import { ROLE_LABELS, ROLES } from '../../utils/constants';
import { Button, Card, CardContent, Icon } from '../atoms';
import { FormField, PageHeader, SearchBar } from '../molecules';

const ROLE_PILL_CLASSES = {
  [ROLES.ADMIN]:
    'border border-brand-500/25 bg-brand-50 text-brand-700 dark:border-brand-500/35 dark:bg-brand-600/20 dark:text-brand-300',
  [ROLES.PIC]:
    'border border-line bg-surface-elevated text-ink-secondary dark:border-white/10 dark:text-slate-300',
  [ROLES.VIEWER]:
    'border border-line bg-surface-elevated text-ink-muted dark:border-white/10 dark:text-slate-400',
};

const EMPTY_FORM = { name: '', email: '', role: ROLES.VIEWER, unit_id: '1' };

export function UsersPage() {
  const [users, setUsers] = useState(() => getMockUsersDirectory());
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.unit_name.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const activeCount = useMemo(() => users.filter((u) => u.is_active).length, [users]);
  const inactiveCount = users.length - activeCount;

  function toggleActive(id) {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, is_active: !u.is_active } : u))
    );
  }

  function handleDelete(id, name) {
    setUsers((prev) => prev.filter((u) => u.id !== id));
    setFeedback(`Akun ${name} dihapus dari tampilan sesi ini.`);
  }

  function handleCreate(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const unit = MOCK_UNITS.find((u) => String(u.id) === String(form.unit_id)) || MOCK_UNITS[0];
    const nextUser = {
      id: Date.now(),
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      unit_id: unit.id,
      unit_name: unit.name,
      is_active: true,
    };
    setUsers((prev) => [nextUser, ...prev]);
    setForm(EMPTY_FORM);
    setShowForm(false);
    setFeedback(`Akun ${nextUser.name} berhasil ditambahkan (simulasi lokal).`);
  }

  const selectClass =
    'h-10 rounded-lg border border-line bg-surface-card pl-3 pr-8 text-[13px] font-medium text-ink transition-colors hover:border-line-strong focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  const summaryCards = [
    {
      label: 'Total Akun',
      value: users.length,
      caption: 'Semua pengguna terdaftar',
      icon: 'Users',
      valueClass: 'text-brand-600 dark:text-brand-400',
    },
    {
      label: 'Akun Aktif',
      value: activeCount,
      caption: 'Pengguna dengan akses normal',
      icon: 'CheckCircle2',
      valueClass: 'text-brand-600 dark:text-brand-400',
    },
    {
      label: 'Akun Nonaktif',
      value: inactiveCount,
      caption: 'Akses sementara dibatasi',
      icon: 'Clock',
      valueClass: 'text-ink-secondary dark:text-slate-300',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna"
        description="Kelola akun laboratorium, pembagian unit, dan peran akses sistem."
        actions={
          <Button size="md" onClick={() => setShowForm((v) => !v)}>
            <Icon name={showForm ? 'X' : 'Plus'} size={15} />
            <span>{showForm ? 'Tutup form' : 'Tambah pengguna'}</span>
          </Button>
        }
      />

      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-risk-low-border bg-risk-low-bg px-4 py-3 text-[13px] font-medium text-risk-low-ink">
          <div className="flex items-center gap-2">
            <Icon name="CheckCircle2" size={16} />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback('')}
            aria-label="Tutup pemberitahuan"
            className="touch-target inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-risk-low-ink transition-colors hover:bg-risk-low-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          >
            <Icon name="X" size={16} />
          </button>
        </div>
      )}

      {showForm && (
        <Card className="animate-enter">
          <CardContent className="pt-5">
            <h2 className="text-[15px] font-bold text-ink">Tambah akun baru</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              Akun baru disimpan sementara pada sesi frontend hingga endpoint pengguna terhubung.
            </p>
            <form
              onSubmit={handleCreate}
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <FormField
                id="user-name"
                label="Nama lengkap"
                placeholder="Nama pengguna"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <FormField
                id="user-email"
                label="Email laboratorium"
                type="email"
                placeholder="nama@sentra.lab.test"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
              <div className="space-y-1.5">
                <label htmlFor="user-unit" className="block text-[13px] font-medium leading-none text-ink">
                  Unit kerja
                </label>
                <select
                  id="user-unit"
                  value={form.unit_id}
                  onChange={(e) => setForm((f) => ({ ...f, unit_id: e.target.value }))}
                  className={`${selectClass} w-full`}
                >
                  {MOCK_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="user-role" className="block text-[13px] font-medium leading-none text-ink">
                  Peran akses
                </label>
                <select
                  id="user-role"
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  className={`${selectClass} w-full`}
                >
                  <option value={ROLES.VIEWER}>Viewer</option>
                  <option value={ROLES.PIC}>PIC Unit</option>
                  <option value={ROLES.ADMIN}>Admin</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full">Simpan akun</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {summaryCards.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted">
                  {item.label}
                </p>
                <Icon name={item.icon} size={17} strokeWidth={1.75} className="text-ink-muted" />
              </div>
              <p className={`tabular-nums mt-4 text-[30px] font-bold leading-none ${item.valueClass}`}>
                {item.value}
              </p>
              <p className="mt-2 text-[12px] text-ink-muted">{item.caption}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-ink">Ringkasan Akun</h2>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <SearchBar
              id="users-search"
              value={search}
              onChange={setSearch}
              placeholder="Cari nama atau email"
              className="w-full sm:w-64"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter peran pengguna"
              className={`${selectClass} w-full sm:w-auto`}
            >
              <option value="">Semua peran</option>
              <option value={ROLES.ADMIN}>Admin</option>
              <option value={ROLES.PIC}>PIC Unit</option>
              <option value={ROLES.VIEWER}>Viewer</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left">
            <thead>
              <tr className="border-b border-line-subtle bg-surface-elevated/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-6 py-3">Nama</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="w-28 px-6 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {filtered.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-surface-elevated/70">
                  <td className="px-6 py-3.5 text-[13.5px] font-semibold text-ink">
                    {item.name}
                  </td>
                  <td className="px-4 py-3.5 text-[13px] text-ink-secondary">
                    {item.email}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold leading-tight ${ROLE_PILL_CLASSES[item.role] || ROLE_PILL_CLASSES[ROLES.VIEWER]}`}
                    >
                      {ROLE_LABELS[item.role] || item.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                        item.is_active
                          ? 'text-brand-700 dark:text-brand-300'
                          : 'text-ink-muted'
                      }`}
                    >
                      <Icon
                        name={item.is_active ? 'CheckCircle2' : 'XCircle'}
                        size={15}
                        strokeWidth={1.85}
                      />
                      <span>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleActive(item.id)}
                        title={item.is_active ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                        aria-label={item.is_active ? `Nonaktifkan ${item.name}` : `Aktifkan ${item.name}`}
                        className={`touch-target inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                          item.is_active
                            ? 'hover:bg-surface-muted hover:text-brand-600 dark:hover:text-brand-400'
                            : 'hover:bg-risk-low-bg hover:text-risk-low-ink'
                        }`}
                      >
                        <Icon name={item.is_active ? 'UserX' : 'UserCheck'} size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.name)}
                        title="Hapus akun"
                        aria-label={`Hapus ${item.name}`}
                        className="touch-target inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-risk-critical-bg hover:text-risk-critical-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-risk-critical/40"
                      >
                        <Icon name="Trash2" size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
            Tidak ada akun pengguna yang sesuai dengan filter.
          </p>
        )}
      </Card>
    </div>
  );
}