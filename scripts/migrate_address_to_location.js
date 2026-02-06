const connectDB = require('../config/database');
const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');

const args = process.argv.slice(2);
const removeAddress = args.includes('--remove-address');

const run = async () => {
  await connectDB();

  try {
    const restaurants = await Restaurant.find({});
    console.log(`Found ${restaurants.length} restaurants`);

    let updatedCount = 0;
    for (const r of restaurants) {
      const existingLocation = r.location || '';
      const addr = r.address;
      const fromAddress = addr && (addr.street || addr.city || '');
      const newLocation = existingLocation || fromAddress || '';

      if (newLocation && newLocation !== existingLocation) {
        r.location = newLocation;
        if (removeAddress) {
          r.address = undefined;
        }
        await r.save();
        updatedCount++;
        console.log(`Updated restaurant ${r._id}: location='${newLocation}'${removeAddress ? ' (removed address)' : ''}`);
      }
    }

    console.log(`Migration complete. Updated ${updatedCount} restaurants.`);
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    mongoose.disconnect();
  }
};

run();
