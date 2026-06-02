import mongoose from 'mongoose';

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a route name or number'],
      trim: true,
    },
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      required: [true, 'Please associate this route with a city'],
    },
    startLocation: {
      type: String,
      required: [true, 'Please provide a start location name'],
      trim: true,
    },
    endLocation: {
      type: String,
      required: [true, 'Please provide an end location name'],
      trim: true,
    },
    stops: [
      {
        name: {
          type: String,
          required: [true, 'Please provide a stop name'],
          trim: true,
        },
        lat: {
          type: Number,
          required: [true, 'Please provide stop latitude'],
        },
        lng: {
          type: Number,
          required: [true, 'Please provide stop longitude'],
        },
        stopIndex: {
          type: Number,
          required: true,
        },
      },
    ],
    path: {
      type: [[Number]], // Array of [lat, lng] coordinates
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Auto-sort stops by stopIndex before saving
routeSchema.pre('save', function (next) {
  if (this.stops && this.stops.length > 0) {
    this.stops.sort((a, b) => a.stopIndex - b.stopIndex);
  }
  next();
});

const Route = mongoose.model('Route', routeSchema);

export default Route;
