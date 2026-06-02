import Bus from '../models/Bus.js';
import Route from '../models/Route.js';
import LocationHistory from '../models/LocationHistory.js';
import Driver from '../models/Driver.js';

// @desc    Get all buses
// @route   GET /api/buses
// @access  Public
export const getBuses = async (req, res) => {
  const { route, status } = req.query;
  try {
    const query = {};
    if (route) query.route = route;
    if (status) query.status = status;

    const buses = await Bus.find(query)
      .populate({
        path: 'route',
        populate: { path: 'city' }
      })
      .populate('driver')
      .sort({ busNumber: 1 });

    res.json(buses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get bus by ID
// @route   GET /api/buses/:id
// @access  Public
export const getBusById = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id)
      .populate({
        path: 'route',
        populate: { path: 'city' }
      })
      .populate('driver');
      
    if (bus) {
      res.json(bus);
    } else {
      res.status(404).json({ message: 'Bus not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a bus
// @route   POST /api/buses
// @access  Private/Admin
export const createBus = async (req, res) => {
  const { busNumber, model, capacity, status, route, driver, crowdLevel } = req.body;

  try {
    const busExists = await Bus.findOne({ busNumber });
    if (busExists) {
      return res.status(400).json({ message: 'Bus with this number already exists' });
    }

    let initialCoordinates = { lat: 0, lng: 0 };
    if (route) {
      const routeDoc = await Route.findById(route);
      if (routeDoc && routeDoc.path && routeDoc.path.length > 0) {
        initialCoordinates = { lat: routeDoc.path[0][0], lng: routeDoc.path[0][1] };
      } else if (routeDoc && routeDoc.stops && routeDoc.stops.length > 0) {
        initialCoordinates = { lat: routeDoc.stops[0].lat, lng: routeDoc.stops[0].lng };
      }
    }

    // Set driver status to Busy if assigned
    if (driver) {
      await Driver.findByIdAndUpdate(driver, { status: 'Busy' });
    }

    const bus = await Bus.create({
      busNumber,
      model,
      capacity,
      status: status || 'Inactive',
      route: route || null,
      driver: driver || null,
      crowdLevel: crowdLevel || 'Low',
      currentIndex: 0,
      currentCoordinates: initialCoordinates,
      speed: status === 'Active' ? 40 : 0,
    });

    const populatedBus = await Bus.findById(bus._id)
      .populate({
        path: 'route',
        populate: { path: 'city' }
      })
      .populate('driver');

    res.status(201).json(populatedBus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a bus
// @route   PUT /api/buses/:id
// @access  Private/Admin
export const updateBus = async (req, res) => {
  const { busNumber, model, capacity, status, route, driver, crowdLevel } = req.body;

  try {
    const bus = await Bus.findById(req.params.id);

    if (bus) {
      const oldDriverId = bus.driver ? bus.driver.toString() : null;
      const oldRouteId = bus.route ? bus.route.toString() : null;

      bus.busNumber = busNumber || bus.busNumber;
      bus.model = model !== undefined ? model : bus.model;
      bus.capacity = capacity || bus.capacity;
      bus.status = status || bus.status;
      bus.crowdLevel = crowdLevel || bus.crowdLevel;
      
      // Update route and reset position if route changed
      if (route !== undefined) {
        const newRouteId = route;
        if (newRouteId !== oldRouteId) {
          bus.route = newRouteId || null;
          bus.currentIndex = 0;
          
          if (newRouteId) {
            const routeDoc = await Route.findById(newRouteId);
            if (routeDoc && routeDoc.path && routeDoc.path.length > 0) {
              bus.currentCoordinates = { lat: routeDoc.path[0][0], lng: routeDoc.path[0][1] };
            } else if (routeDoc && routeDoc.stops && routeDoc.stops.length > 0) {
              bus.currentCoordinates = { lat: routeDoc.stops[0].lat, lng: routeDoc.stops[0].lng };
            }
          } else {
            bus.currentCoordinates = { lat: 0, lng: 0 };
          }
        }
      }

      // Update driver and manage their availability status
      if (driver !== undefined) {
        const newDriverId = driver;
        if (newDriverId !== oldDriverId) {
          // Free the old driver
          if (oldDriverId) {
            await Driver.findByIdAndUpdate(oldDriverId, { status: 'Available' });
          }
          bus.driver = newDriverId || null;
          // Set new driver to Busy
          if (newDriverId) {
            await Driver.findByIdAndUpdate(newDriverId, { status: 'Busy' });
          }
        }
      }

      // If status is changed, update speed
      if (status) {
        if (status === 'Active') {
          bus.speed = 40; // Default simulated speed
        } else {
          bus.speed = 0;
        }
      }

      const updatedBus = await bus.save();
      
      const populatedBus = await Bus.findById(updatedBus._id)
        .populate({
          path: 'route',
          populate: { path: 'city' }
        })
        .populate('driver');

      res.json(populatedBus);
    } else {
      res.status(404).json({ message: 'Bus not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a bus
// @route   DELETE /api/buses/:id
// @access  Private/Admin
export const deleteBus = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);

    if (bus) {
      // Free driver if associated
      if (bus.driver) {
        await Driver.findByIdAndUpdate(bus.driver, { status: 'Available' });
      }
      await Bus.deleteOne({ _id: req.params.id });
      res.json({ message: 'Bus removed successfully' });
    } else {
      res.status(404).json({ message: 'Bus not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get location history for a specific bus
// @route   GET /api/buses/:id/history
// @access  Public
export const getBusHistory = async (req, res) => {
  try {
    const history = await LocationHistory.find({ bus: req.params.id })
      .sort({ timestamp: -1 })
      .limit(100); // return last 100 entries

    res.json(history.reverse()); // return chronological order
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
