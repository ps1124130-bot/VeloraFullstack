import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/format';
import { Button, Card, SkeletonCard } from '../../components/common/UI';

export const AdminSettings = () => {
  const [settings, setSettings] = useState(null);
  const [customizations, setCustomizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newCust, setNewCust] = useState({ name: '', description: '', priceInr: '', category: 'Florals' });
  const toast = useToast();

  const loadSettings = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/settings')
      .then(({ data }) => {
        setSettings(data.settings);
        setCustomizations(data.customizations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/admin/settings', {
        ...settings,
        defaultAdvancePercentage: Number(settings.defaultAdvancePercentage),
        taxPercentage: Number(settings.taxPercentage),
        paymentDeadlineDaysBeforeEvent: Number(settings.paymentDeadlineDaysBeforeEvent),
      });
      setSettings(data.settings);
      toast.success('Platform settings updated.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomization = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/customizations', {
        ...newCust,
        priceInr: Number(newCust.priceInr),
      });
      toast.success('Customization add-on added.');
      setNewCust({ name: '', description: '', priceInr: '', category: 'Florals' });
      loadSettings();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (loading || !settings) return <SkeletonCard />;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Platform Settings</h2>
        <p className="text-sm text-[#6E5A52]">
          Configure advance payment percentage, GST rate, invoice business details, and add-on customizations.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Business &amp; Payment Rules</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Business Name</label>
              <input
                value={settings.businessName || ''}
                onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Business Email</label>
              <input
                value={settings.businessEmail || ''}
                onChange={(e) => setSettings({ ...settings, businessEmail: e.target.value })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">GST Number</label>
              <input
                value={settings.gstNumber || ''}
                onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Default Advance Percentage (%)
              </label>
              <input
                type="number"
                min={5}
                max={100}
                value={settings.defaultAdvancePercentage}
                onChange={(e) => setSettings({ ...settings, defaultAdvancePercentage: e.target.value })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">GST Tax Percentage (%)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={settings.taxPercentage}
                onChange={(e) => setSettings({ ...settings, taxPercentage: e.target.value })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Payment Deadline (Days Before Event)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={settings.paymentDeadlineDaysBeforeEvent}
                onChange={(e) =>
                  setSettings({ ...settings, paymentDeadlineDaysBeforeEvent: e.target.value })
                }
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Studio Address</label>
            <input
              value={settings.businessAddress || ''}
              onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })}
              className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <Button type="submit" loading={saving}>
            Save Settings
          </Button>
        </form>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="font-serif text-2xl font-bold text-[#3D0E1B]">Add-On Customizations</h3>
        <form onSubmit={handleAddCustomization} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            value={newCust.name}
            onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
            placeholder="Add-on name"
            className="bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
          />
          <input
            value={newCust.description}
            onChange={(e) => setNewCust({ ...newCust, description: e.target.value })}
            placeholder="Description"
            className="bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
          />
          <input
            type="number"
            required
            value={newCust.priceInr}
            onChange={(e) => setNewCust({ ...newCust, priceInr: e.target.value })}
            placeholder="Price (INR)"
            className="bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3 py-2 text-xs"
          />
          <Button type="submit" size="sm">
            <Plus className="w-3.5 h-3.5" /> Add Service
          </Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {customizations.map((c) => (
            <div key={c._id} className="p-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA] flex justify-between items-center text-xs">
              <div>
                <strong className="text-[#3D0E1B]">{c.name}</strong>
                <div className="text-[#6E5A52]">{c.category}</div>
              </div>
              <span className="font-bold text-[#5A1828]">{formatINR(c.pricePaise)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
