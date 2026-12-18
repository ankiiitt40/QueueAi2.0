import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Zap, Shield, Sparkles, Globe, ArrowRight } from 'lucide-react';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'react-hot-toast';

const Pricing = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // 1. Create Order
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/payments/create-order`,
        { amount: 499 },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder',
        amount: data.order.amount,
        currency: data.order.currency,
        name: "QueueAI Neural Elite",
        description: "Monthly Subscription to Unrestricted Intelligence",
        order_id: data.order.id,
        handler: async (response) => {
          try {
            // 2. Verify Payment
            const verifyRes = await axios.post(
              `${import.meta.env.VITE_API_BASE_URL}/payments/verify`,
              response,
              { headers: { Authorization: `Bearer ${token}` } }
            );

            if (verifyRes.data.status === 'success') {
              toast.success('🎉 Welcome to the Neural Elite!');
              // Refresh user data (simplified)
              window.location.href = '/dashboard';
            }
          } catch {
            toast.error('Verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email
        },
        theme: { color: "#f49b6d" },
        modal: {
          ondismiss: function() {
            toast.error('Payment Cancelled - Your neural agent is waiting for an upgrade!');
            setLoading(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      toast.error('Could not initiate payment. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const plans = [
    {
      name: "Standard",
      price: "0",
      description: "For individual experimenters",
      features: [
        "5 Neural Deployments / Month",
        "1 Twitter Agent Linked",
        "Standard Intelligence Engine",
        "Community Support"
      ],
      cta: "Current Plan",
      pro: false
    },
    {
      name: "Neural Elite",
      price: "499",
      description: "For digital orchestrators",
      features: [
        "Unlimited Neural Deployments",
        "Multiple Agent Linking (Fleet)",
        "Advanced Trend Extraction",
        "Priority Support Uptime",
        "Custom Visual Styles"
      ],
      cta: "Upgrade Now",
      pro: true
    }
  ];

  return (
    <div className="min-h-screen bg-[#f9f8f6] text-[#2c1810] py-20 px-6 font-sans">
      <div className="max-w-5xl mx-auto text-center mb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f49b6d]/10 border border-[#f49b6d]/20 text-[#f49b6d] text-sm font-bold mb-6 tracking-wide"
        >
          <Sparkles size={14} />
          <span>Scale Your Digital Presence</span>
        </motion.div>
        <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight text-[#2c1810]">
          Neural Intelligence, <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f49b6d] to-[#d97706]">
            Priced for Growth.
          </span>
        </h1>
        <p className="text-[#6b5d56]/80 text-lg max-w-2xl mx-auto font-medium">
          Choose the plan that fits your ambition. From solo creators to massive neural fleets.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: idx === 0 ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className={`relative p-8 rounded-[32px] border transition-all duration-500 hover:shadow-2xl ${
              plan.pro 
                ? 'bg-white border-[#f49b6d]/30 shadow-xl shadow-[#f49b6d]/5' 
                : 'bg-white/50 border-black/[0.05] shadow-soft'
            }`}
          >
            {plan.pro && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#f49b6d] text-white text-[10px] font-black tracking-widest uppercase shadow-lg">
                Most Popular
              </div>
            )}
            
            <div className="mb-8">
              <h3 className="text-xl font-black mb-2 uppercase tracking-tight text-[#2c1810]">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-4xl font-black text-[#2c1810]">₹{plan.price}</span>
                <span className="text-[#6b5d56]/50 font-bold text-sm">/month</span>
              </div>
              <p className="text-[#6b5d56]/70 text-sm font-medium">{plan.description}</p>
            </div>

            <div className="space-y-4 mb-10">
              {plan.features.map((feat, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <div className={`mt-1 p-0.5 rounded-full ${plan.pro ? 'bg-[#f49b6d]/20 text-[#f49b6d]' : 'bg-black/5 text-[#6b5d56]'}`}>
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <span className="text-[#2c1810]/80 font-semibold">{feat}</span>
                </div>
              ))}
            </div>

            <button
              onClick={plan.pro ? handlePayment : null}
              disabled={loading || (user?.plan === 'pro' && plan.pro) || (user?.plan === 'free' && !plan.pro)}
              className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 ${
                plan.pro
                  ? 'bg-[#f49b6d] text-white hover:bg-[#e88a5d] shadow-lg shadow-[#f49b6d]/25'
                  : 'bg-black/[0.03] text-[#6b5d56]/40 cursor-not-allowed'
              }`}
            >
              {loading && plan.pro ? 'Neural Syncing...' : plan.cta}
              <ArrowRight size={18} />
            </button>
          </motion.div>
        ))}
      </div>

      <div className="mt-20 grid md:grid-cols-3 gap-8 max-w-4xl mx-auto opacity-40">
        <div className="flex flex-col items-center gap-3">
          <div className="p-3 rounded-2xl bg-white shadow-sm border border-black/[0.03]">
            <Shield size={20} className="text-[#f49b6d]" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#2c1810]">Encrypted Checkout</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="p-3 rounded-2xl bg-white shadow-sm border border-black/[0.03]">
            <Zap size={20} className="text-amber-500" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#2c1810]">Instant Activation</span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="p-3 rounded-2xl bg-white shadow-sm border border-black/[0.03]">
            <Globe size={20} className="text-cyan-600" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#2c1810]">Neural Fleet Access</span>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
