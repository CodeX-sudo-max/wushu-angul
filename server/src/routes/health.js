import { Router } from 'express';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    db: isDbConnected() ? 'connected' : env.isProduction ? 'disconnected' : 'local-repository',
  });
});

export default router;
