import { apiResponseTimeHistogram } from '../utils/metrics.js';

export const metricsMiddleware = (req, res, next) => {
  const start = Date.now();
  
  // Exclude /metrics from its own tracking
  if (req.path === '/metrics') {
    return next();
  }

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000; // in seconds
    const route = req.route ? req.route.path : req.path;
    
    apiResponseTimeHistogram.observe(
      {
        method: req.method,
        route,
        status_code: res.statusCode
      },
      duration
    );
  });
  
  next();
};
