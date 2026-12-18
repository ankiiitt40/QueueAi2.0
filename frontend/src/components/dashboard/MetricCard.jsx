import { motion } from 'framer-motion';

const surfaceVariants = {
  neutral: 'bg-surface border-grey-neutral text-ink',
  yellow: 'bg-yellow border-ink text-ink',
  green: 'bg-green border-ink text-ink',
  blue: 'bg-blue border-ink text-ink',
  pink: 'bg-cloud-pink border-ink text-ink',
  orange: 'bg-orange/20 border-orange text-ink',
};

export default function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  tone = 'neutral',
  loading = false,
  onClick,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      className={`rounded-lg border p-5 ${surfaceVariants[tone] || surfaceVariants.neutral} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-grey-data">
          {title}
        </span>
        {Icon && (
          <div className="rounded-md border border-ink/15 bg-surface/70 p-1.5 text-ink">
            <Icon size={15} />
          </div>
        )}
      </div>
      <div className="mt-4">
        {loading ? (
          <div className="h-10 w-24 animate-pulse rounded bg-ink/10" />
        ) : (
          <p className="text-4xl font-extrabold tracking-tight tabular-nums text-ink">
            {value ?? '—'}
          </p>
        )}
      </div>
      {description && (
        <p className="mt-2 text-xs font-medium text-grey-data">{description}</p>
      )}
    </motion.section>
  );
}
