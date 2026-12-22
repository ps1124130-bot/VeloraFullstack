import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock, Mail } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo, Button, Card } from '../../components/common/UI';

const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const initialClientId =
  envClientId && !envClientId.includes('your_google_client_id') ? envClientId : '';

export const LoginPage = () => {
  const [mode, setMode] = useState('password'); // 'password' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(initialClientId);
  const [googleReady, setGoogleReady] = useState(false);

  const googleBtnRef = useRef(null);
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/customer/dashboard';
  const { persistSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Always resolve Google OAuth client ID from backend config if not present in Vite env
  useEffect(() => {
    if (googleClientId) return;
    api
      .get('/auth/config')
      .then(({ data }) => {
        if (data?.googleEnabled && data.googleClientId) {
          setGoogleClientId(data.googleClientId);
        }
      })
      .catch(() => {});
  }, [googleClientId]);

  // Wait for Google Identity Services script and render official Sign-In button
  useEffect(() => {
    if (!googleClientId) return undefined;

    let cancelled = false;
    let pollTimer = null;

    const initGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          try {
            setLoading(true);
            const { data } = await api.post('/auth/google', { idToken: response.credential });
            persistSession(data.user, data.token);
            toast.success('Signed in with Google!');
            navigate(redirect);
          } catch (err) {
            toast.error(extractApiError(err, 'Google Sign-In failed.'));
          } finally {
            setLoading(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: googleBtnRef.current.offsetWidth || 360,
        text: 'continue_with',
      });
      setGoogleReady(true);
      return true;
    };

    if (!initGoogleButton()) {
      // Ensure script tag exists if not yet loaded
      if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      let attempts = 0;
      pollTimer = setInterval(() => {
        attempts += 1;
        if (initGoogleButton() || attempts > 40) {
          clearInterval(pollTimer);
        }
      }, 150);
    }

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [googleClientId, navigate, persistSession, redirect, toast]);

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password, rememberMe });
      persistSession(data.user, data.token);
      toast.success(`Welcome back, ${data.user.fullName}!`);
      navigate(redirect);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/otp/request', { email });
      toast.info(data.message);
      setOtpSent(true);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/otp/verify', { email, otp, rememberMe });
      persistSession(data.user, data.token);
      toast.success(`Welcome back, ${data.user.fullName}!`);
      navigate(redirect);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-[#FAF6F0]">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <div className="text-center mb-6">
          <BrandLogo compact />
          <h1 className="font-serif text-3xl font-bold text-[#3D0E1B] mt-4">Customer Sign In</h1>
          <p className="text-xs text-[#6E5A52] mt-1">
            Access your event bookings, invoices, and concierge messages.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFE7DA] rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('password')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'password' ? 'bg-[#5A1828] text-[#FAF6F0] shadow-xs' : 'text-[#3D0E1B]'
            }`}
          >
            Password Login
          </button>
          <button
            type="button"
            onClick={() => setMode('otp')}
            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'otp' ? 'bg-[#5A1828] text-[#FAF6F0] shadow-xs' : 'text-[#3D0E1B]'
            }`}
          >
            Email OTP Login
          </button>
        </div>

        {mode === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-3.5 py-2.5 text-sm outline-none"
                  placeholder="you@example.com"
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

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-[#6E5A52] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#5A1828]"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-[#5A1828] font-medium hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>
        ) : (
          <form onSubmit={otpSent ? handleVerifyOtp : handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                Registered &amp; Verified Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6E5A52] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF6F0] border border-[#EFE7DA] focus:border-[#5A1828] rounded-xl pl-10 pr-3.5 py-2.5 text-sm outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {otpSent && (
              <div>
                <label className="block text-xs font-semibold text-[#3D0E1B] mb-1">
                  6-Digit Single-Use OTP (Valid 5 mins)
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
            )}

            <Button type="submit" loading={loading} className="w-full">
              {otpSent ? 'Verify OTP & Sign In' : 'Send Login OTP'}
            </Button>
            {otpSent && (
              <button
                type="button"
                onClick={handleRequestOtp}
                className="w-full text-xs text-[#5A1828] hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
            )}
          </form>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#EFE7DA]" />
          <span className="text-[11px] uppercase tracking-wider text-[#6E5A52]">Or</span>
          <div className="h-px flex-1 bg-[#EFE7DA]" />
        </div>

        {googleClientId ? (
          <div>
            <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
            {!googleReady && (
              <button
                type="button"
                onClick={() => {
                  if (window.google?.accounts?.id) {
                    window.google.accounts.id.prompt();
                  } else {
                    toast.error('Google Sign-In script is blocked or still loading. Check your network/ad-blocker.');
                  }
                }}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#EFE7DA] bg-white hover:bg-[#FAF6F0] text-sm font-medium text-[#2B211E] cursor-pointer"
              >
                <img
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt="Google"
                  className="w-4 h-4"
                />
                Continue with Google
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              toast.info(
                'Google OAuth is not configured on the backend/frontend yet. Add GOOGLE_CLIENT_ID in server/.env.'
              )
            }
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#EFE7DA] bg-white hover:bg-[#FAF6F0] text-sm font-medium text-[#2B211E] cursor-pointer"
          >
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Google"
              className="w-4 h-4"
            />
            Continue with Google
          </button>
        )}

        <div className="mt-6 pt-5 border-t border-[#EFE7DA] text-center space-y-2 text-xs text-[#6E5A52]">
          <p>
            New to VELORA?{' '}
            <Link to="/register" className="text-[#5A1828] font-semibold hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            Staff member?{' '}
            <Link to="/admin/login" className="text-[#3D0E1B] font-medium hover:underline">
              Admin Concierge Portal →
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};
