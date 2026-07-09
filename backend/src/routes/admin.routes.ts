import { Router } from 'express';
import { 
  getAdminStatsAndMetrics, 
  triggerModelRetrain, 
  listAllUsers, 
  updateUserRole 
} from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

// Protect all admin routes with authentication and requireAdmin role checks
router.use(authenticate, requireAdmin);

router.get('/stats', getAdminStatsAndMetrics);
router.post('/retrain', triggerModelRetrain);
router.get('/users', listAllUsers);
router.put('/users/:id/role', updateUserRole);

export default router;
