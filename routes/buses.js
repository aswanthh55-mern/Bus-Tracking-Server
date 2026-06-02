import express from 'express';
import {
  getBuses,
  getBusById,
  createBus,
  updateBus,
  deleteBus,
  getBusHistory,
} from '../controllers/busController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getBuses)
  .post(protect, authorize('Admin', 'SuperAdmin'), createBus);

router.route('/:id')
  .get(getBusById)
  .put(protect, authorize('Admin', 'SuperAdmin'), updateBus)
  .delete(protect, authorize('Admin', 'SuperAdmin'), deleteBus);

router.get('/:id/history', getBusHistory);

export default router;
