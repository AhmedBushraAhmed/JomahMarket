const express = require('express');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();
const LOW_STOCK = 10;

router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const [totalProducts, categories, lowStock, totalUsers, totalOrders] = await Promise.all([
      Product.countDocuments(),
      Product.distinct('category'),
      Product.countDocuments({ stock: { $lt: LOW_STOCK } }),
      User.countDocuments(),
      Order.countDocuments(),
    ]);
    res.json({ totalProducts, totalCategories: categories.length, lowStock, totalUsers, totalOrders });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
