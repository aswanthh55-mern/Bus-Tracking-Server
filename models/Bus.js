import mongoose from 'mongoose';

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Please provide a bus number or plate ID'],
      unique: true,
      trim: true,
    },
    model: {
      type: String,
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Please provide passenger capacity'],
    },
    crowdLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Low',
    },
    status: {
      type: String,
      enum: ['Inactive', 'Active', 'Maintenance'],
      default: 'Inactive',
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    currentIndex: {
      type: Number,
      default: 0,
    },
    currentCoordinates: {
      lat: {
        type: Number,
        default: 0,
      },
      lng: {
        type: Number,
        default: 0,
      },
    },
    speed: {
      type: Number,
      default: 0, // In km/h
    },
    direction: {
      type: Number,
      default: 0, // Angle in degrees (0 = North, 90 = East, etc.)
    },
    nextStopsETA: [
      {
        stopName: {
          type: String,
          required: true,
        },
        etaSeconds: {
          type: Number,
          required: true,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Bus = mongoose.model('Bus', busSchema);

export default Bus;
