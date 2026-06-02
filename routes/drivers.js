import express from 'express';
import {
  getDrivers,
  createDriver,
  updateDriver,
  deleteDriver,
} from '../controllers/driverController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getDrivers)
  .post(protect, authorize('Admin', 'SuperAdmin'), createDriver);

router.route('/:id')
  .put(protect, authorize('Admin', 'SuperAdmin'), updateDriver)
  .delete(protect, authorize('Admin', 'SuperAdmin'), deleteDriver);

export default router;
