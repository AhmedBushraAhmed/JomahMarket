const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { STATUSES } = require('../models/Order');
const { protect, adminOnly } = require('../middleware/auth');
const { calculateTotals, round2 } = require('../config/pricing');

const router = express.Router();
const ADDRESS_FIELDS = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
const PHONE_RX = /^[+\d][\d\s\-()]{6,19}$/;

const makeOrderNumber = () =>
  `JM-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`;

// POST /api/orders  (logged-in users). Prices and stock always come from the database, never from the client.
router.post('/', protect, async (req, res, next) => {
  const reserved = [];
  try {
    const { items, shippingAddress, notes } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }
    const address = {};
    for (const f of ADDRESS_FIELDS) {
      const v = shippingAddress && typeof shippingAddress[f] === 'string' ? shippingAddress[f].trim() : '';
      if (!v) return res.status(400).json({ message: `Shipping address: ${f} is required` });
      address[f] = v;
    }
    if (!PHONE_RX.test(address.phone)) return res.status(400).json({ message: 'Enter a valid phone number' });

    // Merge duplicate lines and validate quantities
    const wanted = new Map();
    for (const it of items) {
      const qty = Number(it.quantity);
      if (!it.productId || !Number.isInteger(qty) || qty < 1 || qty > 99) {
        return res.status(400).json({ message: 'Invalid item in cart' });
      }
      wanted.set(String(it.productId), (wanted.get(String(it.productId)) || 0) + qty);
    }

    const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
    if (products.length !== wanted.size) {
      return res.status(409).json({ message: 'Some items in your cart are no longer available. Please review your cart.' });
    }

    const lines = products.map((p) => ({
      product: p._id,
      name: p.name,
      image: p.image,
      price: p.price,
      quantity: wanted.get(String(p._id)),
    }));

    // Reserve stock line by line; each update only succeeds if enough stock remains.
    for (const line of lines) {
      const r = await Product.updateOne({ _id: line.product, stock: { $gte: line.quantity } }, { $inc: { stock: -line.quantity } });
      if (r.modifiedCount !== 1) {
        throw Object.assign(new Error(`Not enough stock for "${line.name}". Please update your cart.`), { status: 409 });
      }
      reserved.push(line);
    }

    const totals = calculateTotals(lines.reduce((s, l) => s + l.price * l.quantity, 0));
    const order = await Order.create({
      orderNumber: makeOrderNumber(),
      user: req.user._id,
      items: lines,
      shippingAddress: address,
      paymentMethod: 'cod',
      notes: typeof notes === 'string' ? notes.slice(0, 500) : '',
      ...totals,
    });
    res.status(201).json(order);
  } catch (err) {
    // Give back any stock we reserved before the failure
    await Promise.all(reserved.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.quantity } })));
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
});

// GET /api/orders/mine  (the current user's orders)
router.get('/mine', protect, async (req, res, next) => {
  try {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

// GET /api/orders  (admin: all orders)
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    res.json(await Order.find().sort({ createdAt: -1 }).populate('user', 'name email'));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/status  (admin)
router.patch('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    if (!STATUSES.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status' });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Cancelling returns the items to stock (once)
    if (req.body.status === 'cancelled' && order.status !== 'cancelled') {
      await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
    }
    if (order.status === 'cancelled' && req.body.status !== 'cancelled') {
      return res.status(400).json({ message: 'A cancelled order cannot be reopened' });
    }
    order.status = req.body.status;
    await order.save();
    res.json(order);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
