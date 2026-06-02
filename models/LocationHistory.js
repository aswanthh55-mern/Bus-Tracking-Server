import mongoose from 'mongoose';

const locationHistorySchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true,
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null,
    },
    coordinates: {
      lat: {
        type: Number,
        required: true,
      },
      lng: {
        type: Number,
        required: true,
      },
    },
    speed: {
      type: Number,
      required: true,
    },
    crowdLevel: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false, // We use standard 'timestamp' field
  }
);

// Indexing for faster history queries
locationHistorySchema.index({ bus: 1, timestamp: -1 });

const LocationHistory = mongoose.model('LocationHistory', locationHistorySchema);

export default LocationHistory;
