// NutriFit main JS

document.getElementById('year').textContent = new Date().getFullYear();

const app = document.getElementById('app');
const trackerTab = document.getElementById('nav-tracker');
const plateTab = document.getElementById('nav-plate');

// --- Local Storage Data Management (Static Mode) ---
function getUsers() {
  const users = localStorage.getItem('fitplate_users');
  return users ? JSON.parse(users) : {};
}

function saveUsers(users) {
  localStorage.setItem('fitplate_users', JSON.stringify(users));
}

function getCurrentUser() {
  const userId = localStorage.getItem('fitplate_user_id');
  if (!userId) return null;
  const users = getUsers();
  return users[userId] || null;
}

function saveUser(user) {
  const users = getUsers();
  users[user.id] = user;
  saveUsers(users);
}

function getTodayLog(userId) {
  const today = new Date().toISOString().split('T')[0];
  const logs = JSON.parse(localStorage.getItem('fitplate_logs') || '{}');
  return logs[`${userId}_${today}`] || { calories_consumed: 0, protein: 0, carbs: 0, fats: 0, water_ml: 0, activity: '' };
}

function saveTodayLog(userId, log) {
  const today = new Date().toISOString().split('T')[0];
  const logs = JSON.parse(localStorage.getItem('fitplate_logs') || '{}');
  logs[`${userId}_${today}`] = log;
  localStorage.setItem('fitplate_logs', JSON.stringify(logs));
}

function getUserOrders(userId) {
  const orders = JSON.parse(localStorage.getItem('fitplate_orders') || '[]');
  return orders.filter(o => o.user_id === userId).sort((a, b) => new Date(b.order_date) - new Date(a.order_date));
}

function getTodayOrders(userId) {
  const today = new Date().toISOString().split('T')[0];
  const orders = getUserOrders(userId);
  return orders.filter(o => o.order_date.startsWith(today));
}

// --- Auth logic + UI ---
function renderAuth() {
  app.innerHTML = `
    <div class="auth-container">
      <h2 class="auth-title">Welcome to NutriFit</h2>
      <p class="auth-subtitle">Track your nutrition and order healthy meals</p>
      <div class="auth-panel">
        <div class="google-signin-container">
          <div id="google-signin-btn"></div>
        </div>
        <div class="divider">
          <span>or</span>
        </div>
        <form id="login-form" class="auth-form">
          <h3>Login</h3>
          <input type="email" name="email" placeholder="Email" required autocomplete="username" />
          <input type="password" name="password" placeholder="Password" required autocomplete="current-password" />
          <button type="submit">Login</button>
          <small class="swap-auth">No account? <a href="#" id="show-register">Create Account</a></small>
          <div class="auth-msg" id="login-msg"></div>
        </form>
        <form id="register-form" class="auth-form hidden">
          <h3>Create Account</h3>
          <input type="text" name="name" placeholder="Full Name" autocomplete="name" />
          <input type="email" name="email" placeholder="Email" required autocomplete="username" />
          <input type="password" name="password" placeholder="Password (min 6 chars)" required autocomplete="new-password" minlength="6" />
          <button type="submit">Register</button>
          <small class="swap-auth">Already have an account? <a href="#" id="show-login">Login</a></small>
          <div class="auth-msg" id="register-msg"></div>
        </form>
      </div>
    </div>
  `;

  // Initialize Google Sign-In after rendering auth page
  setTimeout(() => {
    initializeGoogleSignIn();
  }, 100);

  document.getElementById('show-register').onclick = e => {
    e.preventDefault();
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('login-msg').textContent = '';
  };
  document.getElementById('show-login').onclick = e => {
    e.preventDefault();
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('register-msg').textContent = '';
  };

  // Initialize Google Sign-In when auth page loads
  function initializeGoogleSignIn() {
    // Create Google Sign-In button that triggers account selection
    const btnContainer = document.getElementById('google-signin-btn');
    btnContainer.innerHTML = `
      <button class="google-signin-btn" id="google-btn-click">
        <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
          <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
          <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707 0-.59.102-1.167.282-1.707V4.961H.957C.348 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"/>
          <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"/>
        </svg>
        Continue with Google
      </button>
    `;
    
    document.getElementById('google-btn-click').onclick = function(e) {
      e.preventDefault();
      showGoogleAccountSelector();
    };
  }

  // Show Google account selector (demo mode - can be replaced with real Google OAuth)
  function showGoogleAccountSelector() {
    // Create modal for account selection
    const modal = document.createElement('div');
    modal.className = 'google-account-modal';
    modal.innerHTML = `
      <div class="google-account-modal-content">
        <div class="google-account-header">
          <h3>Choose an account</h3>
          <button class="close-modal" onclick="this.closest('.google-account-modal').remove()">&times;</button>
        </div>
        <div class="google-account-list">
          <div class="google-account-item" onclick="selectGoogleAccount('demo@gmail.com', 'Demo User')">
            <div class="google-account-avatar">D</div>
            <div class="google-account-info">
              <div class="google-account-name">Demo User</div>
              <div class="google-account-email">demo@gmail.com</div>
            </div>
          </div>
          <div class="google-account-item" onclick="selectGoogleAccount('test@gmail.com', 'Test User')">
            <div class="google-account-avatar">T</div>
            <div class="google-account-info">
              <div class="google-account-name">Test User</div>
              <div class="google-account-email">test@gmail.com</div>
            </div>
          </div>
          <div class="google-account-item" onclick="selectGoogleAccount('user@gmail.com', 'John Doe')">
            <div class="google-account-avatar">J</div>
            <div class="google-account-info">
              <div class="google-account-name">John Doe</div>
              <div class="google-account-email">user@gmail.com</div>
            </div>
          </div>
        </div>
        <div class="google-account-footer">
          <button class="google-add-account">Use another account</button>
          <p class="google-note">Note: This is a demo. In production, this will show your real Google accounts.</p>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close on backdrop click
    modal.onclick = function(e) {
      if (e.target === modal) {
        modal.remove();
      }
    };
    
    // Make selectGoogleAccount available globally
    window.selectGoogleAccount = function(email, name) {
      modal.remove();
      handleGoogleAccountSelection(email, name);
    };
    
    // Handle "Use another account"
    modal.querySelector('.google-add-account').onclick = function() {
      const customEmail = prompt('Enter your Google email:');
      const customName = prompt('Enter your name:') || customEmail.split('@')[0];
      if (customEmail) {
        modal.remove();
        handleGoogleAccountSelection(customEmail, customName);
      }
    };
  }

  // Handle Google account selection
  async function handleGoogleAccountSelection(email, name) {
    try {
      // Send to backend
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          name: name,
          google_id: 'google_' + email.replace(/[^a-zA-Z0-9]/g, '_')
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token && data.user) {
          // Save user locally
          const users = getUsers();
          let user = Object.values(users).find(u => u.email === data.user.email);
          
          if (!user) {
            const userId = 'user_' + Date.now();
            user = {
              id: userId,
              name: data.user.name || name,
              email: data.user.email || email,
              password: '',
              height_cm: null,
              weight_kg: null,
              goal_calories: null,
              google_id: data.user.google_id
            };
            saveUser(user);
          } else {
            // Update name from Google if available
            if (name && name !== user.name) {
              user.name = name;
              saveUser(user);
            }
          }
          
          localStorage.setItem('fitplate_user_id', user.id);
          localStorage.setItem('fitplate_name', user.name);
          renderTracker();
        }
      } else {
        // Fallback: Use directly
        handleGoogleUserDirect({ email, name, google_id: 'google_' + email.replace(/[^a-zA-Z0-9]/g, '_') });
      }
    } catch (error) {
      console.error('Google sign-in error:', error);
      // Fallback: Use directly
      handleGoogleUserDirect({ email, name, google_id: 'google_' + email.replace(/[^a-zA-Z0-9]/g, '_') });
    }
  }

  // Handle Google credential response (ID token)
  async function handleGoogleCredentialResponse(response) {
    try {
      // Decode the JWT token to get user info (client-side)
      const payload = JSON.parse(atob(response.credential.split('.')[1]));
      const googleUser = {
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
        google_id: payload.sub
      };

      // Send to backend for verification and user creation
      const backendResponse = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          credential: response.credential,
          email: googleUser.email,
          name: googleUser.name,
          google_id: googleUser.google_id
        })
      });

      if (backendResponse.ok) {
        const data = await backendResponse.json();
        if (data.token && data.user) {
          // Save user locally
          const users = getUsers();
          let user = Object.values(users).find(u => u.email === data.user.email);
          
          if (!user) {
            // Create new user from Google
            const userId = 'user_' + Date.now();
            user = {
              id: userId,
              name: data.user.name || googleUser.name || 'User',
              email: data.user.email || googleUser.email,
              password: '', // No password for Google users
              height_cm: null,
              weight_kg: null,
              goal_calories: null,
              google_id: data.user.google_id || googleUser.google_id
            };
            saveUser(user);
          } else {
            // Update name from Google if available
            if (googleUser.name && googleUser.name !== user.name) {
              user.name = googleUser.name;
              saveUser(user);
            }
          }
          
          localStorage.setItem('fitplate_user_id', user.id);
          localStorage.setItem('fitplate_name', user.name);
          
          // Check if profile is complete - if not, show profile form
          renderTracker();
        }
      } else {
        // Fallback: Use Google user info directly for localStorage
        handleGoogleUserDirect(googleUser);
      }
    } catch (error) {
      console.error('Google sign-in error:', error);
      // Fallback: Use button-based approach
      handleGoogleSignInButton();
    }
  }

  // Handle Google token response (OAuth 2.0)
  async function handleGoogleTokenResponse(tokenResponse) {
    try {
      // Get user info from Google API
      const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { 'Authorization': `Bearer ${tokenResponse.access_token}` }
      });
      
      if (userInfoResponse.ok) {
        const googleUser = await userInfoResponse.json();
        
        // Send to backend
        const backendResponse = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: googleUser.email,
            name: googleUser.name,
            google_id: googleUser.id,
            access_token: tokenResponse.access_token
          })
        });

        if (backendResponse.ok) {
          const data = await backendResponse.json();
          handleGoogleUserSuccess(data.user || googleUser);
        } else {
          handleGoogleUserDirect(googleUser);
        }
      }
    } catch (error) {
      console.error('Google token error:', error);
    }
  }

  // Direct Google user handling (when backend not available)
  function handleGoogleUserDirect(googleUser) {
    const users = getUsers();
    let user = Object.values(users).find(u => u.email === googleUser.email);
    
    if (!user) {
      const userId = 'user_' + Date.now();
      user = {
        id: userId,
        name: googleUser.name || 'User',
        email: googleUser.email,
        password: '',
        height_cm: null,
        weight_kg: null,
        goal_calories: null,
        google_id: googleUser.google_id || googleUser.id
      };
      saveUser(user);
    } else {
      // Update name from Google
      if (googleUser.name && googleUser.name !== user.name) {
        user.name = googleUser.name;
        saveUser(user);
      }
    }
    
    localStorage.setItem('fitplate_user_id', user.id);
    localStorage.setItem('fitplate_name', user.name);
    renderTracker();
  }

  // Handle successful Google user login
  function handleGoogleUserSuccess(userData) {
    const users = getUsers();
    let user = Object.values(users).find(u => u.email === userData.email);
    
    if (!user) {
      const userId = 'user_' + Date.now();
      user = {
        id: userId,
        name: userData.name || 'User',
        email: userData.email,
        password: '',
        height_cm: null,
        weight_kg: null,
        goal_calories: null,
        google_id: userData.google_id
      };
      saveUser(user);
    } else {
      if (userData.name && userData.name !== user.name) {
        user.name = userData.name;
        saveUser(user);
      }
    }
    
    localStorage.setItem('fitplate_user_id', user.id);
    localStorage.setItem('fitplate_name', user.name);
    renderTracker();
  }

  // Fallback: Button-based Google Sign-In
  function handleGoogleSignInButton() {
    // Use Google's One Tap or manual sign-in
    if (typeof google !== 'undefined' && google.accounts) {
      google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          // Show manual sign-in option
          alert('Please click the Google Sign-In button to continue with your Google account');
        }
      });
    }
  }

  document.getElementById('login-form').onsubmit = function (e) {
    e.preventDefault();
    const fd = new FormData(this);
    const data = Object.fromEntries(fd.entries());
    const msg = document.getElementById('login-msg');
    msg.textContent = '';
    
    const users = getUsers();
    const user = Object.values(users).find(u => u.email === data.email && u.password === data.password);
    
    if (!user) {
      msg.textContent = 'Invalid email or password';
      msg.style.color = '#f44336';
      return;
    }
    
    localStorage.setItem('fitplate_user_id', user.id);
    localStorage.setItem('fitplate_name', user.name);
    renderTracker();
  };

  document.getElementById('register-form').onsubmit = function (e) {
    e.preventDefault();
    const fd = new FormData(this);
    const data = Object.fromEntries(fd.entries());
    const msg = document.getElementById('register-msg');
    msg.textContent = '';
    
    if (data.password.length < 6) {
      msg.textContent = 'Password must be at least 6 characters';
      msg.style.color = '#f44336';
      return;
    }
    
    const users = getUsers();
    if (Object.values(users).some(u => u.email === data.email)) {
      msg.textContent = 'Email already registered';
      msg.style.color = '#f44336';
      return;
    }
    
    const userId = 'user_' + Date.now();
    const newUser = {
      id: userId,
      name: data.name || 'User',
      email: data.email,
      password: data.password,
      height_cm: null,
      weight_kg: null,
      goal_calories: null
    };
    
    saveUser(newUser);
    localStorage.setItem('fitplate_user_id', userId);
    localStorage.setItem('fitplate_name', newUser.name);
    msg.textContent = 'Registration successful! Setting up profile...';
    msg.style.color = '#2e7d32';
    setTimeout(() => renderTracker(), 1000);
  };
}

function logout() {
  localStorage.removeItem('fitplate_user_id');
  localStorage.removeItem('fitplate_name');
  renderAuth();
}

function fetchProfile() {
  return getCurrentUser();
}

function updateProfile(data) {
  const user = getCurrentUser();
  if (!user) return;
  
  Object.assign(user, data);
  saveUser(user);
  localStorage.setItem('fitplate_name', user.name);
}

function fetchTodayLog() {
  const user = getCurrentUser();
  if (!user) return null;
  return getTodayLog(user.id);
}

function updateTodayLog(data) {
  const user = getCurrentUser();
  if (!user) return;
  saveTodayLog(user.id, data);
}

// Static meals data - will be replaced with dynamic API call later
const staticMeals = [
  { id: 1, name: 'Grilled Salmon & Quinoa', description: 'Omega-rich salmon, fluffy quinoa, roasted vegetables', calories: 450, protein: 36, carbs: 41, fats: 12, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 2, name: 'Vegan Buddha Bowl', description: 'Chickpeas, avocado, brown rice, greens, tahini dressing', calories: 520, protein: 18, carbs: 70, fats: 16, dietary: 'vegan,gluten-free', image_url: '', available: true },
  { id: 3, name: 'Chicken Burrito Bowl', description: 'Grilled chicken, black beans, brown rice, fresh salsa', calories: 640, protein: 44, carbs: 75, fats: 11, dietary: 'high-protein', image_url: '', available: true },
  { id: 4, name: 'Ancient Grains Power Bowl', description: 'Barley, quinoa, lentils, roasted vegetables', calories: 410, protein: 14, carbs: 74, fats: 6, dietary: 'vegan,vegetarian', image_url: '', available: true },
  { id: 5, name: 'Lean Beef & Greens', description: 'Grass-fed steak, spinach, sweet potato mash', calories: 480, protein: 41, carbs: 40, fats: 13, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 6, name: 'Greek Salad Wrap', description: 'Feta cheese, fresh vegetables, whole-grain wrap, yogurt dressing', calories: 390, protein: 15, carbs: 49, fats: 14, dietary: 'vegetarian', image_url: '', available: true },
  { id: 7, name: 'Turkey & Avocado Sandwich', description: 'Lean turkey, avocado, whole grain bread, mixed greens', calories: 420, protein: 32, carbs: 38, fats: 15, dietary: 'high-protein', image_url: '', available: true },
  { id: 8, name: 'Tofu Stir Fry', description: 'Crispy tofu, mixed vegetables, brown rice, soy-ginger sauce', calories: 380, protein: 22, carbs: 52, fats: 10, dietary: 'vegan,vegetarian', image_url: '', available: true },
  { id: 9, name: 'Mediterranean Pasta', description: 'Whole wheat pasta, cherry tomatoes, olives, feta, olive oil', calories: 550, protein: 18, carbs: 72, fats: 18, dietary: 'vegetarian', image_url: '', available: true },
  { id: 10, name: 'Protein Power Smoothie Bowl', description: 'Greek yogurt, berries, granola, chia seeds, honey', calories: 320, protein: 28, carbs: 42, fats: 6, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 11, name: 'Quinoa Stuffed Bell Peppers', description: 'Bell peppers stuffed with quinoa, black beans, corn, cheese', calories: 290, protein: 16, carbs: 45, fats: 7, dietary: 'vegetarian,gluten-free', image_url: '', available: true },
  { id: 12, name: 'Baked Cod with Vegetables', description: 'White fish, roasted broccoli, carrots, lemon butter sauce', calories: 350, protein: 38, carbs: 25, fats: 10, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 13, name: 'Veggie Sushi Bowl', description: 'Brown rice, cucumber, avocado, edamame, pickled ginger', calories: 400, protein: 12, carbs: 68, fats: 8, dietary: 'vegan,vegetarian', image_url: '', available: true },
  { id: 14, name: 'Chicken Caesar Salad', description: 'Grilled chicken, romaine lettuce, parmesan, caesar dressing', calories: 460, protein: 42, carbs: 12, fats: 24, dietary: 'high-protein', image_url: '', available: true },
  { id: 15, name: 'Black Bean Burger', description: 'Plant-based patty, whole grain bun, avocado, tomato, lettuce', calories: 380, protein: 20, carbs: 48, fats: 12, dietary: 'vegan,vegetarian', image_url: '', available: true },
  { id: 16, name: 'Egg White Omelette', description: 'Egg whites, spinach, mushrooms, tomatoes, whole grain toast', calories: 280, protein: 24, carbs: 32, fats: 6, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 17, name: 'Lentil Curry Bowl', description: 'Red lentils, coconut milk, basmati rice, naan bread', calories: 520, protein: 22, carbs: 78, fats: 14, dietary: 'vegan,vegetarian', image_url: '', available: true },
  { id: 18, name: 'Tuna Poke Bowl', description: 'Fresh tuna, brown rice, seaweed, avocado, sesame seeds', calories: 440, protein: 35, carbs: 48, fats: 12, dietary: 'high-protein,gluten-free', image_url: '', available: true },
  { id: 19, name: 'Zucchini Noodles with Pesto', description: 'Spiralized zucchini, basil pesto, cherry tomatoes, parmesan', calories: 310, protein: 14, carbs: 18, fats: 22, dietary: 'vegetarian,gluten-free', image_url: '', available: true },
  { id: 20, name: 'Chicken & Brown Rice Bowl', description: 'Teriyaki chicken, brown rice, steamed broccoli, carrots', calories: 480, protein: 40, carbs: 58, fats: 10, dietary: 'high-protein', image_url: '', available: true }
];

function fetchMeals({min,max,diet}={}) {
  // Static data mode - will be replaced with API call later
  let meals = [...staticMeals];
  
  // Apply filters
  if (min) meals = meals.filter(m => m.calories >= parseInt(min));
  if (max) meals = meals.filter(m => m.calories <= parseInt(max));
  if (diet) {
    const dietLower = diet.toLowerCase();
    meals = meals.filter(m => m.dietary && m.dietary.toLowerCase().includes(dietLower));
  }
  
  return meals;
}

function renderPaymentPage(meal_id, qty=1) {
  const meal = staticMeals.find(m => m.id === parseInt(meal_id));
  if (!meal) return;
  
  // Ensure Plate tab is active
  plateTab.classList.add('active');
  trackerTab.classList.remove('active');
  
  const totalPrice = (meal.calories * 0.1).toFixed(2); // Simple pricing: ₹0.10 per calorie
  const subtotal = (parseFloat(totalPrice) * qty).toFixed(2);
  const tax = (parseFloat(subtotal) * 0.08).toFixed(2);
  const total = (parseFloat(subtotal) + parseFloat(tax)).toFixed(2);
  
  app.innerHTML = `
    <div class="payment-container">
      <div class="payment-header">
        <h2>Complete Your Order</h2>
        <button onclick="renderPlate()" class="back-btn">← Back to Menu</button>
      </div>
      
      <div class="payment-meal-info">
        <h3>${meal.name}</h3>
        <p class="payment-description">${meal.description}</p>
        <div class="payment-nutrition">
          <span>${meal.calories} kcal</span>
          <span>P: ${meal.protein}g | C: ${meal.carbs}g | F: ${meal.fats}g</span>
        </div>
        <div class="payment-quantity">
          <label>Quantity: <input type="number" id="payment-qty" value="${qty}" min="1" max="10" /></label>
        </div>
      </div>
      
      <div class="payment-details">
        <h3>Delivery Address</h3>
        <form id="payment-form" class="payment-form">
          <div class="form-group">
            <label>Full Address <span class="required">*</span></label>
            <textarea id="delivery-address" placeholder="House/Flat No., Street, Area, City, State, Pincode" rows="3" required></textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>City <span class="required">*</span></label>
              <input type="text" id="delivery-city" placeholder="City" required />
            </div>
            <div class="form-group">
              <label>Pincode <span class="required">*</span></label>
              <input type="text" id="delivery-pincode" placeholder="Pincode" maxlength="6" required />
            </div>
          </div>
          <div class="form-group">
            <label>State <span class="required">*</span></label>
            <input type="text" id="delivery-state" placeholder="State" required />
          </div>
        </form>
      </div>
      
      <div class="payment-method-section">
        <h3>Payment Method</h3>
        <div class="payment-method-options">
          <label class="payment-method-option">
            <input type="radio" name="payment-method" value="cod" id="payment-cod" />
            <div class="payment-method-content">
              <div class="payment-method-icon">💵</div>
              <div>
                <div class="payment-method-name">Cash on Delivery (COD)</div>
                <div class="payment-method-desc">Pay when your order arrives</div>
              </div>
            </div>
          </label>
          
          <label class="payment-method-option">
            <input type="radio" name="payment-method" value="upi" id="payment-upi" />
            <div class="payment-method-content">
              <div class="payment-method-icon">📱</div>
              <div>
                <div class="payment-method-name">UPI</div>
                <div class="payment-method-desc">Pay using UPI ID</div>
              </div>
            </div>
          </label>
          
          <label class="payment-method-option">
            <input type="radio" name="payment-method" value="card" id="payment-card" />
            <div class="payment-method-content">
              <div class="payment-method-icon">💳</div>
              <div>
                <div class="payment-method-name">Debit/Credit Card</div>
                <div class="payment-method-desc">Pay securely with card</div>
              </div>
            </div>
          </label>
        </div>
        
        <div id="payment-method-details" class="payment-method-details"></div>
      </div>
      
      <div class="payment-summary">
        <div class="summary-row">
          <span>Subtotal:</span>
          <span>₹${subtotal}</span>
        </div>
        <div class="summary-row">
          <span>Tax (8%):</span>
          <span>₹${tax}</span>
        </div>
        <div class="summary-row total">
          <span>Total:</span>
          <span>₹${total}</span>
        </div>
      </div>
      
      <div class="payment-actions">
        <button onclick="renderPlate()" class="cancel-btn">Cancel</button>
        <button onclick="processPayment(${meal_id})" class="pay-btn">Pay ₹${total}</button>
      </div>
      <div id="payment-msg" class="auth-msg"></div>
    </div>
  `;
  
  // Payment method selection handler
  const paymentMethods = document.querySelectorAll('input[name="payment-method"]');
  const methodDetails = document.getElementById('payment-method-details');
  const payBtn = document.querySelector('.pay-btn');
  
  paymentMethods.forEach(method => {
    method.addEventListener('change', function() {
      // Update visual state for all options
      paymentMethods.forEach(m => {
        const option = m.closest('.payment-method-option');
        if (m.checked) {
          option.classList.add('selected');
        } else {
          option.classList.remove('selected');
        }
      });
      updatePaymentMethodDetails(this.value, total, methodDetails, payBtn);
    });
  });
  
  // Format pincode (only numbers)
  document.getElementById('delivery-pincode').addEventListener('input', function(e) {
    e.target.value = e.target.value.replace(/\D/g, '');
  });
  
  // Update quantity
  document.getElementById('payment-qty').addEventListener('change', function() {
    const newQty = parseInt(this.value) || 1;
    renderPaymentPage(meal_id, newQty);
  });
}

function updatePaymentMethodDetails(method, total, detailsContainer, payBtn) {
  if (method === 'card') {
    detailsContainer.innerHTML = `
      <div class="payment-form" style="margin-top: 1rem;">
        <div class="form-group">
          <label>Card Number <span class="required">*</span></label>
          <input type="text" id="card-number" placeholder="1234 5678 9012 3456" maxlength="19" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Expiry Date <span class="required">*</span></label>
            <input type="text" id="card-expiry" placeholder="MM/YY" maxlength="5" required />
          </div>
          <div class="form-group">
            <label>CVV <span class="required">*</span></label>
            <input type="text" id="card-cvv" placeholder="123" maxlength="3" required />
          </div>
        </div>
        <div class="form-group">
          <label>Cardholder Name <span class="required">*</span></label>
          <input type="text" id="card-name" placeholder="John Doe" required />
        </div>
      </div>
    `;
    
    // Format card number
    setTimeout(() => {
      const cardNumber = document.getElementById('card-number');
      if (cardNumber) {
        cardNumber.addEventListener('input', function(e) {
          let value = e.target.value.replace(/\s/g, '');
          let formatted = value.match(/.{1,4}/g)?.join(' ') || value;
          e.target.value = formatted;
        });
      }
      
      // Format expiry date
      const cardExpiry = document.getElementById('card-expiry');
      if (cardExpiry) {
        cardExpiry.addEventListener('input', function(e) {
          let value = e.target.value.replace(/\D/g, '');
          if (value.length >= 2) {
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
          }
          e.target.value = value;
        });
      }
      
      // Only numbers for CVV
      const cardCvv = document.getElementById('card-cvv');
      if (cardCvv) {
        cardCvv.addEventListener('input', function(e) {
          e.target.value = e.target.value.replace(/\D/g, '');
        });
      }
    }, 100);
    
    payBtn.textContent = `Pay ₹${total}`;
  } else if (method === 'upi') {
    detailsContainer.innerHTML = `
      <div class="payment-form" style="margin-top: 1rem;">
        <div class="form-group">
          <label>UPI ID <span class="required">*</span></label>
          <input type="text" id="upi-id" placeholder="yourname@paytm or yourname@phonepe" required />
          <small style="color: #666; font-size: 0.85rem; margin-top: 0.25rem; display: block;">Enter your UPI ID (e.g., name@paytm, name@phonepe, name@ybl)</small>
        </div>
      </div>
    `;
    payBtn.textContent = `Pay ₹${total}`;
  } else if (method === 'cod') {
    detailsContainer.innerHTML = `
      <div style="margin-top: 1rem; padding: 1rem; background: #fff3cd; border-radius: 8px; border: 1px solid #ffc107;">
        <p style="margin: 0; color: #856404; font-size: 0.9rem;">
          <strong>Note:</strong> You will pay ₹${total} when your order is delivered. 
          Please keep exact change ready.
        </p>
      </div>
    `;
    payBtn.textContent = `Place Order (Pay ₹${total} on Delivery)`;
  } else {
    detailsContainer.innerHTML = '';
    payBtn.textContent = `Pay ₹${total}`;
  }
}

function processPayment(meal_id) {
  const user = getCurrentUser();
  if (!user) {
    alert('Please login to complete payment');
    renderAuth();
    return;
  }
  
  const msg = document.getElementById('payment-msg');
  msg.textContent = '';
  
  // Validate address (mandatory for all payment methods)
  const deliveryAddress = document.getElementById('delivery-address').value.trim();
  const deliveryCity = document.getElementById('delivery-city').value.trim();
  const deliveryPincode = document.getElementById('delivery-pincode').value.trim();
  const deliveryState = document.getElementById('delivery-state').value.trim();
  
  if (!deliveryAddress || !deliveryCity || !deliveryPincode || !deliveryState) {
    msg.textContent = 'Please fill in all address fields';
    msg.style.color = '#f44336';
    return;
  }
  
  if (deliveryPincode.length !== 6) {
    msg.textContent = 'Please enter a valid 6-digit pincode';
    msg.style.color = '#f44336';
    return;
  }
  
  // Get selected payment method
  const selectedMethod = document.querySelector('input[name="payment-method"]:checked');
  if (!selectedMethod) {
    msg.textContent = 'Please select a payment method';
    msg.style.color = '#f44336';
    return;
  }
  
  const paymentMethod = selectedMethod.value;
  const qty = parseInt(document.getElementById('payment-qty').value) || 1;
  
  // Validate payment method specific fields
  if (paymentMethod === 'card') {
    const cardNumber = document.getElementById('card-number')?.value.replace(/\s/g, '') || '';
    const cardExpiry = document.getElementById('card-expiry')?.value || '';
    const cardCVV = document.getElementById('card-cvv')?.value || '';
    const cardName = document.getElementById('card-name')?.value.trim() || '';
    
    if (cardNumber.length < 16 || cardExpiry.length < 5 || cardCVV.length < 3 || !cardName) {
      msg.textContent = 'Please fill in all card details';
      msg.style.color = '#f44336';
      return;
    }
  } else if (paymentMethod === 'upi') {
    const upiId = document.getElementById('upi-id')?.value.trim() || '';
    if (!upiId || !upiId.includes('@')) {
      msg.textContent = 'Please enter a valid UPI ID (e.g., name@paytm)';
      msg.style.color = '#f44336';
      return;
    }
  }
  // COD doesn't need additional validation
  
  // Build full address
  const fullAddress = `${deliveryAddress}, ${deliveryCity}, ${deliveryState} - ${deliveryPincode}`;
  
  // Simulate payment processing
  msg.textContent = paymentMethod === 'cod' 
    ? 'Placing order...' 
    : 'Processing payment...';
  msg.style.color = '#2e7d32';
  
  setTimeout(() => {
    completeOrder(meal_id, qty, paymentMethod, fullAddress);
    const successMsg = paymentMethod === 'cod' 
      ? 'Order placed successfully! You will pay on delivery.'
      : 'Payment successful! Order confirmed.';
    msg.textContent = successMsg;
    msg.style.color = '#2e7d32';
    setTimeout(() => {
      renderTracker();
      trackerTab.click();
    }, 1500);
  }, 1500);
}

function completeOrder(meal_id, qty=1, paymentMethod='card', address='') {
  const user = getCurrentUser();
  if (!user) return false;
  
  // Find the meal
  const meal = staticMeals.find(m => m.id === parseInt(meal_id));
  if (!meal) return false;
  
  // Update today's log with meal nutrition
  const log = getTodayLog(user.id);
  log.calories_consumed = (log.calories_consumed || 0) + (meal.calories * qty);
  log.protein = (log.protein || 0) + (meal.protein * qty);
  log.carbs = (log.carbs || 0) + (meal.carbs * qty);
  log.fats = (log.fats || 0) + (meal.fats * qty);
  
  saveTodayLog(user.id, log);
  
  // Calculate price
  const price = (meal.calories * 0.1 * qty).toFixed(2);
  
  // Determine order status based on payment method
  const status = paymentMethod === 'cod' ? 'pending' : 'paid';
  
  // Save order history with payment info and address
  const orders = JSON.parse(localStorage.getItem('fitplate_orders') || '[]');
  orders.push({
    user_id: user.id,
    meal_id: meal.id,
    meal_name: meal.name,
    quantity: qty,
    price: price,
    payment_method: paymentMethod,
    address: address,
    order_date: new Date().toISOString(),
    status: status
  });
  localStorage.setItem('fitplate_orders', JSON.stringify(orders));
  
  return true;
}

function orderMeal(meal_id, qty=1) {
  const user = getCurrentUser();
  if (!user) {
    alert('Please login to order meals');
    renderAuth();
    return false;
  }
  
  // Show payment page instead of directly ordering
  renderPaymentPage(meal_id, qty);
  return true;
}

function renderProfileForm(profile, onDone) {
  app.innerHTML = `
    <div class="profile-setup">
      <h2>Complete Your Profile</h2>
      <p class="profile-subtitle">Help us personalize your nutrition journey</p>
      <form id='profile-form' class='auth-form'>
        <label>
          <span>Full Name</span>
          <input type='text' name='name' value='${profile?.name||''}' placeholder="Your name" />
        </label>
        <label>
          <span>Height (cm)</span>
          <input type='number' name='height_cm' value='${profile?.height_cm||''}' required min='80' max='300' placeholder="e.g., 175"/>
        </label>
        <label>
          <span>Weight (kg)</span>
          <input type='number' name='weight_kg' value='${profile?.weight_kg||''}' required min='25' max='400' placeholder="e.g., 70"/>
        </label>
        <label>
          <span>Daily Calorie Goal</span>
          <input type='number' name='goal_calories' value='${profile?.goal_calories||''}' required min='800' max='12000' placeholder="e.g., 2000"/>
        </label>
        <button type='submit'>Save & Continue</button>
        <div class='auth-msg' id='profile-msg'></div>
      </form>
    </div>
  `;
  document.getElementById('profile-form').onsubmit = function(e){
    e.preventDefault();
    const fd = new FormData(this);
    const data = Object.fromEntries(fd.entries());
    const msg = document.getElementById('profile-msg');
    
    // Convert strings to numbers
    data.height_cm = parseInt(data.height_cm);
    data.weight_kg = parseInt(data.weight_kg);
    data.goal_calories = parseInt(data.goal_calories);
    
    try {
      updateProfile(data);
      msg.textContent = 'Profile saved!';
      msg.style.color = '#2e7d32';
      setTimeout(() => onDone(), 500);
    } catch (err) {
      msg.textContent = 'Update failed.';
      msg.style.color = '#f44336';
    }
  }
}

function renderDashboard(profile, log) {
  const remaining = (profile.goal_calories||0)-(log.calories_consumed||0);
  const progress = profile.goal_calories ? Math.min(100, Math.max(0, (log.calories_consumed / profile.goal_calories) * 100)) : 0;
  const remainingColor = remaining < 0 ? '#f44336' : remaining < 200 ? '#ff9800' : '#2e7d32';
  
  // Get today's orders
  const todayOrders = getTodayOrders(profile.id);
  const ordersHTML = todayOrders.length > 0 ? `
    <div class="orders-section">
      <h3 class="orders-title">Today's Orders</h3>
      <div class="orders-list">
        ${todayOrders.map(order => {
          const meal = staticMeals.find(m => m.id === order.meal_id);
          const orderTime = new Date(order.order_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
          return `
            <div class="order-item">
              <div class="order-info">
                <div class="order-meal-name">${order.meal_name}</div>
                <div class="order-meta">
                  <span class="order-time">${orderTime}</span>
                  <span class="order-calories">${meal ? meal.calories : 0} kcal</span>
                </div>
              </div>
              <div class="order-status">✓ Paid</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';
  
  app.innerHTML = `
    <div class="dashboard-header">
      <div>
        <h2>Welcome to NutriFit, ${profile.name||'User'}!</h2>
        <p class="dashboard-date">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>
      <button onclick="logout()" class="logout-btn">Logout</button>
    </div>
    
    <div class='statboard'>
      <div class='stat main' style="border-left: 4px solid ${remainingColor};">
        <div class='stat-label'>Calories Remaining</div>
        <div class='stat-val' style="color: ${remainingColor};">${remaining}</div>
      </div>
      <div class='stat'>
        <div class='stat-label'>Calories Consumed</div>
        <div class='stat-val'>${log.calories_consumed||0}</div>
      </div>
      <div class='stat'>
        <div class='stat-label'>Daily Goal</div>
        <div class='stat-val'>${profile.goal_calories||0}</div>
      </div>
      <div class='stat macros'>
        <div><span class="macro-label">P</span> ${log.protein||0}g</div>
        <div><span class="macro-label">C</span> ${log.carbs||0}g</div>
        <div><span class="macro-label">F</span> ${log.fats||0}g</div>
      </div>
      <div class='stat'>
        <div class='stat-label'>Water</div>
        <div class='stat-val'>${log.water_ml||0}ml</div>
      </div>
    </div>
    
    <div class="progress-bar-container">
      <div class="progress-label">Daily Progress</div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progress}%; background: ${progress >= 100 ? '#f44336' : progress >= 80 ? '#ff9800' : '#2e7d32'}"></div>
      </div>
      <div class="progress-text">${Math.round(progress)}% of goal</div>
    </div>
    
    ${ordersHTML}
    
    <form id='log-form' class='log-form'>
      <h3 class="log-form-title">Add Food Entry</h3>
      <div class='log-form-row'>
        <input type='number' name='calories_consumed' min='0' max='10000' placeholder='Calories' />
        <input type='number' name='protein' min='0' max='400' placeholder='Protein (g)' />
        <input type='number' name='carbs' min='0' max='600' placeholder='Carbs (g)' />
        <input type='number' name='fats' min='0' max='300' placeholder='Fats (g)' />
        <input type='number' name='water_ml' min='0' max='10000' placeholder='Water (ml)' />
        <input type='text' name='activity' placeholder='Activity (optional)' />
      </div>
      <button type='submit'>Update Log</button>
      <div id='log-msg' class='auth-msg'></div>
    </form>
  `;
  
  document.getElementById('log-form').onsubmit = function(e){
    e.preventDefault();
    const fd = new FormData(this);
    const logData = {...log};
    
    // Add new values to existing
    const newCalories = parseInt(fd.get('calories_consumed')) || 0;
    const newProtein = parseInt(fd.get('protein')) || 0;
    const newCarbs = parseInt(fd.get('carbs')) || 0;
    const newFats = parseInt(fd.get('fats')) || 0;
    const newWater = parseInt(fd.get('water_ml')) || 0;
    const activity = fd.get('activity') || log.activity;
    
    logData.calories_consumed = (log.calories_consumed || 0) + newCalories;
    logData.protein = (log.protein || 0) + newProtein;
    logData.carbs = (log.carbs || 0) + newCarbs;
    logData.fats = (log.fats || 0) + newFats;
    logData.water_ml = (log.water_ml || 0) + newWater;
    logData.activity = activity;
    
    const msg = document.getElementById('log-msg');
    try {
      updateTodayLog(logData);
      msg.textContent = 'Log updated successfully!';
      msg.style.color = '#2e7d32';
      document.getElementById('log-form').reset();
      setTimeout(()=>renderTracker(), 800);
    } catch (err) {
      msg.textContent = 'Failed to update log.';
      msg.style.color = '#f44336';
    }
  }
}

function renderTracker() {
  const profile = fetchProfile();
  if (!profile) {
    renderAuth();
    return;
  }
  
  if (!profile.height_cm || !profile.weight_kg || !profile.goal_calories) {
    renderProfileForm(profile, renderTracker);
    return;
  }
  
  const log = fetchTodayLog();
  renderDashboard(profile, log);
}

function renderPlate(options={}) {
  // Ensure Plate tab is active
  plateTab.classList.add('active');
  trackerTab.classList.remove('active');
  
  // Get user info for recommendations
  const prof = fetchProfile();
  const log = prof ? fetchTodayLog() : null;
  const remaining = prof && log ? (prof.goal_calories||0)-(log.calories_consumed||0) : 0;
  
  const meals = fetchMeals(options);
  
  // Recommend meals closest below remaining
  let recs = [];
  if (remaining > 0 && prof) {
    recs = meals.filter(m => m.calories <= remaining);
    recs.sort((a,b) => Math.abs(b.calories-remaining) - Math.abs(a.calories-remaining));
    recs = recs.slice(-2).reverse();
  }
  
  const loginPrompt = !prof ? `
    <div class="login-prompt">
      <p>Please <a href="#" onclick="event.preventDefault(); document.getElementById('nav-tracker').click();">login</a> to see personalized recommendations and order meals.</p>
    </div>
  ` : '';
  
  app.innerHTML = `
    <div class="plate-header">
      <h2>Plate: Healthy Meal Market</h2>
      ${prof ? `<p class="plate-subtitle">Your remaining calories: <strong>${remaining}</strong></p>` : ''}
    </div>
    ${loginPrompt}
    <div class='plate-filters'>
      <form id='mealFilter' class='meal-filter-form'>
        <input type='number' name='min' placeholder='Min calories' class='plate-filter-input'/>
        <input type='number' name='max' placeholder='Max calories' class='plate-filter-input'/>
        <select name='diet' class='plate-filter-input'>
          <option value=''>All Diets</option>
          <option value='high-protein'>High-Protein</option>
          <option value='vegan'>Vegan</option>
          <option value='vegetarian'>Vegetarian</option>
          <option value='gluten-free'>Gluten-Free</option>
        </select>
        <button type='submit'>Filter</button>
      </form>
    </div>
    ${recs.length ? `<div class='recommended'><h3>🌟 Recommended for You</h3>
      <div class='meal-list'>
        ${recs.map(mealItemHTML).join('')}
      </div></div>` : ''}
    <div class='plate-all'>
      <h3>${recs.length ? 'All Meals' : 'Menu'}</h3>
      <div class='meal-list'>
        ${meals.length ? meals.map(mealItemHTML).join('') : `<div class='empty-state'>No meals found. Try different filters.</div>`}
      </div>
    </div>
  `;
  
  document.getElementById('mealFilter').onsubmit = function(e){
    e.preventDefault();
    const fd = new FormData(this);
    const vals = Object.fromEntries(fd.entries());
    renderPlate(vals);
  };
  
  // Handle order buttons
  for(const btn of document.querySelectorAll('.order-btn')){
    btn.onclick = function(){
      if (!prof) {
        alert('Please login to order meals');
        document.getElementById('nav-tracker').click();
        return;
      }
      
      const id = this.getAttribute('data-id');
      // Order button opens payment page
      renderPaymentPage(parseInt(id), 1);
    };
  }
}

function mealItemHTML(meal){
  const tags = meal.dietary ? meal.dietary.split(',').map(t => `<span class="diet-tag">${t.trim()}</span>`).join('') : '';
  return `<div class='meal-card'>
    <div class='meal-name'>${meal.name}</div>
    <div class='meal-description'>${meal.description || ''}</div>
    <div class='meal-macros'>
      <span class='calories-badge'>${meal.calories} kcal</span>
      <span>P: ${meal.protein}g | C: ${meal.carbs}g | F: ${meal.fats}g</span>
    </div>
    ${tags ? `<div class='meal-tags'>${tags}</div>` : ''}
    <div class='meal-actions'><button class='order-btn' data-id='${meal.id}'>Order & Log</button></div>
  </div>`;
}

// Main startup logic
function checkAuth() {
  const userId = localStorage.getItem('fitplate_user_id');
  if(!userId) renderAuth();
  else renderTracker();
}

// Update nav
trackerTab.onclick = function () {
  trackerTab.classList.add('active');
  plateTab.classList.remove('active');
  checkAuth();
};
plateTab.onclick = function () {
  plateTab.classList.add('active');
  trackerTab.classList.remove('active');
  renderPlate();
};

checkAuth();

