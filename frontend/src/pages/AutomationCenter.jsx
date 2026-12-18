import api from '../services/api';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ReactFlow, Background, Controls } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { Activity, Cpu, Clock, ShieldCheck } from 'lucide-react';
import MetricCard from '../components/dashboard/MetricCard';

const nodeConfigs = [
  { id: '1', x: 40, y: 120, label: 'Content Generation', bg: '#C497FE' },
  { id: '2', x: 240, y: 120, label: 'Scheduler', bg: '#F1F66F' },
  { id: '3', x: 420, y: 120, label: 'Redis / BullMQ', bg: '#FF5487' },
  { id: '4', x: 620, y: 120, label: 'Background Worker', bg: '#89F4EE' },
  { id: '5', x: 830, y: 120, label: 'Publication', bg: '#65BAF1' },
  { id: '6', x: 1040, y: 120, label: 'Execution Validation', bg: '#67DCA1' },
  { id: '7', x: 1250, y: 120, label: 'MongoDB receipt', bg: '#FFFFFF' },
];

const baseEdges = [
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
  { id: 'e2-3', source: '2', target: '3', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
  { id: 'e3-4', source: '3', target: '4', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
  { id: 'e4-5', source: '4', target: '5', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
  { id: 'e5-6', source: '5', target: '6', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
  { id: 'e6-7', source: '6', target: '7', animated: true, style: { stroke: '#090909', strokeWidth: 2 } },
];

export default function AutomationCenter() {
  const { data, error } = useQuery({
    queryKey: ['health'], refetchInterval: 15000, retry: false,
    queryFn: async () => (await api.get('/health', { validateStatus: code => [200,503].includes(code) })).data,
  });
  const nodes = useMemo(
    () =>
      nodeConfigs.map((n) => ({
        id: n.id,
        position: { x: n.x, y: n.y },
        data: { label: n.label },
        style: {
          background: n.bg,
          color: '#090909',
          border: '1.5px solid #090909',
          borderRadius: '8px',
          padding: '10px 14px',
          fontSize: '12px',
          fontWeight: 700,
          fontFamily: '"Archivo Variable", sans-serif',
        },
      })),
    []
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-block rounded bg-brand px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            Automation Studio
          </span>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink">
            Automation Center
          </h1>
          <p className="mt-1 text-sm text-grey-data">
            {error ? 'Telemetry unavailable' : data ? data.mode + ' mode - ' + new Date(data.timestamp).toLocaleString() : 'Checking services...'}
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-md border border-ink bg-green px-3 py-1.5 text-xs font-bold text-ink">
          <span className="h-2 w-2 rounded-full bg-ink animate-pulse" />
          {!error && data?.ready ? 'Ready' : 'Not ready'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Publication worker" value={data?.workers?.publication ? 'Online' : 'Unknown'} description="Heartbeat within 45s" icon={Cpu} tone="green" />
        <MetricCard title="Generation" value={data?.generation?.active ?? '-'} description="Active jobs" icon={Activity} tone="blue" />
        <MetricCard title="Publication" value={data?.publishing?.delayed ?? '-'} description="Delayed jobs" icon={Clock} tone="yellow" />
        <MetricCard title="Scheduler" value={data?.workers?.scheduler ? 'Online' : 'Unknown'} description="Heartbeat within 45s" icon={ShieldCheck} tone="pink" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="h-[380px] w-full overflow-hidden rounded-lg border border-ink bg-canvas"
      >
        <ReactFlow
          nodes={nodes}
          edges={baseEdges}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#BAB7B2" gap={20} />
          <Controls />
        </ReactFlow>
      </motion.div>
    </div>
  );
}
