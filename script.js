// Selectors
const productsEl = document.getElementById('products');
const cartEl = document.getElementById('cart');
const cartCountEl = document.getElementById('cart-count');
const cartTotalEl = document.getElementById('cart-total');
const cartBtn = document.getElementById('cart-btn');
const closeCartBtn = document.getElementById('close-cart');
const cartOverlay = document.getElementById('cart-overlay');
const checkoutBtn = document.getElementById('checkout-btn');

const BACKEND_URL = 'http://localhost:5000/api';

// Live Database Product State
let products = [];

// Fetch Products from Node MongoDB Backend
async function loadProducts() {
  try {
    const res = await fetch(`${BACKEND_URL}/products`);
    if (res.ok) {
      products = await res.json();
      renderProducts();
    } else {
      console.warn("Backend not responding. Make sure Node server is running.");
    }
  } catch (error) {
    console.warn("Backend Offline. Cannot load products right now.");
    productsEl.innerHTML = '<p style="text-align:center; color:var(--text-muted); width: 100%;">Database is disconnected. Please start the database server.</p>';
  }
}

// Persistent State logic for Cart
let cart = JSON.parse(localStorage.getItem('luffyStoreCart')) || {};

// Function to render products onto the page dynamically
function renderProducts() {
  productsEl.innerHTML = '';
  products.forEach(p => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <img src="${p.img}" alt="${p.name}" class="product-img">
      <div class="product-info">
        <h3 class="product-title">${p.name}</h3>
        <p class="product-price">$${p.price}</p>
        <button class="btn-primary" data-id="${p.id}">Add to Cart</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => addToCart(p.id));
    productsEl.appendChild(card);
  });
}

// Function to draw updated Cart UI elements
function renderCart() {
  cartEl.innerHTML = '';
  const items = Object.values(cart);

  if (!items.length) {
    cartEl.innerHTML = '<p style="text-align: center; color: #A0A0A0; margin-top: 2rem;">Your chest is empty.</p>';
    cartCountEl.textContent = '0';
    cartTotalEl.textContent = 'Total: $0';
    localStorage.setItem('luffyStoreCart', JSON.stringify(cart));
    return;
  }

  let totalQty = 0;
  let totalPrice = 0;

  items.forEach(item => {
    totalQty += item.qty;
    totalPrice += item.qty * item.price;

    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${item.img}" alt="${item.name}" class="cart-item-img">
      <div class="cart-item-info">
        <div class="cart-item-title">${item.name}</div>
        <div class="cart-item-price">$${item.price}</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="updateQty(${item.id}, -1)">-</button>
        <span>${item.qty}</span>
        <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
      </div>
    `;
    cartEl.appendChild(row);
  });

  cartCountEl.textContent = totalQty;
  cartTotalEl.textContent = `Total: $${totalPrice}`;
  localStorage.setItem('luffyStoreCart', JSON.stringify(cart)); // save state
}

// Handler functions for adding or changing cart values
function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  if (cart[id]) {
    cart[id].qty += 1;
  } else {
    cart[id] = { ...product, qty: 1 };
  }

  // Show cart sidebar automatically upon adding
  cartOverlay.classList.add('active');
  renderCart();
}

window.updateQty = function (id, change) {
  if (!cart[id]) return;
  cart[id].qty += change;
  if (cart[id].qty <= 0) {
    delete cart[id]; // Delete key if quantity drops to 0
  }
  renderCart();
};

// UI Triggers for Cart Slide Modal
cartBtn.addEventListener('click', () => cartOverlay.classList.add('active'));
closeCartBtn.addEventListener('click', () => cartOverlay.classList.remove('active'));
cartOverlay.addEventListener('click', (e) => {
  if (e.target === cartOverlay) cartOverlay.classList.remove('active'); // allow click outside modal to dismiss
});

// Payment & Checkout Logic
const paymentOverlay = document.getElementById('payment-overlay');
const closePaymentBtn = document.getElementById('close-payment');
const paymentForm = document.getElementById('payment-form');
const paySubmitBtn = document.getElementById('pay-submit-btn');

checkoutBtn.addEventListener('click', () => {
  const items = Object.values(cart);
  if (items.length > 0) {
    let totalPrice = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
    paySubmitBtn.textContent = `Pay $${totalPrice} Beri`;
    paymentOverlay.classList.add('active');
  } else {
    alert("Your treasure chest is empty! Add some items first.");
  }
});

if (closePaymentBtn) {
  closePaymentBtn.addEventListener('click', () => paymentOverlay.classList.remove('active'));
}

if (paymentOverlay) {
  paymentOverlay.addEventListener('click', (e) => {
    if (e.target === paymentOverlay) paymentOverlay.classList.remove('active');
  });
}

if (paymentForm) {
  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const items = Object.values(cart);
    let totalPrice = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
    const cardHolder = document.getElementById('card-name').value;
    const cardNumber = document.getElementById('card-number').value;
    const userId = localStorage.getItem('luffyStoreUser') || 'Guest Pirate';

    const orderPayload = {
      userId,
      items,
      totalPrice,
      cardHolder,
      cardNetwork: cardNumber
    };

    try {
      const res = await fetch(`${BACKEND_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      if (res.ok) {
        alert("Payment Logged in Database! Your treasure is on its way via the Grand Line! 🏴‍☠️");
        cart = {}; // Empty Cart
        renderCart(); // Trigger save to localStorage
        cartOverlay.classList.remove('active');
        paymentOverlay.classList.remove('active');
        paymentForm.reset();
      } else {
        alert("Payment rejected! The order could not be logged to MongoDB.");
      }
    } catch (err) {
      alert("Database Offline. Cannot process global network transactions.");
    }
  });
}

const joinCrewBtn = document.getElementById('join-crew-btn');
const crewOverlay = document.getElementById('crew-overlay');
const closeCrewBtn = document.getElementById('close-crew');
const crewForm = document.getElementById('crew-form');

if (joinCrewBtn) {
  joinCrewBtn.addEventListener('click', () => {
    crewOverlay.classList.add('active');
  });
}

if (closeCrewBtn) {
  closeCrewBtn.addEventListener('click', () => {
    crewOverlay.classList.remove('active');
  });
}

if (crewOverlay) {
  crewOverlay.addEventListener('click', (e) => {
    if (e.target === crewOverlay) crewOverlay.classList.remove('active');
  });
}

if (crewForm) {
  crewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('crew-email').value;
    const phone = document.getElementById('crew-phone').value;
    alert(`Welcome aboard! Your official bounty and crew updates will be sent to ${email} / ${phone}. 🏴‍☠️`);
    crewOverlay.classList.remove('active');
    crewForm.reset();
  });
}

// Init App Data
loadProducts();
renderCart();

// Login Logic
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const userDisplay = document.getElementById('user-display');
const loginOverlay = document.getElementById('login-overlay');
const closeLoginBtn = document.getElementById('close-login');
const loginForm = document.getElementById('login-form');

function checkLoginState() {
  const user = localStorage.getItem('luffyStoreUser');
  if (user) {
    loginBtn.style.display = 'none';
    userDisplay.style.display = 'inline-block';

    // Secret handling for Baroque Works Agents!
    let formattedUser = user;
    const lowerUser = user.toLowerCase().replace(/[\s\.]/g, ''); // strip spaces and dots

    if (lowerUser === 'mr0' || lowerUser === 'crocodile') formattedUser = 'Sir Crocodile (Mr. 0)';
    if (lowerUser === 'mr9') formattedUser = 'Mr. 9';
    if (lowerUser === 'misswednesday' || lowerUser === 'vivi') formattedUser = 'Vivi (Miss Wednesday)';
    if (lowerUser === 'missvalentine') formattedUser = 'Miss Valentine';

    userDisplay.textContent = `Welcome, ${formattedUser}`;
    logoutBtn.style.display = 'inline-block';
  } else {
    loginBtn.style.display = 'inline-block';
    userDisplay.style.display = 'none';
    logoutBtn.style.display = 'none';
  }
}

if (loginBtn) {
  loginBtn.addEventListener('click', () => {
    loginOverlay.classList.add('active');
  });
}

if (closeLoginBtn) {
  closeLoginBtn.addEventListener('click', () => {
    loginOverlay.classList.remove('active');
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;

    // Valiate against specific code numbers
    const lowerUser = username.toLowerCase().replace(/[\s\.]/g, '');
    const validCodes = ['mr0', 'crocodile', 'mr9', 'misswednesday', 'vivi', 'missvalentine'];

    if (validCodes.includes(lowerUser)) {
      localStorage.setItem('luffyStoreUser', username);
      loginOverlay.classList.remove('active');
      loginForm.reset();
      checkLoginState();
    } else {
      alert("Access Denied: Unrecognized Baroque Works code number. Intruder detected!");
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('luffyStoreUser');
    checkLoginState();
  });
}

// Initial Call
checkLoginState();
