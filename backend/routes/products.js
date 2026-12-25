const express = require('express');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTS = {
  featured: { _id: 1 },
  newest: { _id: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1, _id: 1 },
};

// PUBLIC: GET /api/products?q=&category=&sort=&minPrice=&maxPrice=&limit=
router.get('/', async (req, res, next) => {
  try {
    const { q, category, sort, minPrice, maxPrice, limit } = req.query;
    const filter = {};

    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
    }
    if (category && category !== 'All' && category !== 'All Categories') filter.category = category;

    const min = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
    if (min !== null && !Number.isNaN(min)) filter.price = { ...filter.price, $gte: min };
    if (max !== null && !Number.isNaN(max)) filter.price = { ...filter.price, $lte: max };

    let query = Product.find(filter).sort(SORTS[sort] || SORTS.featured);
    const n = Math.min(parseInt(limit, 10) || 0, 100);
    if (n > 0) query = query.limit(n);

    res.json(await query);
  } catch (err) {
    next(err);
  }
});

// PUBLIC: single product
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// ADMIN: create / update / delete
router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    res.status(201).json(await Product.create(req.body));
  } catch (err) {
    next(err);
  }
});

router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
