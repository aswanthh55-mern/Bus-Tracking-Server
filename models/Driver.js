import mongoose from 'mongoose';

const driverSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a driver name'],
      trim: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'Please provide a license number'],
      unique: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Please provide a contact phone number'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Available', 'Busy', 'Off-Duty'],
      default: 'Available',
    },
  },
  {
    timestamps: true,
  }
);

const Driver = mongoose.model('Driver', driverSchema);

export default Driver;
