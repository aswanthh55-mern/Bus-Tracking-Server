import express from 'express';
import {
  getRoutes,
  getRouteById,
  createRoute,
  updateRoute,
  deleteRoute,
} from '../controllers/routeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(getRoutes)
  .post(protect, authorize('Admin', 'SuperAdmin'), createRoute);

router.route('/:id')
  .get(getRouteById)
  .put(protect, authorize('Admin', 'SuperAdmin'), updateRoute)
  .delete(protect, authorize('Admin', 'SuperAdmin'), deleteRoute);

export default router;
