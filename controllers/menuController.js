const Menu = require('../models/Menu');

// GET /api/menus
// Protected route: returns menus for the current restaurant owner, or all for admin
const getMenus = async (req, res) => {
  try {
    const filter = {};
    // If request has an authenticated user and it's a restaurant_owner, filter by owner
    if (req.user && req.user.role === 'restaurant_owner') {
      filter.owner = req.user.id;
    }
    // Admin or unauthenticated callers will get all menus (but we protect this route in the router)
    const menus = await Menu.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: menus });
  } catch (err) {
    console.error('Get menus error:', err);
    res.status(500).json({ success: false, message: 'Error fetching menus', error: err.message });
  }
};

// GET /api/menus/:id
const getMenu = async (req, res) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });
    // If requester is restaurant_owner, ensure ownership
    if (req.user && req.user.role === 'restaurant_owner' && String(menu.owner) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    res.json({ success: true, data: menu });
  } catch (err) {
    console.error('Get menu error:', err);
    res.status(500).json({ success: false, message: 'Error fetching menu', error: err.message });
  }
};

// POST /api/menus
const createMenu = async (req, res) => {
  try {
    const { name, subCategory, price, discount, finalPrice, description, availability } = req.body;

    // Validate required fields
    if (!name || !subCategory || price === undefined) {
      return res.status(400).json({ success: false, message: 'Missing required fields: name, subCategory, price' });
    }

    let parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice)) parsedPrice = 0;
    let parsedDiscount = Number(discount) || 0;
    let parsedFinal = Number(finalPrice);
    if (Number.isNaN(parsedFinal) || parsedFinal === 0) {
      // auto-calc finalPrice
      parsedFinal = parsedPrice - (parsedPrice * (parsedDiscount / 100));
      parsedFinal = Number(parsedFinal.toFixed(2));
    }

    // set owner from authenticated user
    const ownerId = req.user && req.user.id ? req.user.id : undefined;
    const menuData = {
      name,
      subCategory,
      price: parsedPrice,
      discount: parsedDiscount,
      finalPrice: parsedFinal,
      description: description || '',
      availability: availability || 'Available'
    };
    if (ownerId) menuData.owner = ownerId;

      // If the creator is a restaurant_owner, try to find their restaurant and snapshot its location
      try {
        if (ownerId) {
          const Restaurant = require('../models/Restaurant');
          // prefer active restaurants owned by the user
          const rest = await Restaurant.findOne({ owner: ownerId, isActive: true }).lean();
          if (rest) {
            menuData.restaurant = rest._id;
            // prefer `location` field, fall back to address.street or city
            menuData.location = (rest.location && rest.location.trim()) || (rest.address && (rest.address.street || rest.address.city) ) || '';
            // snapshot restaurant name and owner name
            menuData.restaurantName = rest.name || '';
            menuData.restaurantOwnerName = rest.ownerName || '';
          }
        }
      } catch (err) {
        console.error('Failed to lookup owner restaurant for menu:', err);
      }

    const menu = await Menu.create(menuData);

    res.status(201).json({ success: true, data: menu, message: 'Menu item created' });
  } catch (err) {
    console.error('Create menu error:', err);
    res.status(500).json({ success: false, message: 'Error creating menu', error: err.message });
  }
};

// PUT /api/menus/:id
const updateMenu = async (req, res) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });

    // Only allow owner or admin to update
    if (req.user && req.user.role === 'restaurant_owner' && String(menu.owner) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const updates = req.body;
    if (updates.price !== undefined || updates.discount !== undefined) {
      const p = updates.price !== undefined ? Number(updates.price) : menu.price;
      const d = updates.discount !== undefined ? Number(updates.discount) : menu.discount;
      updates.finalPrice = Number((p - (p * (d / 100))).toFixed(2));
    }
    // sanitize availability if present
    if (updates.availability !== undefined) {
      const av = String(updates.availability);
      if (['Available', 'Out of Stock'].includes(av)) updates.availability = av;
      else delete updates.availability;
    }

    const updated = await Menu.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: updated, message: 'Menu updated' });
  } catch (err) {
    console.error('Update menu error:', err);
    res.status(500).json({ success: false, message: 'Error updating menu', error: err.message });
  }
};

// DELETE /api/menus/:id
const deleteMenu = async (req, res) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });

    // Only allow owner or admin to delete
    if (req.user && req.user.role === 'restaurant_owner' && String(menu.owner) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const deleted = await Menu.findByIdAndDelete(req.params.id);
    if (!deleted) {
      // Shouldn't happen because we found it above, but handle defensively
      return res.status(500).json({ success: false, message: 'Failed to delete menu' });
    }

    res.json({ success: true, message: 'Menu deleted' });
  } catch (err) {
    console.error('Delete menu error:', err.stack || err);
    res.status(500).json({ success: false, message: 'Error deleting menu', error: err.message });
  }
};

module.exports = { getMenus, getMenu, createMenu, updateMenu, deleteMenu };
// GET /api/menus/locations/budget/:budget
const getLocationsByBudget = async (req, res) => {
  try {
    const { budget } = req.params;
    if (!budget) return res.status(400).json({ success: false, message: 'Budget is required' });

    // find menu items priced <= budget and available
    const menus = await Menu.find({ availability: 'Available', price: { $lte: parseFloat(budget) } })
      .populate('restaurant', 'name location address')
      .lean();
    console.log('getLocationsByBudget - menus found:', menus.length);

    // collect unique restaurants and their locations
    const byRest = {};

    // For menus where `restaurant` is missing (older data), look up restaurant by owner
    const Restaurant = require('../models/Restaurant');
    const resolved = await Promise.all(menus.map(async (m) => {
      if (m.restaurant) return m.restaurant;
      if (m.owner) {
        try {
          const r = await Restaurant.findOne({ owner: m.owner, isActive: true }).lean();
          return r || null;
        } catch (err) {
          return null;
        }
      }
      return null;
    }));

    resolved.forEach(r => {
      if (!r) return;
      const city = (r.address && r.address.city) || '';
      if (!city || String(city).toLowerCase().indexOf('matara') === -1) return;
      const loc = (r.location && r.location.trim()) || (r.address && (r.address.street || r.address.city)) || '';
      const id = String(r._id);
      if (!byRest[id]) byRest[id] = { value: id, label: `${r.name} — ${loc}`, loc };
    });

    const list = Object.values(byRest);
    res.json({ success: true, data: list });
  } catch (err) {
    console.error('Get locations by budget error:', err);
    res.status(500).json({ success: false, message: 'Error fetching locations', error: err.message });
  }
};

// Public GET for menus filtered by restaurant and/or maxPrice
const getMenusPublic = async (req, res) => {
  try {
    const { restaurant, maxPrice } = req.query;
    const filter = {};
    if (restaurant) filter.restaurant = restaurant;
    // show only available items by default
    filter.availability = 'Available';

    if (maxPrice) {
      const max = Number(maxPrice);
      // Match items where stored finalPrice <= max OR computed final (price - price*discount/100) <= max
      filter.$or = [
        { finalPrice: { $lte: max } },
        { $expr: { $lte: [ { $subtract: [ "$price", { $multiply: [ "$price", { $divide: [ "$discount", 100 ] } ] } ] }, max ] } }
      ];
    }

    // return only the fields the client needs to minimize payload
    const projection = 'name subCategory type category discount finalPrice availability restaurant price';
    const menus = await Menu.find(filter, projection).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: menus });
  } catch (err) {
    console.error('Get public menus error:', err);
    res.status(500).json({ success: false, message: 'Error fetching menus', error: err.message });
  }
};

module.exports = { getMenus, getMenu, createMenu, updateMenu, deleteMenu, getLocationsByBudget, getMenusPublic };
