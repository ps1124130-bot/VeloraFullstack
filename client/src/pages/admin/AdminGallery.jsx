import { useCallback, useEffect, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { resolveAssetUrl } from '../../utils/format';
import { Badge, Button, Card, ConfirmDialog, Modal, SkeletonCard } from '../../components/common/UI';

const GALLERY_CATEGORIES = [
  'Weddings',
  'Engagements',
  'Birthdays',
  'Anniversaries',
  'Baby Showers',
  'Bridal Showers',
  'Corporate Events',
  'Receptions',
  'Haldi and Mehndi',
  'Housewarmings',
  'Customized Decorations',
];

export const AdminGallery = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadModal, setUploadModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Weddings',
    tags: '',
    published: true,
    featured: false,
    imageUrl: '',
    files: [],
    imageFile: null,
  });

  const toast = useToast();

  const loadGallery = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/gallery')
      .then(({ data }) => setItems(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      title: '',
      description: '',
      category: 'Weddings',
      tags: '',
      published: true,
      featured: false,
      imageUrl: '',
      files: [],
      imageFile: null,
    });
    setUploadModal(true);
  };

  const openUpdateModal = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || 'Weddings',
      tags: (item.tags || []).join(', '),
      published: Boolean(item.published),
      featured: Boolean(item.featured),
      imageUrl: item.imageUrl || '',
      files: [],
      imageFile: null,
    });
    setUploadModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('tags', form.tags);
      fd.append('published', String(form.published));
      fd.append('featured', String(form.featured));

      if (editingItem) {
        if (form.imageUrl) fd.append('imageUrl', form.imageUrl);
        if (form.imageFile) fd.append('imageFile', form.imageFile);
        const { data } = await api.patch(`/admin/gallery/${editingItem._id}`, fd);
        toast.success(data.message || 'Gallery image updated.');
      } else {
        if (form.imageUrl) fd.append('imageUrl', form.imageUrl);
        form.files.forEach((f) => fd.append('images', f));
        const { data } = await api.post('/admin/gallery', fd);
        toast.success(data.message);
      }

      setUploadModal(false);
      loadGallery();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const togglePublish = async (item) => {
    try {
      await api.patch(`/admin/gallery/${item._id}`, { published: !item.published });
      toast.success(item.published ? 'Unpublished from public gallery.' : 'Published to public gallery.');
      loadGallery();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/gallery/${deleteTarget._id}`);
      toast.success('Gallery photo deleted.');
      setDeleteTarget(null);
      loadGallery();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Gallery Management</h2>
          <p className="text-sm text-[#6E5A52]">
            Upload, update, and publish occasion-wise event photographs to the public gallery.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" /> Upload Photos
        </Button>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <Card key={item._id} className="overflow-hidden flex flex-col">
              <img
                src={resolveAssetUrl(item.imageUrl)}
                alt={item.title}
                className="h-48 w-full object-cover"
              />
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#5A1828]">{item.category}</span>
                  <Badge status={item.published ? 'Accepted' : 'Not Selected'} />
                </div>
                <h4 className="font-serif text-lg font-bold text-[#3D0E1B] mt-1">{item.title}</h4>
                <p className="text-xs text-[#6E5A52] mt-1 flex-1">{item.description}</p>
                <div className="mt-4 pt-3 border-t border-[#EFE7DA] flex flex-wrap justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => openUpdateModal(item)}>
                    <Edit3 className="w-3.5 h-3.5" /> Update
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => togglePublish(item)}>
                    {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {item.published ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleteTarget(item)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={uploadModal}
        onClose={() => setUploadModal(false)}
        title={editingItem ? `Update "${editingItem.title}"` : 'Upload Gallery Photographs'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
                placeholder="e.g., Ivory Courtyard Reception"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Occasion Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
              Tags (comma separated)
            </label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="wedding, floral, outdoor"
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          {editingItem ? (
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Replace Photo File (optional)
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EFE7DA] text-[#3D0E1B] text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4" /> Select New Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setForm({ ...form, imageFile: e.target.files?.[0] || null })}
                  className="hidden"
                />
              </label>
              {form.imageFile && (
                <span className="ml-3 text-xs text-[#5A1828] font-semibold">
                  {form.imageFile.name}
                </span>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Upload Multiple Images (JPG, PNG, WEBP)
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EFE7DA] text-[#3D0E1B] text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4" /> Select Image File(s)
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setForm({ ...form, files: Array.from(e.target.files || []) })}
                  className="hidden"
                />
              </label>
              {form.files.length > 0 && (
                <span className="ml-3 text-xs text-[#5A1828] font-semibold">
                  {form.files.length} file(s) selected
                </span>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
              {editingItem ? 'Image URL' : 'Or Direct Image URL (if not uploading file)'}
            </label>
            <input
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full bg-white border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-6 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="accent-[#5A1828]"
              />
              Published to public gallery
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#5A1828]"
              />
              Featured on Home Page
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUploadModal(false)}>Cancel</Button>
            <Button type="submit" loading={uploading}>
              {editingItem ? 'Update Photo' : 'Upload & Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Gallery Image"
        message={`Delete "${deleteTarget?.title}" permanently?`}
        confirmText="Delete"
      />
    </div>
  );
};
