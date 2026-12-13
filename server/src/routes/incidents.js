import { Router } from 'express';
import * as incidents from '../controllers/incidents.js';

const router = Router();

router.get('/stats', incidents.stats);
router.post('/:id/updates', incidents.addUpdate);
router.route('/').post(incidents.create).get(incidents.list);
router.route('/:id').get(incidents.get).patch(incidents.patch).delete(incidents.remove);

export default router;
