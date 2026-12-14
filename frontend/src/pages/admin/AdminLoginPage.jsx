import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';

export default function AdminLoginPage() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen emerald-pattern flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl border border-gold-500/40 overflow-hidden">
        <div className="bg-emerald-950 text-parchment-50 px-8 py-8 text-center border-b border-gold-500/30">
          <img
            src="/ponpickle-logo.jpg"
            alt="PONPICKLE Official Logo"
            className="w-20 h-20 mx-auto rounded-full border-2 border-gold-500 shadow-gold object-cover"
          />
          <h1 className="font-display text-3xl font-bold gold-gradient-text mt-4">
            PONPICKLE Owner Portal
          </h1>
          <p className="text-xs text-parchment-200/80 uppercase tracking-[0.2em] mt-1">
            Secure Admin Authentication
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-spice-500/10 border border-spice-500/30 p-3 flex items-center gap-2.5 text-xs text-spice-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@ponpickle.in"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-parchment-300 bg-parchment-50 text-sm focus:outline-none focus:border-gold-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-parchment-300 bg-parchment-50 text-sm focus:outline-none focus:border-gold-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl gold-gradient-bg text-emerald-950 font-bold text-sm shadow-gold hover:brightness-105 disabled:opacity-60 transition-all"
          >
            {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>

          <div className="text-center pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-gold-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Customer Website
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
