import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR, paiseToInr, resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, Modal, SkeletonCard } from '../../components/common/UI';

export const AdminOccasions = () => {
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    shortTagline: '',
    description: '',
    startingPriceInr: '',
    stylesText: '',
    image: '',
    imageFile: null,
    active: true,
  });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const loadOccasions = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/occasions')
      .then(({ data }) => setOccasions(data.occasions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOccasions();
  }, [loadOccasions]);

  const openModal = (occ = null) => {
    setEditing(occ);
    setForm(
      occ
        ? {
            name: occ.name,
            shortTagline: occ.shortTagline || '',
            description: occ.description || '',
            startingPriceInr: paiseToInr(occ.startingPricePaise),
            stylesText: (occ.availableStyles || []).join(', '),
            image: occ.image || '',
            imageFile: null,
            active: occ.active,
          }
        : {
            name: '',
            shortTagline: '',
            description: '',
            startingPriceInr: 15000,
            stylesText: '',
            image: '',
            imageFile: null,
            active: true,
          }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('shortTagline', form.shortTagline);
      fd.append('description', form.description);
      fd.append('startingPriceInr', String(Number(form.startingPriceInr)));
      fd.append(
        'availableStyles',
        JSON.stringify(form.stylesText.split(',').map((s) => s.trim()).filter(Boolean))
      );
      fd.append('image', form.image);
      fd.append('active', String(form.active));
      if (form.imageFile) {
        fd.append('imageFile', form.imageFile);
      }

      if (editing) {
        await api.patch(`/admin/occasions/${editing._id}`, fd);
        toast.success('Occasion updated.');
      } else {
        await api.post('/admin/occasions', fd);
        toast.success('Occasion created.');
      }
      setModalOpen(false);
      loadOccasions();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Occasion Management</h2>
          <p className="text-sm text-[#6E5A52]">
            Update starting prices, descriptions, available styles, images, and active visibility for each occasion.
          </p>
        </div>
        <Button onClick={() => openModal(null)}>
          <Plus className="w-4 h-4" /> Add Occasion
        </Button>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {occasions.map((occ) => (
            <Card key={occ._id} className="overflow-hidden flex flex-col">
              <img src={resolveAssetUrl(occ.image)} alt={occ.name} className="h-36 w-full object-cover" />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-bold text-[#3D0E1B]">{occ.name}</h3>
                  <Badge status={occ.active ? 'Accepted' : 'Cancelled'} />
                </div>
                <div className="text-sm font-bold text-[#5A1828] mt-1">
                  Starting: {formatINR(occ.startingPricePaise)}
                </div>
                <p className="text-xs text-[#6E5A52] mt-1.5 flex-1">{occ.shortTagline}</p>
                <Button size="sm" variant="outline" className="mt-4" onClick={() => openModal(occ)}>
                  <Edit3 className="w-3.5 h-3.5" /> Update
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update ${editing.name}` : 'New Occasion Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Occasion Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Starting Price (INR) *</label>
              <input
                type="number"
                required
                value={form.startingPriceInr}
                onChange={(e) => setForm({ ...form, startingPriceInr: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Tagline</label>
            <input
              value={form.shortTagline}
              onChange={(e) => setForm({ ...form, shortTagline: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Description *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
              Available Styles (comma separated)
            </label>
            <input
              value={form.stylesText}
              onChange={(e) => setForm({ ...form, stylesText: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Image URL</label>
              <input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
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
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="accent-[#5A1828]"
            />
            Active on Public Services
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update Occasion' : 'Save Occasion'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
