import winston from 'winston';
import 'winston-daily-rotate-file';

const isProd = process.env.NODE_ENV === 'production';
const logLevel = process.env.LOG_LEVEL || (isProd ? 'info' : 'debug');
const logFormat = process.env.LOG_FORMAT || (isProd ? 'json' : 'pretty');
const logFileEnabled = process.env.LOG_FILE_ENABLED !== 'false';
const retentionDays = `${process.env.LOG_RETENTION_DAYS || (isProd ? 14 : 7)}d`;

const SECRET_KEYS = /password|token|secret|authorization|cookie|sessionData|authToken|apiKey|mongo_uri|redis_url/i;

function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitize);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SECRET_KEYS.test(k)) {
      out[k] = '[REDACTED]';
    } else if (typeof v === 'object' && v !== null) {
      out[k] = sanitize(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

const redactFormat = winston.format((info) => sanitize(info));

const consoleFormat =
  logFormat === 'json'
    ? winston.format.combine(redactFormat(), winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json())
    : winston.format.combine(redactFormat(), winston.format.colorize(), winston.format.timestamp({ format: 'HH:mm:ss' }), winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
        const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} [${service || 'queue-ai'}] ${level}: ${message}${extra}`;
      }));

const transports = [new winston.transports.Console({ format: consoleFormat })];

if (logFileEnabled) {
  transports.push(
    new winston.transports.DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: retentionDays,
    }),
    new winston.transports.DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: retentionDays,
    })
  );
}

const logger = winston.createLogger({
  level: logLevel,
  format: winston.format.combine(redactFormat(), winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json()),
  defaultMeta: { service: process.env.SERVICE_NAME || 'queue-ai-engine', pid: process.pid },
  transports,
});

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  logger.error({
    message: err.message,
    code: err.code || 'INTERNAL_ERROR',
    stack: isProd ? undefined : err.stack,
    path: req.path,
    method: req.method,
    requestId: req.headers['x-request-id'] || 'system',
  });

  res.status(statusCode).json({
    status: 'error',
    message: isProd ? 'Internal Operational Failure' : err.message,
    code: err.code || 'INTERNAL_ERROR',
  });
};

export const logSystem = (message, meta = {}) => logger.info({ message, ...meta });
export const logJobEvent = (jobId, event, message, meta = {}) => logger.info({ jobId, event, message, ...meta });

export default logger;
