import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo, Button, Card } from '../../components/common/UI';

export const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { persistSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/admin/login', { email, password });
      persistSession(data.user, data.token);
      toast.success('Admin session authenticated.');
      navigate('/admin');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#3D0E1B]">
      <Card className="w-full max-w-md p-8 border-[#C8A253]/60">
        <div className="text-center mb-6">
          <BrandLogo compact />
          <div className="inline-flex items-center gap-1.5 mt-4 px-3 py-1 rounded-full bg-[#3D0E1B] text-[#E8D5A3] text-[11px] font-semibold uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" /> Protected Admin Portal
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-3">
            Concierge Sign In
          </h1>
          <p className="text-xs text-[#6E5A52] mt-1">
            Restricted to authorized VELORA administrators.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-3.5 py-2.5 text-sm outline-none"
                placeholder="admin@veloraevents.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-3.5 py-2.5 text-sm outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Access Admin Dashboard
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#EFE7DA] text-center text-xs text-[#6E5A52]">
          <Link to="/" className="text-[#5A1828] hover:underline">
            ← Return to Public Website
          </Link>
        </div>
      </Card>
    </div>
  );
};
