import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChefHat, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';

export default function AdminLoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Welcome back to your kitchen dashboard!');
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#E6DACB] rounded-3xl p-7 sm:p-9 shadow-sm space-y-6">
        <div className="flex justify-end">
          <LanguageToggle compact />
        </div>
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#C86D44] text-white flex items-center justify-center mx-auto">
            <ChefHat className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#3E2A20]">
            {t('admin.loginTitle')}
          </h1>
          <p className="text-xs text-[#6E5649]">
            {t('admin.loginSub')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              {t('admin.email')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6E5649] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gharkakhana.local"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              {t('admin.password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6E5649] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C86D44] hover:bg-[#A95430] disabled:opacity-50 text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {submitting ? '...' : t('admin.signIn')}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[#F2EBE1]">
          <Link to="/" className="text-xs font-semibold text-[#6E5649] hover:text-[#C86D44]">
            ← Back to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
