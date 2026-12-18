import { useState } from 'react';
import { 
  Brain, Sparkles, Target, MessageSquare, Clock, Zap, Star, Quote, RefreshCcw, RefreshCw
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import useAccountStore from '../store/useAccountStore';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import toast from 'react-hot-toast';

const Intelligence = () => {
  const { selectedAccountId } = useAccountStore();
  const queryClient = useQueryClient();

  const [syncing, setSyncing] = useState(false);

  const { data: intel, isLoading, refetch } = useQuery({
    queryKey: ['intelligence', selectedAccountId],
    queryFn: () => api.get('/analytics', { params: { accountId: selectedAccountId } }).then(res => res.data),
    enabled: !!selectedAccountId
  });

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    const syncToastId = toast.loading('Synchronizing latest Twitter metrics and regenerating AI analysis...');
    try {
      const response = await api.post('/analytics/sync', { accountId: selectedAccountId });
      if (response.data?.status === 'success') {
        // Update react-query cache immediately with fresh data
        queryClient.setQueryData(['intelligence', selectedAccountId], response.data.data);
        toast.success('Nexus metrics sync complete!', { id: syncToastId });
        refetch();
      } else {
        toast.error('Failed to sync metrics', { id: syncToastId });
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Error occurred during synchronization', { id: syncToastId });
    } finally {
      setSyncing(false);
    }
  };

  if (!selectedAccountId) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-center px-6">
        <div className="w-20 h-20 rounded-full bg-sidebar flex items-center justify-center mb-6 text-secondary">
          <Brain size={32} />
        </div>
        <h3 className="serif text-3xl mb-4">Awaiting Neural Link</h3>
        <p className="text-secondary max-w-sm text-sm font-medium">Select an agent from the Command Center to synchronize its tactical intelligence.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-10 flex flex-col items-center justify-center py-40">
        <div className="w-12 h-12 border-4 border-accent-coffee border-t-transparent rounded-full animate-spin mb-6" />
        <p className="serif text-2xl animate-pulse text-secondary">Synchronizing Tactical Intelligence...</p>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-6xl w-full mx-auto space-y-12 pb-20">
      <header className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/60 mb-2">Advanced Analytics</p>
          <h2 className="serif text-5xl font-medium">Intelligence Dashboard</h2>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleSync} 
            disabled={syncing}
            className="btn-pill flex items-center gap-2 group disabled:opacity-60"
          >
            <RefreshCcw size={14} className={syncing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'} /> 
            {syncing ? 'Synchronizing...' : 'Re-Sync Nexus'}
          </button>
        </div>
      </header>

      {/* STRATEGIC OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* NEURAL TRAJECTORY */}
          <div className="kin-card p-10">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-widest text-secondary/60 mb-1">Neural Trajectory</h3>
                <p className="text-xs text-secondary/40 font-medium">Engagement velocity over the last 30 days</p>
              </div>
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-coffee" />
                  <span className="text-[10px] font-bold text-secondary uppercase tracking-widest">Growth</span>
                </div>
              </div>
            </div>
            <div className="h-[300px] min-h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={intel?.engagementData || []} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4a3728" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#4a3728" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#00000005" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#6b5d56'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#6b5d56'}} />
                  <Tooltip 
                    contentStyle={{backgroundColor: '#fff', borderRadius: '16px', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)'}} 
                    itemStyle={{fontSize: '12px', fontWeight: 600}}
                  />
                  <Area type="monotone" dataKey="engagements" stroke="#4a3728" strokeWidth={3} fillOpacity={1} fill="url(#colorEngagement)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TOP PERFORMING FRAGMENTS */}
          <div className="space-y-6">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-secondary/60">High-Engaging Fragments</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {intel?.topTweets?.length > 0 ? intel.topTweets.map((tweet, idx) => (
                <div key={idx} className="kin-card p-8 space-y-6 hover:translate-y-[-4px] transition-all cursor-default">
                  <div className="flex justify-between items-start">
                    <div className="w-8 h-8 rounded-lg bg-sidebar flex items-center justify-center text-secondary">
                      <Quote size={14} />
                    </div>
                    <div className="flex items-center gap-2 text-accent-green text-[10px] font-black uppercase tracking-widest">
                      <Target size={12} /> {((tweet.likes + tweet.retweets) / 10).toFixed(1)}% Impact
                    </div>
                  </div>
                  <p className="text-xs text-primary leading-relaxed italic font-medium">"{tweet.text?.substring(0, 120) || 'Intelligence fragment unavailable'}..."</p>
                  <div className="flex gap-4 pt-4 border-t border-black/5">
                    <div className="flex items-center gap-1.5">
                      <Star size={12} className="text-accent-coffee" fill="#4a3728" />
                      <span className="text-[10px] font-bold text-secondary">{tweet.likes}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RefreshCw size={12} className="text-secondary/40" />
                      <span className="text-[10px] font-bold text-secondary">{tweet.retweets}</span>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="col-span-2 py-20 text-center kin-card opacity-40 italic text-sm">
                  Neural history is still being processed.
                </div>
              )}
            </div>
            {/* NEURAL TREND WATCH */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-secondary/60">Neural Trend Watch</h3>
              <div className="px-3 py-1 rounded-full bg-accent-green/10 text-accent-coffee text-[9px] font-black uppercase tracking-[0.2em] border border-accent-green/20">
                Live Analysis
              </div>
            </div>
            <div className="space-y-4">
              {intel?.neuralTrends?.length > 0 ? intel.neuralTrends.map((trend, idx) => (
                <div key={idx} className="kin-card p-6 flex items-center justify-between group hover:bg-white transition-all">
                  <div className="flex items-center gap-6">
                    <div className="text-[10px] font-black text-secondary/20 group-hover:text-accent-coffee transition-colors">0{idx + 1}</div>
                    <div>
                      <h4 className="text-sm font-bold text-primary mb-1">{trend.topic}</h4>
                      <p className="text-[11px] text-secondary/60 italic font-medium">
                        <span className="text-accent-coffee font-bold not-italic mr-1">AI Strategy:</span> 
                        {trend.aiHook?.replace(/^(AI Strategy:|Here's a strategic hook:|Tactical Hook:)\s*/i, '')}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black text-primary uppercase">{(trend.volume / 1000).toFixed(1)}K</span>
                    <span className="text-[8px] font-bold text-secondary/40 uppercase tracking-widest">Volume</span>
                  </div>
                </div>
              )) : (
                <div className="py-10 text-center kin-card opacity-40 italic text-sm">
                  Scanning for niche-relevant trends...
                </div>
              )}
            </div>
          </div>
        </div>
        </div>

        {/* RIGHT: AI TACTICAL INSIGHTS */}
        <div className="lg:col-span-1 space-y-8">
          <div className="kin-card p-10 bg-[#2c1810] text-white">
            <div className="flex items-center gap-3 text-white/60 font-bold text-[10px] uppercase tracking-widest mb-10">
              <Sparkles size={16} className="text-accent-green" /> Tactical Recommendations
            </div>
            <div className="space-y-10">
               {intel?.insights?.map((insight, idx) => (
                 <div key={idx} className="space-y-3">
                   <h4 className="text-[11px] font-bold uppercase tracking-widest text-accent-green">{insight.title || 'Insight'}</h4>
                   <p className="text-xs text-white/80 leading-relaxed font-medium">{insight.recommendation || insight}</p>
                 </div>
               ))}
               {!intel?.insights?.length && (
                 <p className="text-xs text-white/40 italic">AI is still analyzing your fleet performance...</p>
               )}
            </div>
            <button 
              onClick={() => window.location.assign('/schedule')}
              
              className="w-full mt-12 py-4 bg-white text-[#2c1810] rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-black/20 hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >

              Review schedule
            </button>
          </div>

          <div className="kin-card p-10 space-y-8">
            <div className="flex items-center gap-3 text-secondary font-bold text-[10px] uppercase tracking-widest border-b border-black/5 pb-6">
              <Target size={16} className="text-accent-coffee" /> Operational Meta
            </div>
            <div className="space-y-6">
               <MetaItem label="Peak Engagement" value={intel?.bestTime || 'Not enough data'} icon={<Clock size={14}/>} />
               <MetaItem label="Most Resonant Tone" value={intel?.bestTone || 'Not enough data'} icon={<MessageSquare size={14}/>} />
               <MetaItem label="Neural Score" value={intel?.stats?.engagementRate ? `${intel.stats.engagementRate}%` : 'Unavailable'} icon={<Zap size={14}/>} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetaItem = ({ label, value, icon }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-3">
      <div className="text-secondary/40">{icon}</div>
      <span className="text-[10px] font-bold text-secondary/60 uppercase tracking-widest">{label}</span>
    </div>
    <span className="text-xs font-black text-primary uppercase">{value}</span>
  </div>
);

export default Intelligence;

