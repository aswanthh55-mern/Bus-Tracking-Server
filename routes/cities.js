import express from 'express';
import {
  getCities,
  createCity,
  updateCity,
  deleteCity,
} from '../controllers/cityController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getCities)
  .post(protect, authorize('SuperAdmin'), createCity);

router.route('/:id')
  .put(protect, authorize('SuperAdmin'), updateCity)
  .delete(protect, authorize('SuperAdmin'), deleteCity);

export default router;
