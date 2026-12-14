import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/useAuthStore';
import logoImg from '@/assets/logo.png';
import { 
  Lock, 
  User, 
  AlertCircle, 
  ArrowRight, 
  ShieldCheck, 
  Loader2, 
  Eye, 
  EyeOff 
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localErrorMsg, setErrorMsg] = useState<string | null>(null);
  const authError = useAuthStore((s) => s.error);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const errorMsg = localErrorMsg || authError;
  const navigate = useNavigate();

  // If already authenticated and profile loaded, navigate directly to dashboard
  useEffect(() => {
    if (user && profile && profile.organizationId && profile.active !== false) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, profile, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    useAuthStore.getState().setError(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !password) {
      setErrorMsg('Please enter both your phone number/email and password.');
      return;
    }

    setLoading(true);

    try {
      await authService.login(cleanIdentifier, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      console.error('Login error:', err);
      const msg = err instanceof Error ? err.message : 'Invalid credentials.';
      const lower = msg.toLowerCase();

      if (
        lower.includes('user-not-found') ||
        lower.includes('wrong-password') ||
        lower.includes('invalid-credential') ||
        lower.includes('invalid-login-credentials')
      ) {
        setErrorMsg('Invalid phone number/email or password. Please verify your credentials.');
      } else if (lower.includes('too-many-requests')) {
        setErrorMsg('Access temporarily blocked due to multiple failed login attempts. Please reset your password or try later.');
      } else if (lower.includes('user-disabled') || lower.includes('deactivated') || lower.includes('suspended')) {
        setErrorMsg('This account has been deactivated or disabled. Please contact your Videep administrator.');
      } else if (lower.includes('network') || lower.includes('offline')) {
        setErrorMsg('Network error: Unable to connect to authentication server. Please check your internet connection.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-slate-50 p-6 select-none">
      <div className="w-full max-w-md">
        {/* Brand Header with Company Logo */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-4 flex items-center justify-center">
            <img 
              src={logoImg} 
              alt="Videep Solar Systems" 
              className="h-16 object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-navy-900">
            Enterprise Desktop Portal
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            CRM • Inventory • Billing Software
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-xl relative overflow-hidden">
          {/* Solar Yellow / Gold Top Accent Stripe */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-solar-500 via-amber-400 to-solar-600" />

          <div className="mb-6">
            <h2 className="text-lg font-bold text-navy-900">Sign In to Your Account</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your phone number or email address to access company records.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone Number or Email Address
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter phone number or email address"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-solar-500 focus:border-transparent focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <Link 
                  to="/forgot-password" 
                  className="text-xs text-solar-600 hover:text-solar-700 font-semibold transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-solar-500 focus:border-transparent focus:bg-white transition-all"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none p-0.5 rounded cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-solar-400" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4 text-solar-400" />
                </>
              )}
            </button>
          </form>

          {/* Footer Tenant Info */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Multi-Tenant Enterprise Security Active</span>
          </div>
        </div>

        {/* Footer Navigation Links */}
        <div className="mt-6 flex flex-col items-center gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs">
            <Link to="/privacy-policy" className="hover:text-navy-900 hover:underline transition-colors font-medium text-slate-600">
              Privacy Policy
            </Link>
            <span className="text-slate-300">•</span>
            <Link to="/terms-of-service" className="hover:text-navy-900 hover:underline transition-colors font-medium text-slate-600">
              Terms of Service
            </Link>
            <span className="text-slate-300">•</span>
            <Link to="/delete-account" className="hover:text-navy-900 hover:underline transition-colors font-medium text-slate-600">
              Account Deletion
            </Link>
          </div>
          <p className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} VIDEEP SOLAR SYSTEMS • All rights reserved
          </p>
        </div>
      </div>
    </div>
  );
};
