const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'darksidee-super-premium-secret-key-98765';
const frontendPath = path.join(__dirname, '../frontend');

// Database setup
const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to database.db:', err.message);
  } else {
    console.log('Server successfully connected to database.db');
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Disable browser caching for dynamic API responses
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
});

// Serve the browser application from the dedicated frontend directory.
app.use(express.static(frontendPath));

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Your session has expired. Please log in again.' });
    }
    req.user = user;
    next();
  });
};

// --- AUTHENTICATION ENDPOINTS ---

// 1. User Registration
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Please provide username, email, and password.' });
  }

  // Hash password
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  const query = `INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)`;
  db.run(query, [username, email, passwordHash], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Username or email already exists.' });
      }
      return res.status(500).json({ error: 'Database error occurred during registration.' });
    }
    
    // Generate JWT
    const token = jwt.sign({ id: this.lastID, username, email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      message: 'Registration successful!',
      token,
      user: { id: this.lastID, username, email }
    });
  });
});

// 2. User Login
app.post('/api/auth/login', (req, res) => {
  const { identity, password } = req.body; // identity can be username or email

  if (!identity || !password) {
    return res.status(400).json({ error: 'Please enter username/email and password.' });
  }

  const query = `SELECT * FROM users WHERE username = ? OR email = ?`;
  db.get(query, [identity, identity], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Server database error.' });
    }
    if (!user) {
      return res.status(400).json({ error: 'Incorrect username or email.' });
    }

    // Compare passwords
    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return res.status(400).json({ error: 'Incorrect password.' });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      message: 'Login successful!',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  });
});

// 3. Get Logged-in User Profile
app.get('/api/auth/profile', authenticateToken, (req, res) => {
  const query = `SELECT id, username, email, created_at FROM users WHERE id = ?`;
  db.get(query, [req.user.id], (err, user) => {
    if (err || !user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }
    res.json({ user });
  });
});


// --- PRODUCTS ENDPOINTS ---

// 1. Get All Products (supports category filtering)
app.get('/api/products', (req, res) => {
  const { category } = req.query;
  let query = 'SELECT * FROM products';
  const params = [];

  if (category) {
    query += ' WHERE category = ?';
    params.push(category);
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to retrieve products.' });
    }
    res.json(rows);
  });
});

// 2. Get Single Product by ID
app.get('/api/products/:id', (req, res) => {
  const query = 'SELECT * FROM products WHERE id = ?';
  db.get(query, [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database search failed.' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json(row);
  });
});


// --- PERSISTENT SHOPPING CART ENDPOINTS ---

// 1. Get User's Cart
app.get('/api/cart', authenticateToken, (req, res) => {
  const query = `
    SELECT c.id as cart_item_id, c.quantity, c.size, p.id as product_id, p.name, p.brand, p.price, p.image 
    FROM cart_items c 
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `;
  db.all(query, [req.user.id], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to retrieve cart.' });
    }
    res.json(rows);
  });
});

// 2. Add Item to User's Cart
app.post('/api/cart', authenticateToken, (req, res) => {
  const { product_id, quantity, size } = req.body;
  const qty = parseInt(quantity) || 1;

  if (!product_id || !size) {
    return res.status(400).json({ error: 'Product ID and size are required.' });
  }

  // Check if product exists
  db.get('SELECT * FROM products WHERE id = ?', [product_id], (err, product) => {
    if (err || !product) {
      return res.status(404).json({ error: 'Product does not exist.' });
    }

    // Check if the item already exists in the cart with the same size
    const checkQuery = 'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ?';
    db.get(checkQuery, [req.user.id, product_id, size], (err, item) => {
      if (item) {
        // Update quantity
        const newQty = item.quantity + qty;
        db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [newQty, item.id], (err) => {
          if (err) return res.status(500).json({ error: 'Failed to update item quantity.' });
          res.json({ message: 'Cart updated successfully.' });
        });
      } else {
        // Insert new cart item
        const insertQuery = 'INSERT INTO cart_items (user_id, product_id, quantity, size) VALUES (?, ?, ?, ?)';
        db.run(insertQuery, [req.user.id, product_id, qty, size], (err) => {
          if (err) return res.status(500).json({ error: 'Failed to add item to cart.' });
          res.status(201).json({ message: 'Added to cart successfully.' });
        });
      }
    });
  });
});

// 3. Update Cart Item Quantity
app.put('/api/cart/:id', authenticateToken, (req, res) => {
  const { quantity } = req.body;
  const qty = parseInt(quantity);

  if (isNaN(qty) || qty < 1) {
    return res.status(400).json({ error: 'Invalid quantity.' });
  }

  db.run('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [qty, req.params.id, req.user.id], function (err) {
    if (err) return res.status(500).json({ error: 'Database update failed.' });
    if (this.changes === 0) return res.status(404).json({ error: 'Item not found in your cart.' });
    res.json({ message: 'Quantity updated.' });
  });
});

// 4. Remove Item from Cart
app.delete('/api/cart/:id', authenticateToken, (req, res) => {
  db.run('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id], function (err) {
    if (err) return res.status(500).json({ error: 'Database deletion failed.' });
    if (this.changes === 0) return res.status(404).json({ error: 'Item not found in your cart.' });
    res.json({ message: 'Item removed from cart.' });
  });
});

// 5. Synchronize Guest Cart on Login
app.post('/api/cart/sync', authenticateToken, (req, res) => {
  const { items } = req.body; // Array of { product_id, quantity, size }

  if (!items || !Array.isArray(items)) {
    return res.status(400).json({ error: 'Items array is required.' });
  }

  if (items.length === 0) {
    return res.json({ message: 'Nothing to sync.' });
  }

  let processed = 0;
  items.forEach((item) => {
    const { product_id, quantity, size } = item;
    const qty = parseInt(quantity) || 1;

    // Check checkQuery
    const checkQuery = 'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND size = ?';
    db.get(checkQuery, [req.user.id, product_id, size], (err, existing) => {
      if (existing) {
        db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [existing.quantity + qty, existing.id], nextStep);
      } else {
        db.run('INSERT INTO cart_items (user_id, product_id, quantity, size) VALUES (?, ?, ?, ?)', [req.user.id, product_id, qty, size], nextStep);
      }
    });

    function nextStep() {
      processed++;
      if (processed === items.length) {
        res.json({ message: 'Guest cart synced successfully.' });
      }
    }
  });
});

// 6. Checkout Simulated Complete
app.post('/api/cart/checkout', authenticateToken, (req, res) => {
  db.run('DELETE FROM cart_items WHERE user_id = ?', [req.user.id], (err) => {
    if (err) return res.status(500).json({ error: 'Failed to process checkout.' });
    res.json({ message: 'Order placed successfully! Thank you for shopping with DarksideE!' });
  });
});


// --- OTHER FORMS ---

// 1. Submit Contact Inquiry Form
app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const query = 'INSERT INTO contact_submissions (name, email, subject, message) VALUES (?, ?, ?, ?)';
  db.run(query, [name, email, subject, message], (err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to record your message. Please try again.' });
    }
    res.status(201).json({ message: 'Message sent successfully! We will get back to you shortly.' });
  });
});

// 2. Submit Newsletter Subscriber
app.post('/api/newsletter', (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  const query = 'INSERT INTO newsletter_subscribers (email) VALUES (?)';
  db.run(query, [email], (err) => {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'This email is already subscribed!' });
      }
      return res.status(500).json({ error: 'Failed to register your subscription. Please try again.' });
    }
    res.status(201).json({ message: 'Successfully signed up for our newsletters!' });
  });
});


// --- FRONTEND ROUTING FALLBACK ---
// If page requested does not match API or direct asset, direct to index.html
app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) return next();
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Start listening
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 DarksideE Premium Server running successfully`);
  console.log(`🔗 Local Address: http://localhost:${PORT}`);
  console.log(`===============================================`);
});
