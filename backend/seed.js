require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&h=600&q=80`;

const products = [
  // Electronics
  { name: 'Aurora Wireless Headphones', category: 'Electronics', price: 129.99, stock: 42, rating: 4.6,
    description: 'Over-ear Bluetooth headphones with active noise cancelling and 35 hours of battery life.',
    image: img('photo-1505740420928-5e560c06d30e') },
  { name: 'Pulse Fitness Smartwatch', category: 'Electronics', price: 189.0, stock: 8, rating: 4.4,
    description: 'AMOLED smartwatch with heart-rate tracking, GPS, sleep analysis and a 7-day battery.',
    image: img('photo-1546868871-7041f2a55e12') },
  { name: 'Slate 14" Ultrabook', category: 'Electronics', price: 899.0, stock: 15, rating: 4.7,
    description: 'Lightweight 14-inch laptop with 16 GB RAM, 512 GB SSD and an all-day battery.',
    image: img('photo-1496181133206-80ce9b88a853') },
  { name: 'Nova X Smartphone', category: 'Electronics', price: 649.0, stock: 27, rating: 4.3,
    description: '6.5-inch OLED display, triple-lens camera system and fast 65 W charging.',
    image: img('photo-1511707171634-5f897ff02aa9') },
  // Fashion
  { name: 'Harbor Leather Jacket', category: 'Fashion', price: 219.0, stock: 12, rating: 4.5,
    description: 'Full-grain leather jacket with a quilted lining and a classic biker cut.',
    image: img('photo-1551028719-00167b16eac5') },
  { name: 'Meridian Analog Watch', category: 'Fashion', price: 159.5, stock: 20, rating: 4.2,
    description: 'Stainless steel case, sapphire-coated glass and a brown leather strap.',
    image: img('photo-1523275335684-37898b6baf30') },
  { name: 'Coastline Sunglasses', category: 'Fashion', price: 74.0, stock: 60, rating: 4.1,
    description: 'Polarized UV400 lenses in a lightweight acetate frame.',
    image: img('photo-1572635196237-14b3f281503f') },
  { name: 'Stride Running Sneakers', category: 'Fashion', price: 98.0, stock: 5, rating: 4.8,
    description: 'Breathable knit upper with a responsive cushioned sole for daily runs.',
    image: img('photo-1542291026-7eec264c27ff') },
  { name: 'Atlas Everyday Handbag', category: 'Fashion', price: 112.0, stock: 18, rating: 4.0,
    description: 'Structured vegan-leather handbag with a zip closure and inner pockets.',
    image: img('photo-1584917865442-de89df76afd3') },
  // Home & Kitchen
  { name: 'Oslo Lounge Armchair', category: 'Home & Kitchen', price: 349.0, stock: 7, rating: 4.6,
    description: 'Scandinavian-style armchair with solid-wood legs and a soft woven seat.',
    image: img('photo-1503602642458-232111445657') },
  { name: 'Hearth Ceramic Mug Set', category: 'Home & Kitchen', price: 34.99, stock: 90, rating: 4.5,
    description: 'Set of four hand-glazed stoneware mugs, dishwasher and microwave safe.',
    image: img('photo-1495474472287-4d71bcdd2085') },
  { name: 'Forge Stainless Cookware Set', category: 'Home & Kitchen', price: 189.0, stock: 14, rating: 4.7,
    description: '10-piece tri-ply stainless steel set with glass lids, oven safe to 260 °C.',
    image: img('photo-1556909114-f6e7ad7d3136') },
  // Books
  { name: 'The Quiet Library (Hardcover)', category: 'Books', price: 18.5, stock: 55, rating: 4.4,
    description: 'A warm literary novel about a small-town librarian and the stories she protects.',
    image: img('photo-1512820790803-83ca734da794') },
  { name: 'Clean Systems: A Practical Guide', category: 'Books', price: 39.0, stock: 33, rating: 4.7,
    description: 'Practical patterns for designing maintainable software, with real-world examples.',
    image: img('photo-1481627834876-b7833e8f5570') },
  { name: 'Roots & Routes: A Travel Journal', category: 'Books', price: 14.0, stock: 3, rating: 4.2,
    description: 'Guided journal with prompts, maps and space for a year of trips.',
    image: img('photo-1544947950-fa07a98d237f') },
  // Sports
  { name: 'Iron Adjustable Dumbbell Pair', category: 'Sports', price: 139.0, stock: 22, rating: 4.6,
    description: 'Quick-change dumbbells that adjust from 2 to 24 kg per hand.',
    image: img('photo-1534438327276-14e5300c3a48') },
  { name: 'Flow Non-Slip Yoga Mat', category: 'Sports', price: 29.0, stock: 70, rating: 4.3,
    description: '6 mm eco-friendly mat with a grippy surface and carrying strap.',
    image: img('photo-1518611012118-696072aa579a') },
  { name: 'Summit Home Gym Bundle', category: 'Sports', price: 79.0, stock: 9, rating: 4.1,
    description: 'Resistance bands, jump rope and a workout guide in a compact carry bag.',
    image: img('photo-1517836357463-d25dfeac3438') },
];

// Every product image is checked at seed time. If a URL no longer loads, a reliable
// placeholder photo (always 4:3) is used instead, so the store never shows a broken image.
const placeholder = (name) =>
  `https://picsum.photos/seed/${encodeURIComponent(name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}/800/600`;

async function ensureWorkingImage(product) {
  try {
    const res = await fetch(product.image, { method: 'HEAD', signal: AbortSignal.timeout(8000) });
    const type = res.headers.get('content-type') || '';
    if ((res.ok && type.startsWith('image/')) || res.status === 405) return;
    console.warn(`  ! Image failed (${res.status}) for "${product.name}", using placeholder`);
    product.image = placeholder(product.name);
  } catch {
    console.warn(`  ? Could not verify image for "${product.name}" (offline?), keeping original URL`);
  }
}

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/jomahmarket');
    await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);
    console.log('Checking product images...');
    for (const p of products) await ensureWorkingImage(p);

    await User.create([
      { name: 'JomahMarket Admin', email: 'admin@store.com', password: 'Admin@123', role: 'admin' },
      { name: 'Demo Shopper', email: 'user@store.com', password: 'User@123', role: 'user' },
    ]);
    for (const p of products) await Product.create(p); // keeps insertion order for "Featured"

    console.log(`JomahMarket seeded: ${products.length} products and 2 users.`);
    console.log('Admin login: admin@store.com / Admin@123');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
