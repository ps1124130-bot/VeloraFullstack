import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR, paiseToInr, resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, ConfirmDialog, Modal, SkeletonCard } from '../../components/common/UI';

export const AdminPackages = () => {
  const [packages, setPackages] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    occasionId: '',
    tier: 'Basic',
    name: '',
    priceInr: '',
    description: '',
    image: '',
    inclusionsText: '',
    exclusionsText: '',
    featured: false,
    active: true,
    imageFile: null,
  });

  const toast = useToast();

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/admin/packages'), api.get('/admin/occasions')])
      .then(([pkgRes, occRes]) => {
        setPackages(pkgRes.data.packages || []);
        setOccasions(occRes.data.occasions || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      occasionId: occasions[0]?._id || '',
      tier: 'Basic',
      name: '',
      priceInr: '',
      description: '',
      image: '',
      inclusionsText: '',
      exclusionsText: '',
      featured: false,
      active: true,
      imageFile: null,
    });
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditing(pkg);
    setForm({
      occasionId: pkg.occasion?._id || pkg.occasion,
      tier: pkg.tier,
      name: pkg.name,
      priceInr: paiseToInr(pkg.pricePaise),
      description: pkg.description,
      image: pkg.image,
      inclusionsText: (pkg.inclusions || []).join('\n'),
      exclusionsText: (pkg.exclusions || []).join('\n'),
      featured: pkg.featured,
      active: pkg.active,
      imageFile: null,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('occasionId', form.occasionId);
      fd.append('tier', form.tier);
      fd.append('name', form.name);
      fd.append('priceInr', form.priceInr);
      fd.append('description', form.description);
      fd.append('image', form.image);
      fd.append('featured', String(form.featured));
      fd.append('active', String(form.active));
      fd.append(
        'inclusions',
        JSON.stringify(form.inclusionsText.split('\n').map((s) => s.trim()).filter(Boolean))
      );
      fd.append(
        'exclusions',
        JSON.stringify(form.exclusionsText.split('\n').map((s) => s.trim()).filter(Boolean))
      );
      if (form.imageFile) fd.append('imageFile', form.imageFile);

      if (editing) {
        await api.patch(`/admin/packages/${editing._id}`, fd);
        toast.success('Package updated.');
      } else {
        await api.post('/admin/packages', fd);
        toast.success('Package created.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/packages/${deleteTarget._id}`);
      toast.success('Package deleted.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Packages Management</h2>
          <p className="text-sm text-[#6E5A52]">
            Configure Basic, Premium, and Luxury pricing, inclusions, and images across all occasions.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Create Package
        </Button>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <Card key={pkg._id} className="overflow-hidden flex flex-col">
              <img
                src={resolveAssetUrl(pkg.image)}
                alt={pkg.name}
                className="h-40 w-full object-cover"
              />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-[#5A1828]">
                    {pkg.occasion?.name} • {pkg.tier}
                  </span>
                  <Badge status={pkg.active ? 'Accepted' : 'Cancelled'} />
                </div>
                <div className="flex items-start justify-between gap-2 mt-1">
                  <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">{pkg.name}</h3>
                  <span className="font-bold text-[#5A1828]">{formatINR(pkg.pricePaise)}</span>
                </div>
                <p className="text-xs text-[#6E5A52] mt-1 line-clamp-2 flex-1">{pkg.description}</p>
                <div className="mt-4 pt-3 border-t border-[#EFE7DA] flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(pkg)}>
                    <Edit3 className="w-3.5 h-3.5" /> Update
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleteTarget(pkg)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update ${editing.name}` : 'Create Decoration Package'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Occasion *</label>
              <select
                value={form.occasionId}
                onChange={(e) => setForm({ ...form, occasionId: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
                required
              >
                {occasions.map((o) => (
                  <option key={o._id} value={o._id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Tier *</label>
              <select
                value={form.tier}
                onChange={(e) => setForm({ ...form, tier: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              >
                <option value="Basic">Basic</option>
                <option value="Premium">Premium</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Package Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Price (INR) *</label>
              <input
                type="number"
                required
                value={form.priceInr}
                onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Description *</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Inclusions (one per line)
              </label>
              <textarea
                rows={4}
                value={form.inclusionsText}
                onChange={(e) => setForm({ ...form, inclusionsText: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Exclusions (one per line)
              </label>
              <textarea
                rows={4}
                value={form.exclusionsText}
                onChange={(e) => setForm({ ...form, exclusionsText: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Image URL</label>
              <input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://..."
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Or Upload Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setForm({ ...form, imageFile: e.target.files?.[0] || null })}
                className="text-xs"
              />
            </div>
          </div>

          <div className="flex gap-6 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#5A1828]"
              />
              Featured on Home Page
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="accent-[#5A1828]"
              />
              Active / Enabled
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update Package' : 'Save Package'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Package"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmText="Delete Package"
      />
    </div>
  );
};
