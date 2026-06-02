import Bus from '../models/Bus.js';
import Route from '../models/Route.js';
import LocationHistory from '../models/LocationHistory.js';

// Haversine formula to calculate distance between two coordinates in km
const getDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Find the index in path that is closest to a stop's coordinates
const findClosestPathIndex = (path, lat, lng) => {
  let minDistance = Infinity;
  let closestIndex = 0;
  for (let i = 0; i < path.length; i++) {
    const dist = Math.pow(path[i][0] - lat, 2) + Math.pow(path[i][1] - lng, 2);
    if (dist < minDistance) {
      minDistance = dist;
      closestIndex = i;
    }
  }
  return closestIndex;
};

// Global counter to space out DB history logging
let logCounter = 0;

export const startGpsSimulation = (io) => {
  const intervalMs = parseInt(process.env.SIMULATION_INTERVAL_MS) || 2000;
  console.log(`Starting GPS Simulation. Interval: ${intervalMs}ms`);

  setInterval(async () => {
    try {
      // Find all active buses with routes and drivers
      const activeBuses = await Bus.find({ status: 'Active' })
        .populate('route')
        .populate('driver');

      if (activeBuses.length === 0) {
        return;
      }

      logCounter++;
      const shouldLogHistory = logCounter % 10 === 0; // Log location history every 20 seconds (10 intervals * 2s)

      const updatedBusesData = [];

      for (const bus of activeBuses) {
        if (!bus.route || !bus.route.path || bus.route.path.length === 0) {
          continue;
        }

        const path = bus.route.path;
        const currentPathLength = path.length;

        // Move to next waypoint
        let nextIndex = bus.currentIndex + 1;
        if (nextIndex >= currentPathLength) {
          nextIndex = 0; // Loop back to start
        }

        const currentCoords = path[bus.currentIndex];
        const nextCoords = path[nextIndex];

        // Calculate direction (bearing) in degrees
        const dy = nextCoords[0] - currentCoords[0];
        const dx = nextCoords[1] - currentCoords[1];
        let angle = Math.atan2(dx, dy) * (180 / Math.PI);
        if (angle < 0) angle += 360;
        bus.direction = Math.round(angle);

        // Update coordinates and index
        bus.currentIndex = nextIndex;
        bus.currentCoordinates = { lat: nextCoords[0], lng: nextCoords[1] };

        // Fluctuate speed slightly for realism (30 - 55 km/h)
        bus.speed = Math.floor(Math.random() * 25) + 30;

        // Simulate crowd level changes (10% chance when near a stop)
        const crowdLevels = ['Low', 'Medium', 'High'];
        // Check if close to any stop (closest index)
        const isNearStop = bus.route.stops.some(stop => {
          const stopIdx = findClosestPathIndex(path, stop.lat, stop.lng);
          return Math.abs(bus.currentIndex - stopIdx) <= 1;
        });

        if (isNearStop && Math.random() < 0.15) {
          const currentCrowdIdx = crowdLevels.indexOf(bus.crowdLevel);
          let newCrowdIdx = currentCrowdIdx;
          if (Math.random() > 0.5) {
            newCrowdIdx = Math.min(2, currentCrowdIdx + 1);
          } else {
            newCrowdIdx = Math.max(0, currentCrowdIdx - 1);
          }
          bus.crowdLevel = crowdLevels[newCrowdIdx];
        }

        // Calculate ETAs for each stop
        const nextStopsETA = [];
        for (const stop of bus.route.stops) {
          const stopPathIdx = findClosestPathIndex(path, stop.lat, stop.lng);
          
          let etaSeconds = 0;
          if (stopPathIdx >= bus.currentIndex) {
            // Stop is ahead of the bus. Calculate distance along the remaining path.
            let remainingDistanceKm = 0;
            for (let j = bus.currentIndex; j < stopPathIdx; j++) {
              remainingDistanceKm += getDistanceKm(path[j][0], path[j][1], path[j + 1][0], path[j + 1][1]);
            }
            
            // ETA = Distance / Speed
            // (remainingDistanceKm / speed km/h) * 3600 = seconds
            etaSeconds = Math.round((remainingDistanceKm / bus.speed) * 3600);
          } else {
            // Stop is already passed in this loop
            etaSeconds = -1;
          }

          nextStopsETA.push({
            stopName: stop.name,
            etaSeconds: etaSeconds,
          });
        }
        bus.nextStopsETA = nextStopsETA;

        // Save updated coordinates and ETAs to DB
        await bus.save();

        // Write location history log
        if (shouldLogHistory) {
          await LocationHistory.create({
            bus: bus._id,
            route: bus.route._id,
            coordinates: bus.currentCoordinates,
            speed: bus.speed,
            crowdLevel: bus.crowdLevel,
          });
        }

        // Add to payload
        updatedBusesData.push({
          busId: bus._id,
          busNumber: bus.busNumber,
          model: bus.model,
          capacity: bus.capacity,
          currentCoordinates: bus.currentCoordinates,
          speed: bus.speed,
          direction: bus.direction,
          crowdLevel: bus.crowdLevel,
          status: bus.status,
          routeId: bus.route._id,
          routeName: bus.route.name,
          driverName: bus.driver ? bus.driver.name : 'N/A',
          driverPhone: bus.driver ? bus.driver.phone : 'N/A',
          nextStopsETA: bus.nextStopsETA,
          currentIndex: bus.currentIndex,
        });
      }

      // Broadcast updates via Socket.IO
      io.emit('busLocationUpdate', updatedBusesData);

      // Emit system logs to monitoring room for the Super Admin panel
      io.emit('systemLog', {
        timestamp: new Date().toISOString(),
        message: `Dispatched location update for ${updatedBusesData.length} active buses.`,
        level: 'info'
      });

    } catch (error) {
      console.error('GPS Simulation Error:', error.message);
    }
  }, intervalMs);
};
