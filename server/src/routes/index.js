import { Router } from 'express';
import { auth, adminOnly } from '../middleware/auth.js';
import { login, me, listUsers } from '../controllers/authController.js';
import * as services from '../controllers/serviceController.js';
import * as incidents from '../controllers/incidentController.js';
import { summary } from '../controllers/metricsController.js';

const router = Router();
router.post('/auth/login', login);
router.use(auth); // routes below need a token
router.get('/auth/me', me);
router.get('/users', listUsers);
router.route('/services').get(services.list).post(adminOnly, services.create);
router.delete('/services/:id', adminOnly, services.remove);
router.route('/incidents').get(incidents.list).post(incidents.create);
router.route('/incidents/:id').get(incidents.getOne).delete(adminOnly, incidents.remove);
router.patch('/incidents/:id/status', incidents.changeStatus);
router.patch('/incidents/:id/assign', incidents.reassign);
router.post('/incidents/:id/notes', incidents.addNote);
router.get('/metrics/summary', summary);
export default router;