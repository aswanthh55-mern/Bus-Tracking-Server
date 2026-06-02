import mongoose from 'mongoose';
import dotenv from 'dotenv';
import City from './models/City.js';
import Route from './models/Route.js';
import Driver from './models/Driver.js';
import Bus from './models/Bus.js';
import LocationHistory from './models/LocationHistory.js';
import User from './models/User.js';

dotenv.config();

const interpolatePath = (stops) => {
  if (!stops || stops.length < 2) return [];
  const fullPath = [];
  const steps = 25; // 25 intermediate points per segment for smoother visual movement

  for (let i = 0; i < stops.length - 1; i++) {
    const start = stops[i];
    const end = stops[i + 1];
    
    for (let j = 0; j < steps; j++) {
      const fraction = j / steps;
      const lat = start.lat + (end.lat - start.lat) * fraction;
      const lng = start.lng + (end.lng - start.lng) * fraction;
      fullPath.push([lat, lng]);
    }
  }
  const lastStop = stops[stops.length - 1];
  fullPath.push([lastStop.lat, lastStop.lng]);
  return fullPath;
};

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected for seeding...');

    // Clear existing data
    await City.deleteMany();
    await Route.deleteMany();
    await Driver.deleteMany();
    await Bus.deleteMany();
    await LocationHistory.deleteMany();
    await User.deleteMany();
    console.log('Database cleared.');

    // 1. Seed Cities
    const mumbai = await City.create({
      name: 'Mumbai',
      country: 'India',
      centerCoordinates: { lat: 19.0760, lng: 72.8777 },
    });

    const newyork = await City.create({
      name: 'New York',
      country: 'USA',
      centerCoordinates: { lat: 40.7128, lng: -74.0060 },
    });

    const london = await City.create({
      name: 'London',
      country: 'UK',
      centerCoordinates: { lat: 51.5074, lng: -0.1278 },
    });

    console.log('Cities seeded.');

    // 2. Seed Routes
    const mumbaiStops = [
      { name: 'Chhatrapati Shivaji Terminus (CST)', lat: 18.9400, lng: 72.8354, stopIndex: 0 },
      { name: 'Byculla Station', lat: 18.9750, lng: 72.8320, stopIndex: 1 },
      { name: 'Dadar Central', lat: 19.0178, lng: 72.8478, stopIndex: 2 },
      { name: 'Bandra West Terminal', lat: 19.0607, lng: 72.8362, stopIndex: 3 },
      { name: 'Andheri East Hub', lat: 19.1200, lng: 72.8464, stopIndex: 4 },
      { name: 'Borivali National Park', lat: 19.2294, lng: 72.8573, stopIndex: 5 },
    ];
    const mumbaiPath = interpolatePath(mumbaiStops);
    const mumbaiRoute = await Route.create({
      name: 'Route 101 - North-South Express',
      city: mumbai._id,
      startLocation: 'CST Terminal',
      endLocation: 'Borivali Hub',
      stops: mumbaiStops,
      path: mumbaiPath,
    });

    const nyStops = [
      { name: 'Battery Park Terminal', lat: 40.7033, lng: -74.0170, stopIndex: 0 },
      { name: 'Union Square Crossing', lat: 40.7359, lng: -73.9911, stopIndex: 1 },
      { name: 'Times Square Central', lat: 40.7580, lng: -73.9855, stopIndex: 2 },
      { name: 'Central Park South', lat: 40.7650, lng: -73.9730, stopIndex: 3 },
      { name: 'Harlem 125th St', lat: 40.8116, lng: -73.9465, stopIndex: 4 },
    ];
    const nyPath = interpolatePath(nyStops);
    const nyRoute = await Route.create({
      name: 'M15 - Manhattan Uptown Express',
      city: newyork._id,
      startLocation: 'Battery Park',
      endLocation: 'Harlem 125th St',
      stops: nyStops,
      path: nyPath,
    });

    const londonStops = [
      { name: 'Victoria Coach Station', lat: 51.4912, lng: -0.1501, stopIndex: 0 },
      { name: 'Big Ben / Westminster', lat: 51.5007, lng: -0.1246, stopIndex: 1 },
      { name: 'Trafalgar Square', lat: 51.5080, lng: -0.1281, stopIndex: 2 },
      { name: 'Piccadilly Circus', lat: 51.5101, lng: -0.1349, stopIndex: 3 },
      { name: 'Oxford Circus', lat: 51.5152, lng: -0.1418, stopIndex: 4 },
      { name: 'King\'s Cross Station', lat: 51.5308, lng: -0.1238, stopIndex: 5 },
    ];
    const londonPath = interpolatePath(londonStops);
    const londonRoute = await Route.create({
      name: 'Route 24 - Central Line',
      city: london._id,
      startLocation: 'Victoria',
      endLocation: 'King\'s Cross',
      stops: londonStops,
      path: londonPath,
    });

    console.log('Routes seeded.');

    // 3. Seed Drivers
    const driver1 = await Driver.create({ name: 'Rajesh Kumar', licenseNumber: 'DL-MH01-98765', phone: '+91 98765 43210', status: 'Busy' });
    const driver2 = await Driver.create({ name: 'John Doe', licenseNumber: 'NY-LIC-44521', phone: '+1 (555) 123-4567', status: 'Busy' });
    const driver3 = await Driver.create({ name: 'Sarah Smith', licenseNumber: 'NY-LIC-77892', phone: '+1 (555) 765-4321', status: 'Available' });
    const driver4 = await Driver.create({ name: 'David Clarke', licenseNumber: 'LDN-DRV-00124', phone: '+44 7700 900077', status: 'Busy' });
    const driver5 = await Driver.create({ name: 'Amit Patel', licenseNumber: 'DL-MH02-12456', phone: '+91 91234 56789', status: 'Available' });
    console.log('Drivers seeded.');

    // 4. Seed Buses
    // Active Bus in Mumbai
    await Bus.create({
      busNumber: 'MH-01-AX-1234',
      model: 'Tata Marcopolo Electric',
      capacity: 45,
      crowdLevel: 'Low',
      status: 'Active',
      route: mumbaiRoute._id,
      driver: driver1._id,
      currentIndex: 0,
      currentCoordinates: { lat: mumbaiStops[0].lat, lng: mumbaiStops[0].lng },
      speed: 35,
    });

    // Active Bus in New York
    await Bus.create({
      busNumber: 'NY-BUS-908',
      model: 'Nova Bus LFS Smart',
      capacity: 55,
      crowdLevel: 'Medium',
      status: 'Active',
      route: nyRoute._id,
      driver: driver2._id,
      currentIndex: 10,
      currentCoordinates: { lat: nyPath[10][0], lng: nyPath[10][1] },
      speed: 42,
    });

    // Inactive Bus in New York
    await Bus.create({
      busNumber: 'NY-BUS-502',
      model: 'New Flyer Xcelsior',
      capacity: 60,
      crowdLevel: 'Low',
      status: 'Inactive',
      route: nyRoute._id,
      driver: driver3._id,
      currentIndex: 0,
      currentCoordinates: { lat: nyStops[0].lat, lng: nyStops[0].lng },
      speed: 0,
    });

    // Active Bus in London
    await Bus.create({
      busNumber: 'LT-BUS-024',
      model: 'Alexander Dennis Enviro400EV',
      capacity: 80,
      crowdLevel: 'High',
      status: 'Active',
      route: londonRoute._id,
      driver: driver4._id,
      currentIndex: 5,
      currentCoordinates: { lat: londonPath[5][0], lng: londonPath[5][1] },
      speed: 30,
    });

    // Maintenance Bus in Mumbai
    await Bus.create({
      busNumber: 'MH-02-BY-5678',
      model: 'Ashok Leyland Janbus',
      capacity: 50,
      crowdLevel: 'Low',
      status: 'Maintenance',
      route: mumbaiRoute._id,
      driver: driver5._id,
      currentIndex: 0,
      currentCoordinates: { lat: mumbaiStops[2].lat, lng: mumbaiStops[2].lng },
      speed: 0,
    });

    console.log('Buses seeded.');

    // 5. Seed Users
    await User.create({
      username: 'superadmin',
      email: 'superadmin@bustrack.com',
      password: 'superadmin123',
      role: 'SuperAdmin',
    });
    
    await User.create({
      username: 'admin',
      email: 'admin@bustrack.com',
      password: 'admin123',
      role: 'Admin',
    });
    
    await User.create({
      username: 'user',
      email: 'user@bustrack.com',
      password: 'user123',
      role: 'User',
    });

    console.log('Test users seeded.');
    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exit(1);
  }
};

seedData();
