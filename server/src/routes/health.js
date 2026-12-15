import { Router } from 'express';
import { isDbConnected } from '../config/db.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    db: isDbConnected() ? 'connected' : 'local-repository',
  });
});

export default router;
