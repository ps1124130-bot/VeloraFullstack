import { useState } from 'react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { Button, Card } from '../../components/common/UI';

export const ProfileSettings = () => {
  const { user, refreshMe } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState(
    user?.emailPreferences || {
      bookingUpdates: true,
      paymentReminders: true,
      promotionalOffers: false,
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', {
        fullName,
        phone,
        emailPreferences: prefs,
      });
      await refreshMe();
      toast.success(data.message);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const { data } = await api.patch('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      toast.success(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#3D0E1B]">Profile Settings</h2>
        <p className="text-sm text-[#6E5A52]">
          Manage your contact details, email notification preferences, and account security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-serif text-2xl font-bold text-[#3D0E1B] mb-4">Personal Information</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Email Address</label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full bg-[#EFE7DA]/60 border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm text-[#6E5A52]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Phone Number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
              />
            </div>

            <div className="pt-2 space-y-2 border-t border-[#EFE7DA]">
              <span className="text-xs font-bold text-[#3D0E1B] block">Email Preferences</span>
              {[
                { key: 'bookingUpdates', label: 'Booking & proposal updates' },
                { key: 'paymentReminders', label: 'Payment receipts & reminders' },
                { key: 'promotionalOffers', label: 'Seasonal decor lookbooks' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 text-xs text-[#2B211E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[item.key])}
                    onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                    className="accent-[#5A1828]"
                  />
                  {item.label}
                </label>
              ))}
            </div>

            <Button type="submit" loading={savingProfile}>
              Save Changes
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-serif text-2xl font-bold text-[#3D0E1B] mb-4">Change Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                  placeholder="Leave blank if signed up via Google only"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5A1828]"
                  placeholder="Minimum 8 characters"
                />
              </div>
              <Button type="submit" variant="outline" loading={savingPass}>
                Update Password
              </Button>
            </form>
          </Card>

          <Card className="p-6 bg-[#FAF6F0]">
            <h4 className="font-serif text-xl font-bold text-[#3D0E1B] mb-2">Account Information</h4>
            <div className="text-xs text-[#6E5A52] space-y-1.5">
              <div>Verification Status: <strong className="text-emerald-700">{user?.isVerified ? 'Verified' : 'Pending'}</strong></div>
              <div>Google Linked: <strong>{user?.hasGoogleLinked ? 'Yes' : 'No'}</strong></div>
              <div>Member Since: <strong>{formatDate(user?.createdAt)}</strong></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
