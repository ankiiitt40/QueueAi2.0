import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Loader2, Sparkles } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'react-hot-toast';

const RegisterPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { register, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const success = await register(name, email, password);
      if (success) {
        toast.success('Account created! Welcome to QueueAI.', { icon: '✨' });
        navigate('/');
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f9f8f6] p-4 relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-[#b4cbd9]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-[#c5e132]/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="kin-card w-full max-w-[460px] p-12 relative z-10"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-[24px] bg-[#f3f1ed] mb-8">
            <Sparkles className="w-8 h-8 text-[#2c1810]" />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6b5d56]/60 mb-2">Neural Onboarding</p>
          <h1 className="serif text-4xl font-medium text-[#2c1810]">Create Account</h1>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#f49b6d]/10 border border-[#f49b6d]/20 text-[#f49b6d] text-[10px] font-bold uppercase tracking-widest p-4 rounded-xl mb-8 flex justify-between items-center"
          >
            {error}
            <button onClick={clearError} className="hover:opacity-70 text-lg">×</button>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6b5d56]/60 ml-1">Commander Name</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b5d56]/40" />
              <input 
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-[#f3f1ed] border border-black/5 rounded-2xl text-sm text-[#2c1810] outline-none focus:border-[#4a3728]/20 transition-all font-medium"
                placeholder="John Doe"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6b5d56]/60 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b5d56]/40" />
              <input 
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-[#f3f1ed] border border-black/5 rounded-2xl text-sm text-[#2c1810] outline-none focus:border-[#4a3728]/20 transition-all font-medium"
                placeholder="name@nexus.ai"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6b5d56]/60 ml-1">Access Key</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b5d56]/40" />
              <input 
                type="password"
                required
                minLength="6"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-[#f3f1ed] border border-black/5 rounded-2xl text-sm text-[#2c1810] outline-none focus:border-[#4a3728]/20 transition-all font-medium"
                placeholder="Min. 6 characters"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#2c1810] text-white rounded-full py-4 mt-6 text-sm font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-3 shadow-lg shadow-[#2c1810]/10 hover:opacity-95 transition-opacity"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Initialize Account'
            )}
          </button>
        </form>

        <p className="text-center text-[#6b5d56] text-[11px] font-medium mt-10">
          Already part of the Nexus? {' '}
          <Link to="/login" className="text-[#2c1810] font-bold hover:underline">Log In</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
