const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'database.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Delete existing database if clean run is desired, but let's keep it robust
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
  console.log('Connected to the SQLite database.');
});

db.serialize(() => {
  // 1. Users Table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 2. Products Table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      price TEXT NOT NULL,
      image TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      stock INTEGER DEFAULT 50
    )
  `);

  // 3. Cart Items Table
  db.run(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      size TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);

  // 4. Contact Submissions Table
  db.run(`
    CREATE TABLE IF NOT EXISTS contact_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 5. Newsletter Subscribers Table
  db.run(`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('Tables initialized successfully.');

  // Check if products are already seeded
  db.get('SELECT COUNT(*) as count FROM products', [], (err, row) => {
    if (err) {
      console.error('Error checking product count:', err.message);
      return;
    }

    if (row.count === 0) {
      console.log('Seeding products...');
      const initialProducts = [
        // Featured Products
        {
          name: "Cartoon Astronaut T-Shirts",
          brand: "adidas",
          price: "RS 1,999",
          image: "photo/product1.jpg",
          category: "featured",
          description: "Step into modern fashion with the Cartoon Astronaut T-Shirt. Made with premium, soft-knit 100% combed cotton, this crewneck t-shirt is designed for style, ultimate breathability, and durability. Ideal for daily casual styling or pairing with your favorite denim.",
          rating: 5,
          stock: 45
        },
        {
          name: "Teal turtleneck sweater",
          brand: "adidas",
          price: "RS 1,547",
          image: "photo/product2.jpg",
          category: "featured",
          description: "Elevate your cold-weather looks with our cozy Teal Turtleneck Sweater. Knitted with high-quality wool blend yarn, it offers a sophisticated snug fit, classic ribbed cuffs, and rich texture. Keeps you beautifully warm and stylishly sharp.",
          rating: 5,
          stock: 30
        },
        {
          name: "Orange full-sleeve t-shirt",
          brand: "adidas",
          price: "RS 1,012",
          image: "photo/product3.jpg",
          category: "featured",
          description: "A bright addition to your seasonal rotation. This orange full-sleeve t-shirt features double-needle stitching, rib-knit collar, and extremely soft ringspun cotton for lightweight all-day comfort. Perfect for layered styles.",
          rating: 4,
          stock: 60
        },
        {
          name: "Cartoon Astronautshirt",
          brand: "adidas",
          price: "RS 1,145",
          image: "photo/product4.jpg",
          category: "featured",
          description: "The ultimate short-sleeve resort collar button-up shirt featuring playful cosmic prints. Crafted in breezy, lightweight viscose-rayon fabric that drapes perfectly. Beat the summer heat in maximum comfort.",
          rating: 5,
          stock: 40
        },
        {
          name: "Plaid Shirt",
          brand: "adidas",
          price: "RS 700",
          image: "photo/product5.jpg",
          category: "featured",
          description: "Classic streetwear plaid button-up shirt. Fabricated with breathable flannel cotton featuring a double pocket design, standard collar, and adjustable cuffs. Wear it open over a basic tee for an effortless look.",
          rating: 4,
          stock: 55
        },
        {
          name: "Crochet poncho",
          brand: "adidas",
          price: "RS 1,500",
          image: "photo/product6.jpg",
          category: "featured",
          description: "Beautifully hand-crafted crochet knit poncho. Features intricate bohemian lace patterns, fringe detailing, and soft premium yarn. A gorgeous layering piece that adds instantly premium flair to any aesthetic.",
          rating: 5,
          stock: 20
        },
        {
          name: "Blue Blazer",
          brand: "adidas",
          price: "RS 1,999",
          image: "photo/product7.jpg",
          category: "featured",
          description: "Sharp and tailored modern blue blazer. Styled with notch lapels, dual-button closure, and clean premium lining. Adds instant class to semi-formal and formal styles alike.",
          rating: 5,
          stock: 15
        },
        {
          name: "jeans",
          brand: "adidas",
          price: "RS 1,499",
          image: "photo/product8.jpg",
          category: "featured",
          description: "Heavyweight regular-fit denim jeans with subtle washes. Featuring a five-pocket design, durable metal zip-fly, and tailored stitching. Designed to soften and shape uniquely with wear.",
          rating: 4,
          stock: 50
        },
        // New Arrivals
        {
          name: "Beige Blazer",
          brand: "adidas",
          price: "RS 5,999",
          image: "photo/newar/new1.jpg",
          category: "new-arrival",
          description: "Exquisite slim-fit beige blazer crafted in lightweight, breathable linen blend. Perfectly structured shoulders and double vents provide maximum comfort and elegant range of movement.",
          rating: 5,
          stock: 12
        },
        {
          name: "Green shirt",
          brand: "adidas",
          price: "RS 1,499",
          image: "photo/newar/new2.jpg",
          category: "new-arrival",
          description: "Relaxed utility green button-down shirt. Constructed from breathable heavy-washed cotton fabric for a soft, vintage feel. Designed with sturdy double-needle flat-fell seams.",
          rating: 4,
          stock: 40
        },
        {
          name: "Green kurti",
          brand: "adidas",
          price: "RS 1,299",
          image: "photo/newar/new3.jpg",
          category: "new-arrival",
          description: "Elegant, lightweight green printed kurti dress. Tailored to perfection with round neck detailing, breathable fabric, and subtle ethnic designs. Absolute comfort and timeless elegance combined.",
          rating: 5,
          stock: 25
        },
        {
          name: "White T-Shirt",
          brand: "adidas",
          price: "RS 500",
          image: "photo/newar/new4.jpg",
          category: "new-arrival",
          description: "The perfect essential white crewneck tee. Extremely comfortable ringspun cotton, pre-shrunk for an excellent fit that stays correct wash after wash. An absolute wardrobe staple.",
          rating: 4,
          stock: 100
        },
        {
          name: "Teal Turtleneck Sweater (New)",
          brand: "adidas",
          price: "RS 1,999",
          image: "photo/newar/new5.jpg",
          category: "new-arrival",
          description: "A premium variation of our classic teal turtleneck, knitted in high-density merino wool blend for ultimate warmth and zero itchiness. Perfect for cold evenings.",
          rating: 5,
          stock: 20
        },
        {
          name: "Checkered Shirt",
          brand: "adidas",
          price: "RS 1,299",
          image: "photo/newar/new6.jpg",
          category: "new-arrival",
          description: "Crisp checkered pattern dress shirt. Features a button-down collar, curved hemline, and premium cotton weave that naturally resists wrinkles to keep you fresh.",
          rating: 4,
          stock: 35
        },
        {
          name: "Shoes",
          brand: "adidas",
          price: "RS 1,999",
          image: "photo/newar/new7.jpg",
          category: "new-arrival",
          description: "Comfortable low-top athletic sneakers. Engineered with high-traction rubber outsoles, cushioning midsoles, and lightweight breathable mesh upper for supreme daily comfort.",
          rating: 5,
          stock: 30
        },
        {
          name: "top",
          brand: "adidas",
          price: "RS 1,521",
          image: "photo/newar/new8.jpg",
          category: "new-arrival",
          description: "Chic, airy sleeveless summer top. Fabricated in premium breathable crêpe cotton with elegant detailing around the neck. Perfect for casual sunny outings.",
          rating: 4,
          stock: 45
        }
      ];

      const stmt = db.prepare(`
        INSERT INTO products (name, brand, price, image, category, description, rating, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      initialProducts.forEach((p) => {
        stmt.run(p.name, p.brand, p.price, p.image, p.category, p.description, p.rating, p.stock);
      });

      stmt.finalize(() => {
        console.log('Successfully seeded 16 products into the database.');
        db.close();
      });
    } else {
      console.log('Database already populated with products.');
      db.close();
    }
  });
});
