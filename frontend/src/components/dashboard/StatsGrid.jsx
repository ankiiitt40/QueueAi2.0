import { memo } from 'react';
import { Clock, CheckCircle2, AlertCircle, Server } from 'lucide-react';
import StatCard from './StatCard';

const StatsGrid = memo(({ stats, accountsCount, setActiveStatDetail, isDark }) => {
  return (
    <section className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
      <StatCard 
        label="Scheduled" 
        value={stats.scheduled} 
        icon={<Clock size={20} />} 
        color="bg-[#2c1810]" 
        glow="shadow-[#2c1810]/20" 
        onClick={() => setActiveStatDetail('Scheduled')} 
        isDark={isDark}
      />
      <StatCard 
        label="Deployed" 
        value={stats.posted} 
        icon={<CheckCircle2 size={20} />} 
        color="bg-[#4a3728]" 
        glow="shadow-[#4a3728]/20" 
        onClick={() => setActiveStatDetail('Deployed')} 
        isDark={isDark}
      />
      <StatCard 
        label="Interrupted" 
        value={stats.failed} 
        icon={<AlertCircle size={20} />} 
        color="bg-[#8d5524]" 
        glow="shadow-[#8d5524]/20" 
        onClick={() => setActiveStatDetail('Interrupted')} 
        isDark={isDark}
      />
      <StatCard 
        label="Fleet Size" 
        value={accountsCount} 
        icon={<Server size={20} />} 
        color="bg-[#6b5d56]" 
        glow="shadow-[#6b5d56]/20" 
        onClick={() => setActiveStatDetail('Fleet')} 
        isDark={isDark}
      />
    </section>
  );
});

export default StatsGrid;
