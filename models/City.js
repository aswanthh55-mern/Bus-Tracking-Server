import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a city name'],
      unique: true,
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Please provide a country name'],
      trim: true,
    },
    centerCoordinates: {
      lat: {
        type: Number,
        required: [true, 'Please provide latitude for city center'],
      },
      lng: {
        type: Number,
        required: [true, 'Please provide longitude for city center'],
      },
    },
  },
  {
    timestamps: true,
  }
);

const City = mongoose.model('City', citySchema);

export default City;
