import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import cityRoutes from './routes/cities.js';
import routeRoutes from './routes/routes.js';
import driverRoutes from './routes/drivers.js';
import busRoutes from './routes/buses.js';
import { startGpsSimulation } from './services/gpsSimulator.js';
import { handleSocketConnections } from './sockets/busSocket.js';
import User from './models/User.js';

// Load env vars
dotenv.config();

// Connect to DB
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for testing
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Middlewares
app.use(cors());
app.use(express.json());

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/cities', cityRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/buses', busRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Real-Time Bus Tracking API is running...');
});

// Start WebSocket connection listeners
handleSocketConnections(io);

// Start GPS Simulation
startGpsSimulation(io);

// Auto-seed default credentials for easy evaluation
const seedDefaultUsers = async () => {
  try {
    const usersCount = await User.countDocuments();
    if (usersCount === 0) {
      console.log('Seeding default accounts...');
      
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

      console.log('==================================================');
      console.log('Default Accounts Seeding Complete:');
      console.log('  1. Super Admin: superadmin@bustrack.com / superadmin123');
      console.log('  2. Admin:       admin@bustrack.com / admin123');
      console.log('  3. Normal User: user@bustrack.com / user123');
      console.log('==================================================');
    } else {
      console.log('Accounts already exist in Database.');
    }
  } catch (error) {
    console.error('Error seeding default users:', error.message);
  }
};

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await seedDefaultUsers();
});
