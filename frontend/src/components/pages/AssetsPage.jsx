import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { MOCK_UNITS } from '../../services/mockModuleData';
import { createAsset, deleteAsset, getAssetDetail, listAssets } from '../../services/moduleServices';
import { DATA_ORIGINS, ROLES } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import { Button, Card, CardContent, Icon, Spinner, StatusDot } from '../atoms';
import { FormField, PageHeader, Pagination, SearchBar } from '../molecules';

const CRITICALITY_META = {
  sangat_tinggi: { label: 'Sangat tinggi', tone: 'red' },
  tinggi: { label: 'Tinggi', tone: 'orange' },
  sedang: { label: 'Sedang', tone: 'yellow' },
  rendah: { label: 'Rendah', tone: 'green' },
};

const EMPTY_FORM = { name: '', hostname: '', ip: '', unit_id: '1', criticality: 'sedang' };

export function AssetsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;

  const [assets, setAssets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('');
  const [critFilter, setCritFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailHistory, setDetailHistory] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listAssets({
        page,
        limit: 6,
        search: search.trim(),
        unit_id: unitFilter || undefined,
        criticality: critFilter || undefined,
        user,
      });
      setAssets(res.data || []);
      setPagination(res.pagination || { page: 1, limit: 6, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar aset.');
    } finally {
      setLoading(false);
    }
  }, [page, search, unitFilter, critFilter, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSelect(asset) {
    setSelected(asset);
    try {
      const detail = await getAssetDetail(asset.id);
      setDetailHistory(detail.history || []);
    } catch {
      setDetailHistory([]);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.hostname.trim()) return;
    const unit = MOCK_UNITS.find((u) => String(u.id) === String(form.unit_id)) || MOCK_UNITS[0];
    const payload = {
      name: form.name.trim(),
      hostname: form.hostname.trim(),
      ip: form.ip.trim() || '192.168.56.60',
      endpoint: `https://${form.hostname.trim()}`,
      unit_id: unit.id,
      unit_name: unit.name,
      unit_code: unit.code,
      criticality: form.criticality,
      pic_name: `PIC ${unit.name.replace('Unit ', '')}`,
      data_origin: DATA_ORIGINS.SYNTHETIC,
      updated_at: new Date().toISOString(),
    };
    const res = await createAsset(payload);
    setAssets((prev) => [{ ...payload, ...res.data }, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
    setForm(EMPTY_FORM);
    setShowForm(false);
    setFeedback(`Aset ${res.data?.id || payload.hostname} berhasil ditambahkan (simulasi lokal).`);
  }

  async function handleDelete(id) {
    await deleteAsset(id);
    setAssets((prev) => prev.filter((item) => item.id !== id));
    setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    if (selected?.id === id) setSelected(null);
    setFeedback(`Aset ${id} dihapus dari tampilan sesi ini.`);
  }

  const selectClass =
    'h-10 rounded-lg border border-line bg-surface-card pl-3 pr-8 text-[13px] font-medium text-ink transition-colors hover:border-line-strong focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aset Digital"
        description="Registri aset web laboratorium, kepemilikan unit, dan tingkat kritikalitas layanan."
        actions={
          <>
            {isAdmin && (
              <Button size="sm" onClick={() => setShowForm((v) => !v)}>
                <Icon name={showForm ? 'X' : 'Plus'} size={15} />
                <span>{showForm ? 'Tutup form' : 'Tambah aset'}</span>
              </Button>
            )}
          </>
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

      {showForm && isAdmin && (
        <Card className="animate-enter">
          <CardContent className="pt-5">
            <h2 className="text-[15px] font-bold text-ink">Registrasi aset baru</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              Data baru hanya disimpan pada sesi simulasi frontend hingga endpoint tulis aktif.
            </p>
            <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <FormField
                id="asset-name"
                label="Nama aset"
                placeholder="Portal Akademik"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <FormField
                id="asset-hostname"
                label="Hostname"
                placeholder="lab.test"
                value={form.hostname}
                onChange={(e) => setForm((f) => ({ ...f, hostname: e.target.value }))}
                required
              />
              <FormField
                id="asset-ip"
                label="Alamat IP"
                placeholder="192.168.56.60"
                value={form.ip}
                onChange={(e) => setForm((f) => ({ ...f, ip: e.target.value }))}
              />
              <div className="space-y-1.5">
                <label htmlFor="asset-unit" className="block text-[13px] font-medium leading-none text-ink">
                  Unit pemilik
                </label>
                <select
                  id="asset-unit"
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
                <label htmlFor="asset-criticality" className="block text-[13px] font-medium leading-none text-ink">
                  Kritikalitas
                </label>
                <div className="flex gap-2">
                  <select
                    id="asset-criticality"
                    value={form.criticality}
                    onChange={(e) => setForm((f) => ({ ...f, criticality: e.target.value }))}
                    className={`${selectClass} min-w-0 flex-1`}
                  >
                    <option value="rendah">Rendah</option>
                    <option value="sedang">Sedang</option>
                    <option value="tinggi">Tinggi</option>
                    <option value="sangat_tinggi">Sangat tinggi</option>
                  </select>
                  <Button type="submit" size="md">Simpan</Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className={`${selected ? 'xl:col-span-8' : 'xl:col-span-12'} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <SearchBar
              id="asset-search"
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
              placeholder="Cari kode, nama, atau hostname"
              className="w-full lg:w-72"
            />
            <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
              {isAdmin && (
                <select
                  value={unitFilter}
                  onChange={(e) => { setUnitFilter(e.target.value); setPage(1); }}
                  className={`${selectClass} w-full sm:w-auto`}
                  aria-label="Filter unit"
                >
                  <option value="">Semua unit</option>
                  {MOCK_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              )}
              <select
                value={critFilter}
                onChange={(e) => { setCritFilter(e.target.value); setPage(1); }}
                className={`${selectClass} w-full sm:w-auto`}
                aria-label="Filter kritikalitas"
              >
                <option value="">Semua kritikalitas</option>
                <option value="sangat_tinggi">Sangat tinggi</option>
                <option value="tinggi">Tinggi</option>
                <option value="sedang">Sedang</option>
                <option value="rendah">Rendah</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-secondary">
              <Spinner />
              <span>Memuat registri aset...</span>
            </div>
          ) : error ? (
            <p className="px-6 py-12 text-center text-sm font-medium text-risk-critical-ink">{error}</p>
          ) : assets.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm font-medium text-ink-muted">
              Tidak ada aset yang sesuai dengan filter saat ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b border-line-subtle bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-5 py-3">Aset</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Alamat IP</th>
                    <th className="px-4 py-3">Kritikalitas</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {assets.map((asset) => {
                    const crit = CRITICALITY_META[asset.criticality] || { label: asset.criticality, tone: 'neutral' };
                    const isSelected = selected?.id === asset.id;
                    return (
                      <tr
                        key={asset.id}
                        className={`transition-colors hover:bg-surface-elevated ${isSelected ? 'bg-surface-elevated/80' : ''}`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-elevated text-brand-600 dark:text-brand-400">
                              <Icon name="Globe" size={16} strokeWidth={1.8} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-ink">{asset.name}</p>
                              <p className="mt-0.5 truncate text-[12px] text-ink-muted">
                                {asset.hostname} &middot; <span className="tabular-nums">{asset.id}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[13px] font-medium text-ink-secondary">
                          {asset.unit_name}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-[13px] font-medium text-ink-secondary">
                          {asset.ip}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusDot tone={crit.tone} label={crit.label} />
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="ghost" size="sm" onClick={() => handleSelect(asset)}>
                              Detail
                            </Button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDelete(asset.id)}
                                aria-label={`Hapus ${asset.name}`}
                                className="touch-target inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-risk-critical-bg hover:text-risk-critical-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-risk-critical/40"
                              >
                                <Icon name="Trash2" size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-line-subtle px-5 py-3 text-[12.5px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="tabular-nums">
              Menampilkan {assets.length} dari {pagination.total} aset
            </span>
            <Pagination
              page={page}
              totalPages={Math.max(1, pagination.totalPages || 1)}
              onPageChange={setPage}
            />
          </div>
        </Card>

        {selected && (
          <Card className="animate-enter xl:col-span-4">
            <CardContent className="space-y-5 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-medium text-ink-muted">{selected.id}</p>
                  <h2 className="mt-0.5 text-[16px] font-bold text-ink">{selected.name}</h2>
                  <p className="text-[13px] text-ink-secondary">{selected.hostname}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Tutup detail aset"
                  className="touch-target inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
                >
                  <Icon name="X" size={16} />
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line-subtle bg-surface-elevated p-4 text-[12.5px]">
                <div>
                  <dt className="text-ink-muted">Unit pemilik</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{selected.unit_name}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">PIC</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{selected.pic_name || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Alamat IP</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-ink">{selected.ip}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Diperbarui</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-ink">
                    {formatDateTime(selected.updated_at)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-ink-muted">Endpoint monitoring</dt>
                  <dd className="mt-0.5 break-all font-semibold text-brand-600 dark:text-brand-400">
                    {selected.endpoint}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-[13px] font-bold text-ink">Riwayat aktivitas aset</h3>
                {detailHistory.length === 0 ? (
                  <p className="mt-2 text-[12.5px] text-ink-muted">
                    Belum ada catatan perubahan khusus untuk aset ini.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {detailHistory.map((log) => (
                      <li
                        key={log.id}
                        className="rounded-xl border border-line-subtle bg-surface-elevated px-3.5 py-2.5 text-[12.5px]"
                      >
                        <p className="font-semibold text-ink">{log.detail?.summary || log.action}</p>
                        <p className="mt-0.5 text-[11.5px] text-ink-muted">
                          {log.actor_name} &middot; {formatDateTime(log.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}