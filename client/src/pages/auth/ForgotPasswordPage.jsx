import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { BrandLogo, Button, Card } from '../../components/common/UI';

export const ForgotPasswordPage = () => {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.info(data.message);
      setStep('reset');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { email, otp, newPassword });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-[#FAF6F0]">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-6">
          <BrandLogo compact />
          <h1 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-4">Reset Password</h1>
          <p className="text-xs text-[#6E5A52] mt-1">
            {step === 'email'
              ? 'We will send a 6-digit reset OTP to your verified email.'
              : 'Enter the OTP and choose a strong new password.'}
          </p>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Registered email address"
              className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#5A1828]"
            />
            <Button type="submit" loading={loading} className="w-full">
              Send Reset OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-4 py-2.5 text-sm tracking-widest outline-none focus:border-[#5A1828]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#5A1828]"
            />
            <Button type="submit" loading={loading} className="w-full">
              Update Password
            </Button>
          </form>
        )}

        <div className="mt-5 text-center text-xs">
          <Link to="/login" className="text-[#5A1828] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </Card>
    </div>
  );
};
