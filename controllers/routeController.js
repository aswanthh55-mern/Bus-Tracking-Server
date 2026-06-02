import Route from '../models/Route.js';
import Bus from '../models/Bus.js';

// Helper to interpolate path waypoints between stops
const generateInterpolatedPath = (stops) => {
  if (!stops || stops.length < 2) return [];
  
  // Sort stops by stopIndex just in case
  const sortedStops = [...stops].sort((a, b) => a.stopIndex - b.stopIndex);
  
  const fullPath = [];
  const stepsPerSegment = 20; // Number of intermediate waypoints per stop segment
  
  for (let i = 0; i < sortedStops.length - 1; i++) {
    const start = sortedStops[i];
    const end = sortedStops[i + 1];
    
    // For each segment, calculate intermediate coordinates
    for (let j = 0; j < stepsPerSegment; j++) {
      const fraction = j / stepsPerSegment;
      const lat = start.lat + (end.lat - start.lat) * fraction;
      const lng = start.lng + (end.lng - start.lng) * fraction;
      fullPath.push([lat, lng]);
    }
  }
  
  // Add the final stop coordinate
  const lastStop = sortedStops[sortedStops.length - 1];
  fullPath.push([lastStop.lat, lastStop.lng]);
  
  return fullPath;
};

// @desc    Get all routes
// @route   GET /api/routes
// @access  Public
export const getRoutes = async (req, res) => {
  const { city } = req.query;
  try {
    const query = {};
    if (city) {
      query.city = city;
    }
    const routes = await Route.find(query).populate('city').sort({ name: 1 });
    res.json(routes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get route by ID
// @route   GET /api/routes/:id
// @access  Public
export const getRouteById = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id).populate('city');
    if (route) {
      res.json(route);
    } else {
      res.status(404).json({ message: 'Route not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a route
// @route   POST /api/routes
// @access  Private/Admin
export const createRoute = async (req, res) => {
  const { name, city, startLocation, endLocation, stops, path } = req.body;

  try {
    // Generate stops list with proper index
    const processedStops = stops.map((stop, idx) => ({
      name: stop.name,
      lat: Number(stop.lat),
      lng: Number(stop.lng),
      stopIndex: idx,
    }));

    // If path is not provided, generate via interpolation
    const routePath = path && path.length > 0 ? path : generateInterpolatedPath(processedStops);

    const route = await Route.create({
      name,
      city,
      startLocation,
      endLocation,
      stops: processedStops,
      path: routePath,
    });

    res.status(201).json(route);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a route
// @route   PUT /api/routes/:id
// @access  Private/Admin
export const updateRoute = async (req, res) => {
  const { name, city, startLocation, endLocation, stops, path } = req.body;

  try {
    const route = await Route.findById(req.params.id);

    if (route) {
      route.name = name || route.name;
      route.city = city || route.city;
      route.startLocation = startLocation || route.startLocation;
      route.endLocation = endLocation || route.endLocation;

      if (stops) {
        route.stops = stops.map((stop, idx) => ({
          name: stop.name,
          lat: Number(stop.lat),
          lng: Number(stop.lng),
          stopIndex: idx,
        }));
        
        // Regenerate path if stops changed and path not explicitly overridden
        if (!path) {
          route.path = generateInterpolatedPath(route.stops);
        }
      }

      if (path) {
        route.path = path;
      }

      const updatedRoute = await route.save();
      res.json(updatedRoute);
    } else {
      res.status(404).json({ message: 'Route not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a route
// @route   DELETE /api/routes/:id
// @access  Private/Admin
export const deleteRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);

    if (route) {
      // Clear route assignment from any buses
      await Bus.updateMany(
        { route: req.params.id },
        { 
          route: null, 
          currentIndex: 0, 
          currentCoordinates: { lat: 0, lng: 0 },
          status: 'Inactive',
          speed: 0,
          nextStopsETA: []
        }
      );
      
      await Route.deleteOne({ _id: req.params.id });
      res.json({ message: 'Route removed successfully' });
    } else {
      res.status(404).json({ message: 'Route not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
