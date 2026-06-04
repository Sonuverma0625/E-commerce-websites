// ============================================================
//  DarksideE Premium E-Commerce Engine — script.js
// ============================================================

// ── Mobile Nav ──────────────────────────────────────────────
const bar   = document.getElementById('bar');
const close = document.getElementById('close');
const nav   = document.getElementById('navbar');

if (bar)   bar.addEventListener('click',  () => nav.classList.add('active'));
if (close) close.addEventListener('click', () => nav.classList.remove('active'));

// Close nav when a link inside it is clicked (mobile UX)
if (nav) {
  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('active'));
  });
}

// ── Toast Notifications ─────────────────────────────────────
function showToast(message, isError = false) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.innerHTML = `<i class="fa ${isError ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i> <span>${message}</span>`;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 350);
  }, 3200);
}

// ── Auth State ───────────────────────────────────────────────
let currentUser = null;

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ── Auth Modal ───────────────────────────────────────────────
function injectAuthModal() {
  if (document.getElementById('auth-modal-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'auth-modal-overlay';
  overlay.className = 'auth-modal-overlay';
  overlay.innerHTML = `
    <div class="auth-modal" role="dialog" aria-modal="true" aria-label="Sign In / Register">
      <button class="auth-close" id="auth-modal-close" aria-label="Close"><i class="fa fa-times"></i></button>
      <div class="auth-tabs">
        <button class="auth-tab active" id="tab-login">Sign In</button>
        <button class="auth-tab" id="tab-register">Register</button>
      </div>

      <!-- Login Form -->
      <form class="auth-form active" id="form-login" novalidate>
        <div class="auth-group">
          <label for="login-id">Username or Email</label>
          <input type="text" id="login-id" required placeholder="Enter username or email" autocomplete="username">
        </div>
        <div class="auth-group">
          <label for="login-pass">Password</label>
          <input type="password" id="login-pass" required placeholder="Enter your password" autocomplete="current-password">
        </div>
        <div class="auth-error" id="login-error"></div>
        <button type="submit" class="auth-btn" id="login-submit-btn">Sign In</button>
      </form>

      <!-- Register Form -->
      <form class="auth-form" id="form-register" novalidate>
        <div class="auth-group">
          <label for="reg-user">Username</label>
          <input type="text" id="reg-user" required placeholder="Choose a username" autocomplete="username">
        </div>
        <div class="auth-group">
          <label for="reg-email">Email Address</label>
          <input type="email" id="reg-email" required placeholder="Enter email address" autocomplete="email">
        </div>
        <div class="auth-group">
          <label for="reg-pass">Password</label>
          <input type="password" id="reg-pass" required placeholder="Create a strong password" autocomplete="new-password">
        </div>
        <div class="auth-error" id="reg-error"></div>
        <button type="submit" class="auth-btn" id="reg-submit-btn">Create Account</button>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);

  // Tab switching
  const tabLogin    = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin   = document.getElementById('form-login');
  const formReg     = document.getElementById('form-register');

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active'); tabRegister.classList.remove('active');
    formLogin.classList.add('active'); formReg.classList.remove('active');
  });
  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active'); tabLogin.classList.remove('active');
    formReg.classList.add('active'); formLogin.classList.remove('active');
  });

  // Close modal
  document.getElementById('auth-modal-close').addEventListener('click', hideModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) hideModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideModal(); });

  // ── Login Submit
  formLogin.addEventListener('submit', async e => {
    e.preventDefault();
    const btn     = document.getElementById('login-submit-btn');
    const errorEl = document.getElementById('login-error');
    errorEl.style.display = 'none';
    btn.textContent = 'Signing in…';
    btn.disabled = true;

    try {
      const res  = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identity: document.getElementById('login-id').value.trim(),
          password: document.getElementById('login-pass').value
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed.');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user',  JSON.stringify(data.user));
      showToast('Welcome back, ' + data.user.username + '! 👋');
      hideModal();
      await syncLocalCartToDatabase();
      location.reload();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = 'block';
      btn.textContent = 'Sign In';
      btn.disabled = false;
    }
  });

  // ── Register Submit
  formReg.addEventListener('submit', async e => {
    e.preventDefault();
    const btn     = document.getElementById('reg-submit-btn');
    const errorEl = document.getElementById('reg-error');
    errorEl.style.display = 'none';
    btn.textContent = 'Creating account…';
    btn.disabled = true;

    try {
      const res  = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: document.getElementById('reg-user').value.trim(),
          email:    document.getElementById('reg-email').value.trim(),
          password: document.getElementById('reg-pass').value
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user',  JSON.stringify(data.user));
      showToast('Account created! Welcome to DarksideE 🎉');
      hideModal();
      await syncLocalCartToDatabase();
      location.reload();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.style.display = 'block';
      btn.textContent = 'Create Account';
      btn.disabled = false;
    }
  });
}

function showModal() {
  injectAuthModal();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.getElementById('auth-modal-overlay').classList.add('show');
    });
  });
}

function hideModal() {
  const overlay = document.getElementById('auth-modal-overlay');
  if (overlay) overlay.classList.remove('show');
}

// ── Navbar Auth State ────────────────────────────────────────
function updateNavbarAuth() {
  const token    = localStorage.getItem('token');
  const userJson = localStorage.getItem('user');
  const navbar   = document.getElementById('navbar');
  if (!navbar) return;

  let loginLi = document.getElementById('nav-auth-item');
  if (!loginLi) {
    loginLi = document.createElement('li');
    loginLi.id = 'nav-auth-item';
    const closeEl = document.getElementById('close');
    navbar.insertBefore(loginLi, closeEl);
  }

  if (token && userJson) {
    const user = JSON.parse(userJson);
    currentUser = user;
    loginLi.innerHTML = `
      <div class="nav-user-badge">
        <a href="#" style="color:#088178;font-weight:600;display:flex;align-items:center;gap:6px;">
          <i class="fa fa-user-circle"></i> ${user.username}
        </a>
        <div class="nav-user-dropdown">
          <button id="nav-btn-logout"><i class="fa fa-sign-out-alt"></i> Sign Out</button>
        </div>
      </div>
    `;
    document.getElementById('nav-btn-logout').addEventListener('click', () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      showToast('Signed out successfully.');
      setTimeout(() => window.location.href = 'index.html', 600);
    });
  } else {
    loginLi.innerHTML = `<a href="#" class="nav-login-btn" id="nav-btn-login">Sign In</a>`;
    document.getElementById('nav-btn-login').addEventListener('click', e => {
      e.preventDefault();
      showModal();
    });
  }
}

// ── Cart Badge Counter ───────────────────────────────────────
async function updateCartBadge() {
  let count = 0;

  if (currentUser) {
    try {
      const res   = await fetch('/api/cart', { headers: getAuthHeaders() });
      if (res.ok) {
        const items = await res.json();
        count = items.reduce((sum, item) => sum + item.quantity, 0);
      }
    } catch (_) { /* silent */ }
  } else {
    const localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    count = localCart.reduce((sum, item) => sum + item.quantity, 0);
  }

  ['cart-badge', 'cart-badge-mobile'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? '99+' : count;
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  });
}

// ── Price Helpers ────────────────────────────────────────────
// DB stores prices like "RS 1,999" or "$49.00" — extract numeric value
function parsePrice(priceStr) {
  if (!priceStr) return 0;
  return parseFloat(String(priceStr).replace(/[^0-9.]/g, '')) || 0;
}

function formatPrice(num) {
  return 'RS ' + num.toLocaleString('en-IN');
}

// ── Product Card ─────────────────────────────────────────────
function createProductCard(p) {
  return `
    <div class="pro" data-id="${p.id}">
      <img src="${p.image}" alt="${p.name}" loading="lazy">
      <div class="des">
        <span>${p.brand || ''}</span>
        <h5>${p.name}</h5>
        <div class="star">
          ${'<i class="fa fa-star"></i>'.repeat(Math.min(p.rating || 5, 5))}
        </div>
        <h4>${p.price}</h4>
      </div>
      <a href="#" class="add-to-cart-quick" data-id="${p.id}" aria-label="Add to cart">
        <i class="fa fa-shopping-cart cart"></i>
      </a>
    </div>
  `;
}

function createSkeletonCards(count = 4) {
  return Array.from({ length: count }, () => `
    <div class="pro skeleton">
      <div class="skeleton-img"></div>
      <div class="des">
        <div class="skeleton-text short"></div>
        <div class="skeleton-text"></div>
        <div class="skeleton-text short"></div>
      </div>
    </div>
  `).join('');
}

// ── Load Products ─────────────────────────────────────────────
async function loadCatalogProducts() {
  const featuredEl   = document.getElementById('featured-products');
  const newArrivalEl = document.getElementById('new-arrival-products');
  const shopEl       = document.getElementById('shop-products');

  // Show skeletons
  if (featuredEl)   featuredEl.innerHTML   = createSkeletonCards(4);
  if (newArrivalEl) newArrivalEl.innerHTML = createSkeletonCards(4);
  if (shopEl)       shopEl.innerHTML       = createSkeletonCards(8);

  try {
    const res      = await fetch('/api/products');
    if (!res.ok) throw new Error('Failed to load products');
    const products = await res.json();

    if (featuredEl) {
      const featured = products.filter(p => p.category === 'featured');
      featuredEl.innerHTML = featured.length
        ? featured.map(createProductCard).join('')
        : '<p style="padding:20px;color:#888;">No featured products found.</p>';
    }

    if (newArrivalEl) {
      const arrivals = products.filter(p => p.category === 'new-arrival');
      newArrivalEl.innerHTML = arrivals.length
        ? arrivals.map(createProductCard).join('')
        : '<p style="padding:20px;color:#888;">No new arrivals found.</p>';
    }

    if (shopEl) {
      shopEl.innerHTML = products.length
        ? products.map(createProductCard).join('')
        : '<p style="padding:20px;color:#888;">No products found.</p>';
    }

    setupCardClickEvents();
  } catch (err) {
    console.error('Product load error:', err);
    const errHtml = '<p style="padding:20px;color:#e55;">Could not load products. Please refresh.</p>';
    if (featuredEl)   featuredEl.innerHTML   = errHtml;
    if (newArrivalEl) newArrivalEl.innerHTML = errHtml;
    if (shopEl)       shopEl.innerHTML       = errHtml;
  }
}

// ── Card Click & Quick Add ────────────────────────────────────
function setupCardClickEvents() {
  document.querySelectorAll('.pro').forEach(pro => {
    pro.addEventListener('click', e => {
      const productId    = pro.getAttribute('data-id');
      const quickCartBtn = e.target.closest('.add-to-cart-quick') || e.target.closest('.cart');

      if (quickCartBtn) {
        e.preventDefault();
        e.stopPropagation();
        quickAddToCart(productId, pro);
        return;
      }

      if (productId) {
        window.location.href = `sproduct.html?id=${productId}`;
      }
    });
  });
}

async function quickAddToCart(productId, cardEl) {
  // Animate the cart icon
  const icon = cardEl && cardEl.querySelector('.cart');
  if (icon) {
    icon.classList.add('cart-pop');
    setTimeout(() => icon.classList.remove('cart-pop'), 400);
  }

  if (currentUser) {
    try {
      const res  = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ product_id: productId, quantity: 1, size: 'M' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('Added to your shopping bag! 🛍️');
      updateCartBadge();
    } catch (err) {
      showToast(err.message, true);
    }
  } else {
    let localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    const existing = localCart.find(i => i.product_id == productId && i.size === 'M');

    if (existing) {
      existing.quantity += 1;
    } else {
      localCart.push({ product_id: productId, quantity: 1, size: 'M' });
    }

    localStorage.setItem('guest_cart', JSON.stringify(localCart));
    showToast('Added to cart! Sign in to save your bag.');
    updateCartBadge();
  }
}

// ── Single Product Page ───────────────────────────────────────
async function loadSingleProductDetails() {
  if (!window.location.pathname.includes('sproduct.html')) return;

  const params    = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  if (!productId) { window.location.href = 'shop.html'; return; }

  try {
    const res = await fetch(`/api/products/${productId}`);
    if (!res.ok) throw new Error();
    const p = await res.json();

    const mainImg = document.getElementById('MainImg');
    if (mainImg) mainImg.src = p.image;

    const brandEl = document.querySelector('.single-pro-details h6');
    if (brandEl) brandEl.textContent = `Home / ${p.brand}`;

    const titleEl = document.querySelector('.single-pro-details h4');
    if (titleEl) titleEl.textContent = p.name;

    const priceEl = document.querySelector('.single-pro-details h2');
    if (priceEl) priceEl.textContent = p.price;

    const descEl = document.querySelector('.single-pro-details span');
    if (descEl) descEl.textContent = p.description;

    // Thumbnails (only product 1)
    const smallImgs = document.getElementsByClassName('small-img');
    const imgGroup  = document.querySelector('.small-img-group');
    if (smallImgs.length > 0) {
      if (p.id == 1) {
        if (imgGroup) imgGroup.style.display = 'flex';
        const srcs = [
          'photo/banner/1.1st.jpg',
          'photo/banner/2nd.jpg',
          'photo/banner/3rd.jpg',
          'photo/banner/4th.jpg'
        ];
        Array.from(smallImgs).forEach((img, i) => {
          if (srcs[i]) {
            img.src = srcs[i];
            img.onclick = () => { if (mainImg) mainImg.src = img.src; };
          }
        });
      } else {
        if (imgGroup) imgGroup.style.display = 'none';
      }
    }

    // Add to Cart button
    const addBtn = document.querySelector('.single-pro-details button');
    if (addBtn) {
      const freshBtn = addBtn.cloneNode(true);
      addBtn.parentNode.replaceChild(freshBtn, addBtn);
      freshBtn.addEventListener('click', () => {
        const qtyInput  = document.querySelector('.single-pro-details input[type="number"]');
        const sizeSel   = document.querySelector('.single-pro-details select');
        const qty  = qtyInput  ? parseInt(qtyInput.value) : 1;
        const size = sizeSel   ? sizeSel.value : '';

        if (!size || size === 'Select Size') {
          showToast('Please select a size first.', true);
          return;
        }
        addProductToCart(p.id, qty, size);
      });
    }

  } catch (err) {
    console.error('Product detail load error:', err);
    showToast('Could not load product details.', true);
  }
}

async function addProductToCart(productId, quantity, size) {
  if (currentUser) {
    try {
      const res  = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ product_id: productId, quantity, size })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`✅ ${quantity}× (${size}) added to your bag!`);
      updateCartBadge();
    } catch (err) {
      showToast(err.message, true);
    }
  } else {
    let localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    const existing = localCart.find(i => i.product_id == productId && i.size === size);

    if (existing) {
      existing.quantity += quantity;
    } else {
      localCart.push({ product_id: parseInt(productId), quantity, size });
    }

    localStorage.setItem('guest_cart', JSON.stringify(localCart));
    showToast(`✅ ${quantity}× (${size}) added to guest cart!`);
    updateCartBadge();
  }
}

// ── Sync Guest Cart After Login ───────────────────────────────
async function syncLocalCartToDatabase() {
  const localCart = JSON.parse(localStorage.getItem('guest_cart'));
  if (!localCart || localCart.length === 0) return;

  try {
    const res = await fetch('/api/cart/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ items: localCart })
    });
    if (res.ok) {
      localStorage.removeItem('guest_cart');
      console.log('Guest cart synced to DB.');
    }
  } catch (err) {
    console.error('Sync error:', err);
  }
}

// ── Cart Page ─────────────────────────────────────────────────
async function loadCartPage() {
  // Only run on cart.html
  const tbody = document.getElementById('cart-tbody');
  if (!tbody) return;

  // Show spinner row
  tbody.innerHTML = `
    <tr>
      <td colspan="6" class="cart-loading-cell">
        <i class="fa fa-spinner fa-spin"></i> Loading your cart…
      </td>
    </tr>
  `;

  let cartItems = [];

  if (currentUser) {
    try {
      const res = await fetch('/api/cart', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error();
      cartItems = await res.json();
    } catch {
      showToast('Could not load your saved cart.', true);
    }
  } else {
    const localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    if (localCart.length > 0) {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const products = await res.json();
          cartItems = localCart.map((item, idx) => {
            const prod = products.find(p => p.id == item.product_id);
            if (!prod) return null;
            return {
              cart_item_id: `guest-${idx}`,
              product_id:   item.product_id,
              quantity:     item.quantity,
              size:         item.size,
              name:         prod.name,
              brand:        prod.brand,
              price:        prod.price,
              image:        prod.image
            };
          }).filter(Boolean);
        }
      } catch (err) { console.error(err); }
    }
  }

  if (cartItems.length === 0) {
    renderEmptyCartState();
    return;
  }

  tbody.innerHTML = '';
  cartItems.forEach(item => renderCartRow(tbody, item));
  setupCartInteractions();
  updateCartTotals();
}

function renderCartRow(tbody, item) {
  const tr = document.createElement('tr');
  tr.setAttribute('data-cart-item-id', item.cart_item_id);
  tr.setAttribute('data-product-id',   item.product_id);
  tr.setAttribute('data-price',        parsePrice(item.price));
  tr.classList.add('cart-row-enter');

  tr.innerHTML = `
    <td class="cart-td-remove">
      <button class="cart-remove-btn" aria-label="Remove item" title="Remove">
        <i class="fa fa-times"></i>
      </button>
    </td>
    <td class="cart-td-img">
      <img src="${item.image}" alt="${item.name}" loading="lazy">
    </td>
    <td class="cart-td-name">
      <p class="cart-item-name">${item.name}</p>
      <span class="cart-item-brand">${item.brand || ''}</span>
      <span class="cart-item-size"><i class="fa fa-tag"></i> Size: ${item.size}</span>
    </td>
    <td class="cart-td-price item-price">${item.price}</td>
    <td class="cart-td-qty">
      <div class="qty-control">
        <button class="qty-btn qty-minus" aria-label="Decrease">−</button>
        <input type="number" value="${item.quantity}" min="1" max="99" class="cart-qty-input" aria-label="Quantity">
        <button class="qty-btn qty-plus" aria-label="Increase">+</button>
      </div>
    </td>
    <td class="cart-td-subtotal item-subtotal">RS 0</td>
  `;

  tbody.appendChild(tr);

  // Animate in
  requestAnimationFrame(() => tr.classList.add('cart-row-visible'));
}

function renderEmptyCartState() {
  const cartSection = document.getElementById('cart');
  if (cartSection) {
    cartSection.innerHTML = `
      <div class="empty-cart-state">
        <div class="empty-cart-icon">
          <i class="fa fa-shopping-bag"></i>
        </div>
        <h2>Your Cart is Empty</h2>
        <p>Discover our premium fashion collection and add some style to your bag!</p>
        <a href="shop.html" class="btn-shop-now">Browse Shop <i class="fa fa-arrow-right"></i></a>
      </div>
    `;
  }
  const subtotalBox = document.getElementById('subtotal');
  const couponBox   = document.getElementById('coupon');
  if (subtotalBox) subtotalBox.style.display = 'none';
  if (couponBox)   couponBox.style.display   = 'none';
}

// ── Cart Interactions ─────────────────────────────────────────
function setupCartInteractions() {
  const tbody = document.getElementById('cart-tbody');
  if (!tbody) return;

  // ── Quantity +/− buttons
  tbody.addEventListener('click', async e => {
    const minusBtn = e.target.closest('.qty-minus');
    const plusBtn  = e.target.closest('.qty-plus');
    const removeBtn = e.target.closest('.cart-remove-btn');

    if (minusBtn || plusBtn) {
      const row   = (minusBtn || plusBtn).closest('tr');
      const input = row.querySelector('.cart-qty-input');
      let val = parseInt(input.value) || 1;

      if (minusBtn) val = Math.max(1, val - 1);
      if (plusBtn)  val = Math.min(99, val + 1);

      input.value = val;
      await persistQuantityChange(row, val);
      updateCartTotals();
    }

    if (removeBtn) {
      const row = removeBtn.closest('tr');
      await removeCartRow(row);
    }
  });

  // ── Quantity manual input
  tbody.addEventListener('change', async e => {
    if (!e.target.classList.contains('cart-qty-input')) return;
    const row = e.target.closest('tr');
    let val   = parseInt(e.target.value) || 1;
    if (val < 1)  val = 1;
    if (val > 99) val = 99;
    e.target.value = val;
    await persistQuantityChange(row, val);
    updateCartTotals();
  });

  // ── Checkout button
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
      if (!currentUser) {
        showToast('Please sign in to complete checkout.', true);
        showModal();
        return;
      }
      checkoutBtn.textContent = 'Processing…';
      checkoutBtn.disabled    = true;
      try {
        const res  = await fetch('/api/cart/checkout', {
          method: 'POST',
          headers: getAuthHeaders()
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(data.message || 'Order placed! Thank you 🎉');
        setTimeout(renderEmptyCartState, 1000);
      } catch (err) {
        showToast(err.message, true);
        checkoutBtn.textContent = 'Proceed to Checkout';
        checkoutBtn.disabled    = false;
      }
    });
  }

  // ── Coupon apply (UI only)
  const couponBtn = document.getElementById('coupon-apply-btn');
  if (couponBtn) {
    couponBtn.addEventListener('click', () => {
      const val = (document.getElementById('coupon-input') || {}).value || '';
      showToast(val ? `Coupon "${val}" is not valid.` : 'Please enter a coupon code.', true);
    });
  }
}

async function persistQuantityChange(row, newQty) {
  const cartItemId = row.getAttribute('data-cart-item-id');
  const productId  = row.getAttribute('data-product-id');

  if (currentUser && !String(cartItemId).startsWith('guest')) {
    try {
      await fetch(`/api/cart/${cartItemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ quantity: newQty })
      });
    } catch (err) { console.error(err); }
  } else {
    const localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    const sizeEl    = row.querySelector('.cart-item-size');
    const size      = sizeEl ? sizeEl.textContent.replace(/.*Size:\s*/, '').trim() : '';
    const item      = localCart.find(i => i.product_id == productId && i.size === size);
    if (item) {
      item.quantity = newQty;
      localStorage.setItem('guest_cart', JSON.stringify(localCart));
    }
  }
}

async function removeCartRow(row) {
  const cartItemId = row.getAttribute('data-cart-item-id');
  const productId  = row.getAttribute('data-product-id');

  // Animate out
  row.style.transition = 'all 0.3s ease';
  row.style.opacity    = '0';
  row.style.transform  = 'translateX(-30px)';

  await new Promise(r => setTimeout(r, 300));

  if (currentUser && !String(cartItemId).startsWith('guest')) {
    try {
      await fetch(`/api/cart/${cartItemId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
    } catch (err) { console.error(err); }
  } else {
    const localCart = JSON.parse(localStorage.getItem('guest_cart')) || [];
    const sizeEl    = row.querySelector('.cart-item-size');
    const size      = sizeEl ? sizeEl.textContent.replace(/.*Size:\s*/, '').trim() : '';
    const idx = localCart.findIndex(i => i.product_id == productId && i.size === size);
    if (idx !== -1) localCart.splice(idx, 1);
    localStorage.setItem('guest_cart', JSON.stringify(localCart));
  }

  row.remove();
  showToast('Item removed from cart.');
  updateCartBadge();

  const tbody = document.getElementById('cart-tbody');
  if (tbody && tbody.querySelectorAll('tr').length === 0) {
    renderEmptyCartState();
  } else {
    updateCartTotals();
  }
}

function updateCartTotals() {
  const tbody = document.getElementById('cart-tbody');
  if (!tbody) return;

  let subtotal = 0;

  tbody.querySelectorAll('tr').forEach(row => {
    const priceRaw  = parseFloat(row.getAttribute('data-price')) || 0;
    const qtyInput  = row.querySelector('.cart-qty-input');
    const subtotalEl = row.querySelector('.item-subtotal');
    const qty = qtyInput ? parseInt(qtyInput.value) || 1 : 1;

    const rowTotal = priceRaw * qty;
    subtotal += rowTotal;
    if (subtotalEl) subtotalEl.textContent = formatPrice(rowTotal);
  });

  const subtotalEl   = document.getElementById('cart-subtotal-text');
  const grandTotalEl = document.getElementById('cart-grand-total-text');

  if (subtotalEl)   subtotalEl.textContent   = formatPrice(subtotal);
  if (grandTotalEl) grandTotalEl.innerHTML   = `<strong>${formatPrice(subtotal)}</strong>`;
}

// ── Contact Form ──────────────────────────────────────────────
const contactForm = document.querySelector('#form-details form');
if (contactForm) {
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    const inputs   = contactForm.querySelectorAll('input');
    const textarea = contactForm.querySelector('textarea');

    const name    = inputs[0] ? inputs[0].value.trim() : '';
    const email   = inputs[1] ? inputs[1].value.trim() : '';
    const subject = inputs[2] ? inputs[2].value.trim() : '';
    const message = textarea  ? textarea.value.trim()  : '';

    if (!name || !email || !subject || !message) {
      showToast('Please fill in all fields.', true);
      return;
    }

    try {
      const res  = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.message || 'Message sent successfully!');
      contactForm.reset();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ── Newsletter ────────────────────────────────────────────────
document.querySelectorAll('#newsletter .form').forEach(form => {
  const input = form.querySelector('input');
  const btn   = form.querySelector('button');
  if (!input || !btn) return;

  const handleSubmit = async e => {
    e.preventDefault();
    const email = input.value.trim();
    if (!email) { showToast('Please enter your email.', true); return; }

    try {
      const res  = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.message || 'Subscribed successfully!');
      input.value = '';
    } catch (err) {
      showToast(err.message, true);
    }
  };

  btn.addEventListener('click', handleSubmit);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') handleSubmit(e); });
});

// ── App Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNavbarAuth();
  updateCartBadge();
  loadCatalogProducts();
  loadSingleProductDetails();
  loadCartPage();
});
