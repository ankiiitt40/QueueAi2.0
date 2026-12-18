import useAccountStore from '../store/useAccountStore';
import { Activity } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';

const Analytics = () => {
  const [searchParams] = useSearchParams();
  const selected = useAccountStore(state => state.selectedAccountId);
  const accountId = searchParams.get('account') || selected;

  const { data: analytics, isLoading, refetch, isError } = useQuery({
    queryKey: ['analytics', accountId],
    queryFn: () => api.get('/analytics', { params: { accountId } }).then(res => res.data),
    enabled: !!accountId,
    staleTime: 60000,
  });

  if (!accountId) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-center px-6">
        <div className="w-20 h-20 rounded-full bg-sidebar flex items-center justify-center mb-6 text-secondary">
          <Activity size={32} />
        </div>
        <h3 className="serif text-3xl mb-4">Awaiting Intelligence Source</h3>
        <p className="text-secondary max-w-sm text-sm font-medium">Please select an agent from the Command Center to view tactical performance data.</p>
      </div>
    );
  }

  if (isLoading) return <div className="p-10 flex justify-center"><div className="serif text-2xl animate-pulse">Synchronizing Intelligence...</div></div>;

  const stats = analytics?.stats;
  const chartData = analytics?.engagementData || [];
  if (isError || !stats?.totalTweets) return <div className="p-10">
    <p>{isError ? 'Analytics unavailable' : 'No engagement records for this account.'}</p>
    <button className="secondary-button" onClick={() => refetch()}>Refresh</button>
  </div>;
  return (
    <div className="p-10 max-w-6xl w-full mx-auto space-y-10">
      <div className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/60 mb-2">Tactical Report</p>
          <h2 className="serif text-5xl font-medium">Fleet Intelligence</h2>
        </div>
        <div className="flex gap-4">
          <button onClick={() => window.print()} className="btn-pill">Print / PDF</button>
          <button onClick={() => refetch()} className="btn-dark">Refresh</button>
        </div>
      </div>

      {/* METRICS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {Object.entries({ 'Recorded posts': stats.totalTweets, 'Average likes': stats.avgLikes, 'Average reposts': stats.avgRetweets }).map(([label, value]) =>
          <div className="kin-card p-6" key={label}><p>{label}</p><strong>{Number(value || 0).toFixed(1)}</strong></div>)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* CHART SECTION */}
        <div className="lg:col-span-2 kin-card p-10">
          <div className="flex items-center justify-between mb-10">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-secondary/60">Engagement Trajectory</h3>
            <div className="flex gap-2">
              <span>Likes + twice the reposts</span>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#00000005" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#6b5d56', fontWeight: 600}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#6b5d56', fontWeight: 600}} />
                <Tooltip 
                  contentStyle={{backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)'}} 
                  itemStyle={{fontSize: '12px', fontWeight: 600}}
                />
                <Bar dataKey="engagements" fill="#4a3728" radius={[4, 4, 0, 0]} />

              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI INSIGHTS SECTION */}
        <div className="kin-card p-10 bg-sidebar/30 flex flex-col">
          <p className="text-[11px] font-medium text-secondary/60 mb-8 uppercase tracking-wider">AI Strategy Insights</p>
          {analytics.insights?.length ? analytics.insights.map((line,i) => <p key={i}>{line}</p>) : <p>Not enough data for recommendations.</p>}
        </div>
      </div>
    </div>
  );
};
export default Analytics;
