import City from '../models/City.js';
import Route from '../models/Route.js';
import Bus from '../models/Bus.js';

// @desc    Get all cities
// @route   GET /api/cities
// @access  Public
export const getCities = async (req, res) => {
  try {
    const cities = await City.find({}).sort({ name: 1 });
    res.json(cities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a city
// @route   POST /api/cities
// @access  Private/SuperAdmin
export const createCity = async (req, res) => {
  const { name, country, centerCoordinates } = req.body;

  try {
    const cityExists = await City.findOne({ name });

    if (cityExists) {
      return res.status(400).json({ message: 'City already exists' });
    }

    const city = await City.create({
      name,
      country,
      centerCoordinates,
    });

    res.status(201).json(city);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a city
// @route   PUT /api/cities/:id
// @access  Private/SuperAdmin
export const updateCity = async (req, res) => {
  const { name, country, centerCoordinates } = req.body;

  try {
    const city = await City.findById(req.params.id);

    if (city) {
      city.name = name || city.name;
      city.country = country || city.country;
      if (centerCoordinates) {
        city.centerCoordinates = centerCoordinates;
      }

      const updatedCity = await city.save();
      res.json(updatedCity);
    } else {
      res.status(404).json({ message: 'City not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a city
// @route   DELETE /api/cities/:id
// @access  Private/SuperAdmin
export const deleteCity = async (req, res) => {
  try {
    const city = await City.findById(req.params.id);

    if (city) {
      // Find all routes in this city
      const routesInCity = await Route.find({ city: req.params.id });
      const routeIds = routesInCity.map(r => r._id);

      // Clear those routes from any buses
      await Bus.updateMany(
        { route: { $in: routeIds } },
        { 
          route: null, 
          currentIndex: 0, 
          currentCoordinates: { lat: 0, lng: 0 },
          status: 'Inactive',
          speed: 0,
          nextStopsETA: []
        }
      );

      // Delete the routes
      await Route.deleteMany({ city: req.params.id });

      // Delete the city
      await City.deleteOne({ _id: req.params.id });
      res.json({ message: 'City and associated routes removed successfully' });
    } else {
      res.status(404).json({ message: 'City not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
