import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, ArrowRight } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password);
    if (success) {
      navigate('/');
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-12">
      {/* Left: Brand Canvas */}
      <div className="flex flex-col justify-between border-b border-ink bg-brand p-8 text-ink lg:col-span-6 lg:border-r lg:border-b-0 lg:p-14">
        <div className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-xs bg-ink" />
          <span className="text-lg font-black tracking-tight">QUEUEAI.</span>
        </div>

        <div className="my-12">
          <span className="inline-block rounded bg-yellow px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">
            Creative Automation Studio
          </span>
          <h1 className="mt-5 text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
            CREATE.
            <br />
            SCHEDULE.
            <br />
            SWITCH OFF.
          </h1>
          <p className="mt-5 max-w-md text-sm font-medium text-ink/80">
            AI-powered content operations with durable BullMQ scheduling and Playwright browser automation.
          </p>
        </div>

        <p className="font-mono text-xs font-semibold text-ink/70">
          QUEUEAI STUDIO — EDITION 2.0
        </p>
      </div>

      {/* Right: Clean Editorial Form */}
      <div className="flex items-center justify-center p-8 lg:col-span-6 lg:p-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <h2 className="text-3xl font-black tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-grey-glitch">
            Access your automation workspace.
          </p>

          {error && (
            <div className="mt-6 flex items-center justify-between rounded-md border border-orange bg-orange/15 px-4 py-3 text-xs font-bold text-ink">
              <span>{error}</span>
              <button type="button" onClick={clearError} className="text-base leading-none">
                ×
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="primary-button w-full py-3"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : null}
              Sign in <ArrowRight size={15} />
            </button>

            <button
              type="button"
              onClick={() => {
                useAuthStore.setState({
                  isAuthenticated: true,
                  user: { username: 'Ankit (Demo)', email: 'demo@queueai.studio', plan: 'pro' },
                });
                navigate('/');
              }}
              className="secondary-button w-full py-2.5 text-xs"
            >
              Preview UI without Login (Demo Mode)
            </button>
          </form>

          <p className="mt-6 text-center text-xs font-medium text-grey-glitch">
            New to QueueAI?{' '}
            <Link to="/register" className="font-bold text-ink underline hover:text-brand">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
