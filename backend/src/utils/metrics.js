import client from 'prom-client';

// Initialize registry
const register = new client.Registry();

// Add default metrics (CPU, Memory, etc.)
client.collectDefaultMetrics({ register });

// --- Define Custom Metrics ---

// API Response Time
export const apiResponseTimeHistogram = new client.Histogram({
  name: 'api_response_time_seconds',
  help: 'Response time of API endpoints in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5]
});

// LLM Latency
export const llmLatencyHistogram = new client.Histogram({
  name: 'llm_latency_seconds',
  help: 'LLM API latency in seconds',
  labelNames: ['provider'],
  buckets: [0.5, 1, 5, 10, 20, 30]
});

// Worker Job Execution Time
export const workerExecutionTimeHistogram = new client.Histogram({
  name: 'worker_execution_time_seconds',
  help: 'Time taken by worker to process a job',
  labelNames: ['job_type'],
  buckets: [1, 5, 10, 30, 60, 120]
});

// Queue Processing Time (Wait time in queue)
export const queueProcessingTimeHistogram = new client.Histogram({
  name: 'queue_processing_time_seconds',
  help: 'Time job spent waiting in the queue before being picked up',
  labelNames: ['job_type'],
  buckets: [1, 10, 30, 60, 300, 600]
});

// Job Lifecycle Status Counter
export const jobStatusCounter = new client.Counter({
  name: 'job_status_total',
  help: 'Total number of jobs processed by status',
  labelNames: ['status', 'job_type']
});

// Register all custom metrics
register.registerMetric(apiResponseTimeHistogram);
register.registerMetric(llmLatencyHistogram);
register.registerMetric(workerExecutionTimeHistogram);
register.registerMetric(queueProcessingTimeHistogram);
register.registerMetric(jobStatusCounter);

export { register };
