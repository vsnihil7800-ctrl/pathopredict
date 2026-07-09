import { Router } from 'express';
import { 
  signup, 
  login, 
  refresh, 
  logout, 
  me, 
  signupSchema, 
  loginSchema,
  verifyEmail, 
  forgotPassword, 
  resetPassword, 
  forgotPasswordSchema, 
  resetPasswordSchema, 
  googleAuthTrigger,
  googleAuthCallback
} from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import { authRateLimiter } from '../middleware/rateLimiter';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/signup', authRateLimiter, validate(signupSchema), signup);
router.post('/login', authRateLimiter, validate(loginSchema), login);
router.get('/verify-email', verifyEmail);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.get('/google', googleAuthTrigger);
router.get('/google/callback', googleAuthCallback);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);

export default router;
