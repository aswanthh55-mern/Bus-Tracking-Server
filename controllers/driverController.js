import Driver from '../models/Driver.js';
import Bus from '../models/Bus.js';

// @desc    Get all drivers
// @route   GET /api/drivers
// @access  Public
export const getDrivers = async (req, res) => {
  try {
    const drivers = await Driver.find({}).sort({ name: 1 });
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a driver
// @route   POST /api/drivers
// @access  Private/Admin
export const createDriver = async (req, res) => {
  const { name, licenseNumber, phone, status } = req.body;

  try {
    const driverExists = await Driver.findOne({ licenseNumber });

    if (driverExists) {
      return res.status(400).json({ message: 'Driver with this license number already exists' });
    }

    const driver = await Driver.create({
      name,
      licenseNumber,
      phone,
      status: status || 'Available',
    });

    res.status(201).json(driver);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a driver
// @route   PUT /api/drivers/:id
// @access  Private/Admin
export const updateDriver = async (req, res) => {
  const { name, licenseNumber, phone, status } = req.body;

  try {
    const driver = await Driver.findById(req.params.id);

    if (driver) {
      driver.name = name || driver.name;
      driver.licenseNumber = licenseNumber || driver.licenseNumber;
      driver.phone = phone || driver.phone;
      driver.status = status || driver.status;

      const updatedDriver = await driver.save();
      res.json(updatedDriver);
    } else {
      res.status(404).json({ message: 'Driver not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a driver
// @route   DELETE /api/drivers/:id
// @access  Private/Admin
export const deleteDriver = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);

    if (driver) {
      // Clear driver assignment from any buses
      await Bus.updateMany({ driver: req.params.id }, { driver: null });
      
      await Driver.deleteOne({ _id: req.params.id });
      res.json({ message: 'Driver removed successfully' });
    } else {
      res.status(404).json({ message: 'Driver not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
