import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo, Button, Card } from '../../components/common/UI';

export const RegisterPage = () => {
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  const { persistSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const passwordVal = watch('password');

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/auth/register', values);
      setRegisteredEmail(data.email || values.email);
      setStep('otp');
      toast.success('Verification OTP sent to your email!');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setVerifying(true);
    try {
      const { data } = await api.post('/auth/verify-signup', {
        email: registeredEmail,
        otp,
      });
      persistSession(data.user, data.token);
      toast.success('Email verified! Welcome to VELORA.');
      navigate('/customer/dashboard');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    try {
      const { data } = await api.post('/auth/resend-signup-otp', { email: registeredEmail });
      toast.info(data.message);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-[#FAF6F0]">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <div className="text-center mb-6">
          <BrandLogo compact />
          <h1 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-4">
            {step === 'form' ? 'Create Your Account' : 'Verify Your Email'}
          </h1>
          <p className="text-xs text-[#6E5A52] mt-1">
            {step === 'form'
              ? 'Join VELORA to book luxury decorations and track celebrations.'
              : `Enter the 6-digit OTP sent to ${registeredEmail}`}
          </p>
        </div>

        {step === 'form' ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Full Name *</label>
              <input
                {...register('fullName', { required: 'Full name is required', minLength: 2 })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                placeholder="Aarav Sharma"
              />
              {errors.fullName && <p className="text-xs text-rose-700 mt-1">{errors.fullName.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Email Address *</label>
              <input
                type="email"
                {...register('email', { required: 'Valid email is required' })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-xs text-rose-700 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Phone Number *</label>
              <input
                {...register('phone', { required: 'Phone number is required', minLength: 7 })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                placeholder="+91 98765 43210"
              />
              {errors.phone && <p className="text-xs text-rose-700 mt-1">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Password *</label>
              <input
                type="password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Minimum 8 characters required' },
                })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                placeholder="At least 8 characters"
              />
              {errors.password && <p className="text-xs text-rose-700 mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Confirm Password *</label>
              <input
                type="password"
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: (v) => v === passwordVal || 'Passwords do not match',
                })}
                className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                placeholder="Re-enter password"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-rose-700 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              Register &amp; Send OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                6-Digit Email OTP
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-3.5 py-2.5 text-sm tracking-widest outline-none"
                  placeholder="123456"
                />
              </div>
            </div>
            <Button type="submit" loading={verifying} className="w-full">
              <CheckCircle2 className="w-4 h-4" /> Verify &amp; Complete Signup
            </Button>
            <div className="flex justify-between text-xs pt-1">
              <button
                type="button"
                onClick={handleResend}
                className="text-[#5A1828] hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-[#6E5A52] hover:underline cursor-pointer"
              >
                Edit details
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 pt-5 border-t border-[#EFE7DA] text-center text-xs text-[#6E5A52]">
          Already registered?{' '}
          <Link to="/login" className="text-[#5A1828] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
};
