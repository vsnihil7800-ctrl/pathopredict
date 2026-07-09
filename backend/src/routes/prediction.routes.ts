import { Router } from 'express';
import { 
  createPrediction, 
  getPredictions, 
  getSymptoms, 
  getDiseaseDetails, 
  createPredictionSchema 
} from '../controllers/prediction.controller';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';

const router = Router();

// Protect all prediction routes
router.use(authenticate);

router.post('/', validate(createPredictionSchema), createPrediction);
router.get('/', getPredictions);
router.get('/symptoms', getSymptoms);
router.get('/diseases/:name', getDiseaseDetails);

export default router;
