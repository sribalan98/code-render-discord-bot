import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import verifyRoutes from './routes/verify.js';
import dashboardRoutes from './routes/dashboard.js';

export function createServer() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Mount API routes
  app.use('/api', verifyRoutes);
  app.use('/api', dashboardRoutes);

  // Serve static dashboard web app if built
  const dashboardDist = [
    path.resolve(process.cwd(), 'dashboard', 'dist'),
    path.resolve(process.cwd(), '..', 'dashboard', 'dist'),
  ].find((p) => fs.existsSync(p));

  if (dashboardDist) {
    app.use(express.static(dashboardDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(path.join(dashboardDist, 'index.html'));
    });
  }

  return app;
}

export function startServer(port: number | string): void {
  const app = createServer();
  app.listen(port, () => {
    console.log(`Web Dashboard & Verification API running on http://localhost:${port}`);
  });
}
