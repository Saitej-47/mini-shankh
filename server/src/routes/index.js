import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { login, me, listUsers } from '../controllers/authController.js';

const router = Router();
router.post('/auth/login', login);
router.use(auth); // routes below need a token
router.get('/auth/me', me);
router.get('/users', listUsers);
export default router;