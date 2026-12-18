import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const TwitterCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing'); // 'processing', 'success', 'error'

  const started = React.useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const finalizeLogin = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      
      if (!code || !state) {

        setStatus('error');
        return;
      }

      try {
        // 🚀 ROBUST LINK: Explicitly send both camelCase and snake_case for maximum compatibility
        await api.post('/accounts/auth/callback', {
          code,
          state
        });


        
        // Cleanup
        localStorage.removeItem('twitter_oauth_state');
        localStorage.removeItem('twitter_oauth_verifier');

        setStatus('success');
        toast.success('Agent linked successfully!');
        
        setTimeout(() => {
          navigate('/');
        }, 2000);
      } catch {

        setStatus('error');
        toast.error('Failed to link agent');
      }
    };

    finalizeLogin();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen bg-[#fcfaf7] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[32px] p-12 shadow-xl border border-black/5 text-center">
        {status === 'processing' && (
          <div className="space-y-6">
            <div className="w-20 h-20 bg-accent-orange/10 rounded-3xl flex items-center justify-center mx-auto animate-pulse">
              <Loader2 size={40} className="text-accent-orange animate-spin" />
            </div>
            <h2 className="serif text-3xl text-[#2c1810]">Finalizing Neural Link</h2>
            <p className="text-sm text-[#6b5d56] leading-relaxed">
              Synchronizing with X... Please do not close this window.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-6">
            <div className="w-20 h-20 bg-green-50 rounded-3xl flex items-center justify-center mx-auto">
              <CheckCircle2 size={40} className="text-green-500" />
            </div>
            <h2 className="serif text-3xl text-[#2c1810]">Success!</h2>
            <p className="text-sm text-[#6b5d56] leading-relaxed">
              Agent has been linked securely. Redirecting to your dashboard...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-6">
            <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto">
              <XCircle size={40} className="text-red-500" />
            </div>
            <h2 className="serif text-3xl text-[#2c1810]">Link Failed</h2>
            <p className="text-sm text-[#6b5d56] leading-relaxed">
              Something went wrong during the synchronization.
            </p>
            <button 
              onClick={() => navigate('/dashboard')}
              className="w-full bg-[#2c1810] text-white rounded-full py-4 text-[10px] font-black uppercase tracking-[0.2em]"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TwitterCallback;
