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



// Start Server
const PORT = process.env.PORT || 5000;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Error: Port ${PORT} is already in use. Please close the process using this port or change the PORT in your .env file.`);
  } else {
    console.error('Server error:', error);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
