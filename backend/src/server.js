import { validateIndexes } from './services/indexes.js';
import Post from './models/Post.js';
import Campaign from './models/Campaign.js';
import { publication } from './services/execution.js';
import { generationQueue } from './queue/generationQueue.js';
import { checkHealth } from './controllers/health.controller.js';
// --- NEURAL CORE STARTUP ---
import express from 'express';
import mongoose from 'mongoose';
import { redisConnection } from './config/redis.js';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { globalErrorHandler } from './middleware/error.middleware.js';
import { AppError } from './utils/AppError.js';
import routes from './routes/index.js';

import { initSocket } from './services/socketService.js';

import { register } from './utils/metrics.js';
import { metricsMiddleware } from './middleware/metrics.middleware.js';
import rateLimit from 'express-rate-limit';
import logger from './utils/logger.js';

const app = express();
const httpServer = createServer(app);

// 🛡️ TRUST PROXY (Critical for Render/Vercel rate-limiting)
app.set('trust proxy', config.env === 'production' ? 'loopback' : false);

// Initialize DB with retries
await Promise.all([connectDB(), redisConnection.ping()]);
await validateIndexes(true);
const origins = config.clientUrl.split(',').map(url => url.trim());

app.use(cors({
  origin: origins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cache-Control', 'Pragma', 'Expires']
}));
app.use(helmet({ 
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: { policy: "unsafe-none" }
}));
app.use((req, res, next) => {
  req.id = crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  next();
});
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🛡️ API RATE LIMITING
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600, // Increased for dashboard polling resilience
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api/', limiter);
app.use('/api/auth', rateLimit({ windowMs: 60000, max: 30 }));
app.use('/api', (req, res, next) => {
  const unsafe = value => value && typeof value === 'object' &&
    Object.entries(value).some(([key, item]) => key.startsWith('$') || key.includes('.') || unsafe(item));
  if (unsafe(req.body) || unsafe(req.query)) return res.status(400).json({ message: 'Invalid input' });
  next();
});
app.get('/live', (_, res) => res.json({ alive: true }));
app.get('/health', checkHealth);
const io = new Server(httpServer, {
  cors: { origin: origins, credentials: true }
});
app.set('io', io); // 🛰️ BRIDGE: Attach socket to app context
const subscriber = await initSocket(io);

app.use(metricsMiddleware);

// Secure Metrics Endpoint
app.get('/metrics', async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!process.env.METRICS_TOKEN || authHeader !== 'Bearer ' + process.env.METRICS_TOKEN) {
    return next(new AppError('Unauthorized metrics access', 401));
  }
  res.setHeader('Content-Type', register.contentType);
  res.send(await register.metrics());
});

app.use('/api', routes);

// 🔍 ROUTE DEBUGGER: Print all registered routes to verify mapping
if (process.env.NODE_ENV !== 'production') {
  console.log('\n--- 🛰️ REGISTERED API ENDPOINTS ---');
  routes.stack.forEach(layer => {
    if (layer.route) {
      console.log(`[Route] ${Object.keys(layer.route.methods).join(',').toUpperCase()} /api${layer.route.path}`);
    } else if (layer.name === 'router') {
      const base = layer.regexp.toString()
        .replace('/^\\', '')
        .replace('\\/?(?=\\/|$)/i', '')
        .replace('\\', '')
        .replace('/', ''); // Remove leading slash if any to avoid duplicates
      
      layer.handle.stack.forEach(s => {
        if (s.route) {
          const fullPath = `/api/${base}${s.route.path}`.replace(/\/+/g, '/'); // Final slash cleanup
          console.log(`[Route] ${Object.keys(s.route.methods).join(',').toUpperCase()} ${fullPath}`);
        }
      });
    }
  });
  console.log('------------------------------------\n');
}

app.all('*', (req, res, next) => {
  next(new AppError('Route not found', 404));
});

app.use(globalErrorHandler);

const beat = () => redisConnection.set('heartbeat:api', Date.now(), 'EX', 45).catch(() => {});
beat();
const heartbeat = setInterval(beat, 15000);
httpServer.listen(config.port, () => logger.info('API listening on ' + config.port));

async function shutdown() {
  setTimeout(() => process.exit(1), 15000).unref();
  clearInterval(heartbeat);
  await io.close();
  await Promise.all([publication.close(), generationQueue.close()]);
  await Promise.all([subscriber.quit(), redisConnection.quit(), mongoose.disconnect()]);
  process.exit(0);
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
