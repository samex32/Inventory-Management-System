// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCl4LOOyAhOkzWs0c31g9YCof52kXnsOjk",
  authDomain: "pharmatrack-49b47.firebaseapp.com",
  projectId: "pharmatrack-49b47",
  storageBucket: "pharmatrack-49b47.firebasestorage.app",
  messagingSenderId: "1006790863036",
  appId: "1:1006790863036:web:76583db6ecb38ba1a408b9",
  measurementId: "G-ERHQG5P3LW",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// --- 2. FIREBASE IMPORTS ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit,
  getDocs,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- 3. STATE MANAGEMENT ---
let currentUser = null;
let userProfile = null;
let inventoryItems = [];
let historyLogs = [];
let currentStockMode = "transfer";
let selectedItemForStock = null;

// --- 4. INITIALIZATION ---
function init() {
  if (!firebaseConfig) {
    document.getElementById("setup-screen").classList.remove("hidden");
    return;
  }

  // Initialize Firebase
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  // Initialize Icons
  lucide.createIcons();

  // Check Auth State
  onAuthStateChanged(auth, (user) => {
    if (user) {
      currentUser = user;
      // Note: In a real app, we'd fetch profile from DB here.
      // For now, we rely on the login form to set userProfile locally or session storage.
      const savedProfile = sessionStorage.getItem("pharmaUser");
      if (savedProfile) {
        userProfile = JSON.parse(savedProfile);
        showApp();
        setupRealtimeListeners();
      } else {
        document.getElementById("login-screen").classList.remove("hidden");
      }
    } else {
      document.getElementById("login-screen").classList.remove("hidden");
      document.getElementById("app-layout").classList.add("hidden");
    }
  });
}

// --- 5. DATA LISTENERS ---
function setupRealtimeListeners() {
  // Inventory Listener
  const itemsRef = collection(db, "pharmacy_data", "inventory"); // Simplified path for standalone
  onSnapshot(itemsRef, (snapshot) => {
    inventoryItems = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    renderDashboard();
    renderInventory();
    updateNotificationBadge();
  });

  // History Listener
  const historyRef = query(
    collection(db, "pharmacy_data", "history"),
    orderBy("timestamp", "desc"),
    limit(100)
  );
  onSnapshot(historyRef, (snapshot) => {
    historyLogs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    renderHistory();
  });
}

// --- 6. RENDER FUNCTIONS ---

function renderDashboard() {
  // Calc Stats
  const totalProducts = inventoryItems.length;
  const lowStockCount = inventoryItems.filter(
    (i) => i.stock.warehouse + i.stock.store <= i.minLevel
  ).length;
  const totalValue = inventoryItems.reduce(
    (acc, i) => acc + (i.stock.warehouse + i.stock.store) * i.price,
    0
  );

  document.getElementById("stat-total-products").innerText = totalProducts;
  document.getElementById("stat-low-stock").innerText = lowStockCount;
  document.getElementById(
    "stat-value"
  ).innerText = `₦${totalValue.toLocaleString()}`;

  // Render Critical Stock Table
  const criticalItems = inventoryItems.filter(
    (i) => i.stock.warehouse + i.stock.store <= i.minLevel
  );
  const tbody = document.getElementById("dashboard-table-body");
  tbody.innerHTML = criticalItems.length
    ? criticalItems
        .map(
          (item) => `
        <tr class="hover:bg-slate-50 border-b border-slate-100">
            <td class="px-6 py-4 text-slate-800 font-medium">${item.name}</td>
            <td class="px-6 py-4 text-center text-red-600 font-bold">${
              item.stock.warehouse + item.stock.store
            }</td>
            <td class="px-6 py-4 text-center"><span class="bg-red-100 text-red-700 text-xs px-2 py-1 rounded">Low Stock</span></td>
        </tr>
    `
        )
        .join("")
    : `<tr><td colspan="3" class="p-6 text-center text-slate-400">All stock levels healthy</td></tr>`;
}

function renderInventory() {
  const searchTerm = document
    .getElementById("inventory-search")
    .value.toLowerCase();
  const filtered = inventoryItems.filter(
    (i) =>
      i.name.toLowerCase().includes(searchTerm) ||
      i.sku.toLowerCase().includes(searchTerm)
  );

  const tbody = document.getElementById("inventory-table-body");
  tbody.innerHTML = filtered
    .map(
      (item) => `
        <tr class="hover:bg-slate-50 border-b border-slate-100">
            <td class="px-6 py-4">
                <div class="font-medium text-slate-900">${item.name}</div>
                <div class="text-xs text-slate-500">SKU: ${item.sku}</div>
            </td>
            <td class="px-6 py-4"><span class="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">${
              item.category
            }</span></td>
            <td class="px-6 py-4 text-center text-blue-600 font-medium bg-blue-50/20">${
              item.stock.warehouse
            }</td>
            <td class="px-6 py-4 text-center text-amber-600 font-medium bg-amber-50/20">${
              item.stock.store
            }</td>
            <td class="px-6 py-4 text-right">₦${item.price.toFixed(2)}</td>
            <td class="px-6 py-4 text-center">
                <button onclick="openStockModal('${
                  item.id
                }')" class="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Manage"><i data-lucide="clipboard-list" class="w-4 h-4"></i></button>
                <button onclick="deleteItem('${
                  item.id
                }')" class="p-2 text-red-500 hover:bg-red-50 rounded" title="Delete"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </td>
        </tr>
    `
    )
    .join("");
  lucide.createIcons(); // Refresh icons for new elements
}

function renderHistory() {
  const searchTerm = document
    .getElementById("history-search")
    .value.toLowerCase();
  const filtered = historyLogs.filter(
    (l) =>
      l.itemName.toLowerCase().includes(searchTerm) ||
      l.user.toLowerCase().includes(searchTerm)
  );

  const tbody = document.getElementById("history-table-body");
  tbody.innerHTML = filtered
    .map((log) => {
      let badgeColor = "bg-slate-100 text-slate-600";
      if (log.action === "INBOUND") badgeColor = "bg-green-100 text-green-700";
      if (log.action === "OUTBOUND") badgeColor = "bg-red-100 text-red-700";
      if (log.action === "TRANSFER") badgeColor = "bg-blue-100 text-blue-700";

      const date = log.timestamp?.toDate
        ? log.timestamp.toDate().toLocaleString()
        : "Just now";

      return `
        <tr class="hover:bg-slate-50 border-b border-slate-100">
            <td class="px-6 py-4 text-xs text-slate-500">${date}</td>
            <td class="px-6 py-4"><span class="px-2 py-1 rounded text-[10px] font-bold ${badgeColor}">${
        log.action
      }</span></td>
            <td class="px-6 py-4">
                <div class="font-medium text-slate-800">${log.itemName}</div>
                <div class="text-xs text-slate-500">${log.details}</div>
            </td>
            <td class="px-6 py-4 text-right font-mono">${
              log.quantity || "-"
            }</td>
            <td class="px-6 py-4 text-xs text-slate-500">${log.user}</td>
        </tr>
    `;
    })
    .join("");
}

// --- 7. UI ACTIONS & LOGIC ---

// Global scope functions for HTML onclick
window.switchView = (viewName) => {
  document
    .querySelectorAll(".view-section")
    .forEach((el) => el.classList.add("hidden"));
  document.getElementById(`view-${viewName}`).classList.remove("hidden");

  // Update Sidebar Active State
  document
    .querySelectorAll(".nav-btn")
    .forEach((el) =>
      el.classList.remove("active", "bg-emerald-600", "text-white")
    );
  const btn = document.getElementById(`nav-${viewName}`);
  btn.classList.add("active");

  // Update Title
  document.getElementById("page-title").innerText =
    viewName.charAt(0).toUpperCase() + viewName.slice(1);

  // Refresh specific views
  if (viewName === "inventory") renderInventory();
  if (viewName === "history") renderHistory();
};

window.openModal = (modalId) => {
  document.getElementById(modalId).classList.remove("hidden");
};

window.closeModal = (modalId) => {
  document.getElementById(modalId).classList.add("hidden");
};

window.openStockModal = (itemId) => {
  selectedItemForStock = inventoryItems.find((i) => i.id === itemId);
  if (!selectedItemForStock) return;

  document.getElementById("stock-modal-item-name").innerText =
    selectedItemForStock.name;
  document.getElementById("stock-item-id").value = itemId;
  window.setStockMode("transfer"); // Default
  openModal("stock-modal");
};

window.setStockMode = (mode) => {
  currentStockMode = mode;

  // Update Tabs UI
  ["transfer", "inbound", "outbound"].forEach((m) => {
    const btn = document.getElementById(`tab-${m}`);
    if (m === mode) {
      btn.className =
        "flex-1 py-3 text-sm font-medium text-emerald-600 border-b-2 border-emerald-600 bg-emerald-50/50";
      if (mode === "inbound")
        btn.className = btn.className.replace("emerald", "blue");
      if (mode === "outbound")
        btn.className = btn.className.replace("emerald", "red");
    } else {
      btn.className =
        "flex-1 py-3 text-sm font-medium text-slate-500 hover:text-slate-700";
    }
  });

  // Update Form Inputs
  const container = document.getElementById("stock-inputs-container");
  let html = "";

  if (mode === "transfer") {
    html = `<div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Source (From)</label>
            <select name="from" class="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                <option value="warehouse">Main Warehouse</option>
                <option value="store">Retail Store</option>
            </select>
        </div>`;
  } else if (mode === "inbound") {
    html = `<div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Target Location</label>
            <select name="location" class="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                <option value="warehouse">Main Warehouse</option>
                <option value="store">Retail Store</option>
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Reason</label>
            <select name="reason" class="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                <option value="supplier">Supplier Shipment</option>
                <option value="return">Customer Return</option>
            </select>
        </div>`;
  } else if (mode === "outbound") {
    html = `<div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Source Location</label>
            <select name="location" class="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                <option value="store">Retail Store</option>
                <option value="warehouse">Main Warehouse</option>
            </select>
        </div>
        <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Reason</label>
            <select name="reason" class="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-red-500">
                <option value="sale">Sale / Dispensed</option>
                <option value="expiry">Expired / Spoiled</option>
                <option value="damage">Damaged</option>
            </select>
        </div>`;
  }
  container.innerHTML = html;
};

// --- 8. FORM SUBMISSION HANDLERS ---

// Login
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("login-username").value;
  const role = document.getElementById("login-role").value;
  const pass = document.getElementById("login-password").value;

  if (!name || !pass) return;

  // In a real app with Firebase Auth Email/Pass, we would use signInWithEmailAndPassword
  // Here we simulate it using the User collection pattern as requested before
  try {
    const usersRef = collection(db, "pharmacy_users");
    const q = query(usersRef, where("username", "==", name));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const userData = snapshot.docs[0].data();
      if (userData.password === pass) {
        loginSuccess(userData.username, userData.role);
      } else {
        showToast("error", "Incorrect password");
      }
    } else {
      // Register new
      await addDoc(usersRef, {
        username: name,
        password: pass,
        role: role,
        createdAt: serverTimestamp(),
      });
      loginSuccess(name, role);
      showToast("success", "Account created");
    }
  } catch (err) {
    console.error(err);
    showToast("error", "Login Error. Check Console.");
  }
});

function loginSuccess(name, role) {
  userProfile = { name, role };
  sessionStorage.setItem("pharmaUser", JSON.stringify(userProfile));
  signInAnonymously(auth); // Keep firebase connection alive
}

function showApp() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-layout").classList.remove("hidden");
  document.getElementById("user-name-display").innerText = userProfile.name;
  document.getElementById("user-role-display").innerText = userProfile.role;
  document.getElementById("user-avatar").innerText = userProfile.name
    .charAt(0)
    .toUpperCase();
  switchView("dashboard");
}

window.logout = () => {
  sessionStorage.removeItem("pharmaUser");
  window.location.reload();
};

// Add Item
document
  .getElementById("add-item-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const item = {
      name: fd.get("name"),
      sku: fd.get("sku"),
      category: fd.get("category"),
      price: parseFloat(fd.get("price")),
      minLevel: parseInt(fd.get("minLevel")),
      stock: {
        warehouse: parseInt(fd.get("warehouseQty")) || 0,
        store: parseInt(fd.get("storeQty")) || 0,
      },
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, "pharmacy_data", "inventory"), item);
      await logAction(
        "CREATE",
        item.name,
        `Initial: ${item.stock.warehouse + item.stock.store}`
      );
      closeModal("add-modal");
      showToast("success", "Item Added");
      e.target.reset();
    } catch (err) {
      console.error(err);
    }
  });

// Stock Operation
document.getElementById("stock-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const amount = parseInt(fd.get("amount"));

  if (amount <= 0) return;

  let newStock = { ...selectedItemForStock.stock };
  let actionType = "";
  let details = "";

  if (currentStockMode === "transfer") {
    const from = fd.get("from");
    const to = from === "warehouse" ? "store" : "warehouse";
    if (newStock[from] < amount) {
      showToast("error", "Insufficient stock");
      return;
    }
    newStock[from] -= amount;
    newStock[to] += amount;
    actionType = "TRANSFER";
    details = `From ${from} to ${to}`;
  } else if (currentStockMode === "inbound") {
    const loc = fd.get("location");
    newStock[loc] += amount;
    actionType = "INBOUND";
    details = `${fd.get("reason")} to ${loc}`;
  } else {
    const loc = fd.get("location");
    if (newStock[loc] < amount) {
      showToast("error", "Insufficient stock");
      return;
    }
    newStock[loc] -= amount;
    actionType = "OUTBOUND";
    details = `${fd.get("reason")} from ${loc}`;
  }

  try {
    await updateDoc(
      doc(db, "pharmacy_data", "inventory", selectedItemForStock.id),
      { stock: newStock, lastUpdated: serverTimestamp() }
    );
    await logAction(actionType, selectedItemForStock.name, details, amount);
    closeModal("stock-modal");
    showToast("success", "Stock Updated");
    e.target.reset();
  } catch (err) {
    console.error(err);
  }
});

async function logAction(action, name, details, qty = 0) {
  await addDoc(collection(db, "pharmacy_data", "history"), {
    action,
    itemName: name,
    details,
    quantity: qty,
    user: userProfile.name,
    timestamp: serverTimestamp(),
  });
}

window.deleteItem = async (id) => {
  if (!confirm("Delete this item?")) return;
  await deleteDoc(doc(db, "pharmacy_data", "inventory", id));
  showToast("success", "Item Deleted");
};

function updateNotificationBadge() {
  const lowStockCount = inventoryItems.filter(
    (i) => i.stock.warehouse + i.stock.store <= i.minLevel
  ).length;
  const badge = document.getElementById("notification-badge");
  if (lowStockCount > 0) {
    badge.innerText = lowStockCount;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function showToast(type, msg) {
  const el = document.getElementById("notification");
  const icon = document.getElementById("notif-icon");
  const text = document.getElementById("notif-message");

  el.className = `fixed bottom-6 right-6 px-6 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 transition-all duration-300 z-50 ${
    type === "success" ? "bg-emerald-600" : "bg-red-500"
  }`;
  // Simple icon setting logic could go here
  text.innerText = msg;

  el.classList.remove("translate-y-20", "opacity-0");
  setTimeout(() => {
    el.classList.add("translate-y-20", "opacity-0");
  }, 3000);
}

// Search Listeners
document
  .getElementById("inventory-search")
  .addEventListener("input", renderInventory);
document
  .getElementById("history-search")
  .addEventListener("input", renderHistory);

// Start
init();
