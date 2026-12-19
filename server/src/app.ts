import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import authRoutes from './modules/auth/auth.routes';
import schoolsRoutes from './modules/schools/schools.routes';
import studentsRoutes from './modules/students/students.routes';
import mastersRoutes from './modules/masters/masters.routes';
import screeningsRoutes from './modules/screenings/screenings.routes';
import ttdRoutes from './modules/ttd/ttd.routes';
import dewormingRoutes from './modules/deworming/deworming.routes';
import parentPortalRoutes from './modules/parent-portal/parent-portal.routes';
import adminRoutes from './modules/admin/admin.routes';
import puskesmasRoutes from './modules/puskesmas/puskesmas.routes';

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (
      allowedOrigins.includes(cleanOrigin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin)
    ) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static folder untuk fallback upload lokal jika Cloudinary belum dikonfigurasi
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'PANTAS API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/schools', schoolsRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/masters', mastersRoutes);
app.use('/api/screenings', screeningsRoutes);
app.use('/api/ttd', ttdRoutes);
app.use('/api/deworming', dewormingRoutes);
app.use('/api/parent-portal', parentPortalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/puskesmas', puskesmasRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(400).json({ message: err.message || 'Terjadi kesalahan pada server' });
});

export default app;
