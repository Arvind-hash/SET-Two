
let currentUser = null;
let exchangeRates = null;
let currentDisplayCurrency = null; 


const ADMIN_EMAIL = "arvind@.com";
const ADMIN_PASSWORD = "1114";

document.addEventListener("DOMContentLoaded", () => {
  loadUserFromStorage();
  updateAuthUI();
  checkAdminNav();
  initModal();
  if (window.location.pathname.includes("dashboard.html")) initDashboard();
  if (window.location.pathname.includes("admin.html")) initAdminPage();
  const contactForm = document.getElementById("contactForm");
  if (contactForm) contactForm.onsubmit = handleContactSubmit;
});


function initModal() {
  const modal = document.getElementById("authModal");
  const closeBtn = document.querySelector(".close");
  if (closeBtn) closeBtn.onclick = () => (modal.style.display = "none");
  window.onclick = (e) => {
    if (e.target === modal) modal.style.display = "none";
  };
  document
    .getElementById("loginBtn")
    ?.addEventListener("click", () => showAuthModal("login"));
  document
    .getElementById("signupBtn")
    ?.addEventListener("click", () => showAuthModal("signup"));
  document
    .getElementById("submitLogin")
    ?.addEventListener("click", handleLogin);
  document
    .getElementById("submitSignup")
    ?.addEventListener("click", handleSignup);
  document
    .getElementById("switchToSignup")
    ?.addEventListener("click", () => toggleAuthForm("signup"));
  document
    .getElementById("switchToLogin")
    ?.addEventListener("click", () => toggleAuthForm("login"));
}

function showAuthModal(type) {
  const modal = document.getElementById("authModal");
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  loginForm.style.display = type === "login" ? "flex" : "none";
  signupForm.style.display = type === "signup" ? "flex" : "none";
  modal.style.display = "block";
}

function toggleAuthForm(form) {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  loginForm.style.display = form === "login" ? "flex" : "none";
  signupForm.style.display = form === "signup" ? "flex" : "none";
}

function handleLogin() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  if (!email || !password) return showError("Fill all fields");
  // Admin login
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    currentUser = {
      id: "admin",
      email: ADMIN_EMAIL,
      name: "Admin",
      isAdmin: true,
    };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    updateAuthUI();
    document.getElementById("authModal").style.display = "none";
    showSuccess("Admin logged in");
    window.location.href = "admin.html";
    return;
  }
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const user = users.find((u) => u.email === email && u.password === password);
  if (user) {
    currentUser = { ...user, isAdmin: false };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    updateAuthUI();
    document.getElementById("authModal").style.display = "none";
    showSuccess("Login success");
    window.location.href = "dashboard.html";
  } else showError("Invalid credentials");
}

function handleSignup() {
  const name = document.getElementById("signupName").value;
  const email = document.getElementById("signupEmail").value;
  const password = document.getElementById("signupPassword").value;
  const address = document.getElementById("signupAddress").value;
  const city = document.getElementById("signupCity").value;
  const state = document.getElementById("signupState").value;
  const country = document.getElementById("signupCountry").value;
  const currency = document.getElementById("signupCurrency").value;
  const budget = parseFloat(document.getElementById("signupBudget").value);
  if (
    !name ||
    !email ||
    !password ||
    !city ||
    !state ||
    !country ||
    !currency ||
    isNaN(budget)
  ) {
    return showError("All fields required");
  }
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  if (users.find((u) => u.email === email)) return showError("Email exists");
  const newUser = {
    id: Date.now().toString(),
    name,
    email,
    password,
    address,
    city,
    state,
    country,
    preferredCurrency: currency,
    budget: budget,
    registeredAt: new Date().toISOString(),
    expenses: [], 
  };
  users.push(newUser);
  localStorage.setItem("users", JSON.stringify(users));
  
  localStorage.setItem(`budget_${newUser.id}`, budget.toString());
  localStorage.setItem(`expenses_${newUser.id}`, "[]");
  currentUser = { ...newUser, isAdmin: false };
  localStorage.setItem("currentUser", JSON.stringify(currentUser));
  updateAuthUI();
  document.getElementById("authModal").style.display = "none";
  showSuccess("Account created!");
  window.location.href = "dashboard.html";
}

function logout() {
  currentUser = null;
  localStorage.removeItem("currentUser");
  updateAuthUI();
  window.location.href = "index.html";
}

function loadUserFromStorage() {
  const stored = localStorage.getItem("currentUser");
  if (stored) currentUser = JSON.parse(stored);
  else currentUser = null;
}

function updateAuthUI() {
  const authBtns = document.querySelector(".auth-buttons");
  const userInfo = document.getElementById("userInfo");
  const userEmailSpan = document.getElementById("userEmail");
  if (currentUser) {
    if (authBtns) authBtns.style.display = "none";
    if (userInfo) userInfo.style.display = "flex";
    if (userEmailSpan) userEmailSpan.textContent = currentUser.email;
    const logoutBtns = document.querySelectorAll("#logoutBtnNav, #logoutBtn");
    logoutBtns.forEach((btn) => btn?.addEventListener("click", logout));
  } else {
    if (authBtns) authBtns.style.display = "flex";
    if (userInfo) userInfo.style.display = "none";
  }
}

function checkAdminNav() {
  const adminLink = document.getElementById("adminNavLink");
  if (
    adminLink &&
    currentUser &&
    (currentUser.email === ADMIN_EMAIL || currentUser.isAdmin)
  )
    adminLink.style.display = "block";
  else if (adminLink) adminLink.style.display = "none";
}


async function fetchExchangeRates() {
  if (exchangeRates) return exchangeRates;
  try {
    const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
    const data = await res.json();
    exchangeRates = data.rates;
    return exchangeRates;
  } catch {
    exchangeRates = {
      USD: 1,
      EUR: 0.92,
      GBP: 0.79,
      INR: 83.5,
      JPY: 150.2,
      CAD: 1.36,
      AUD: 1.52,
    };
    return exchangeRates;
  }
}


async function convertFromUSD(amountUSD, targetCurrency) {
  const rates = await fetchExchangeRates();
  return amountUSD * (rates[targetCurrency] || 1);
}


async function convertToUSD(amount, fromCurrency) {
  const rates = await fetchExchangeRates();
  return amount / (rates[fromCurrency] || 1);
}


let expenseChart = null;
let currentExpenses = [];

async function initDashboard() {
  if (!currentUser || currentUser.isAdmin) {
    window.location.href = "index.html";
    return;
  }
  document.getElementById("userNameDisplay").innerText = currentUser.name;
  document.getElementById("userCurrencyDisplay").innerText =
    currentUser.preferredCurrency;
  document.getElementById("budgetCurrencySymbol").innerText =
    currentUser.preferredCurrency;
  document.getElementById("expensesCurrencySymbol").innerText =
    currentUser.preferredCurrency;
  document.getElementById("balanceCurrencySymbol").innerText =
    currentUser.preferredCurrency;
  currentDisplayCurrency = currentUser.preferredCurrency;
  document.getElementById("dashboardCurrencySelect").value =
    currentDisplayCurrency;

  await loadDashboardData();
  setupEventListeners();
}

async function loadDashboardData() {
  const budgetUSD =
    parseFloat(localStorage.getItem(`budget_${currentUser.id}`)) || 0;
  const expensesUSD = JSON.parse(
    localStorage.getItem(`expenses_${currentUser.id}`) || "[]",
  );
  currentExpenses = expensesUSD;
  const totalExpensesUSD = expensesUSD.reduce((s, e) => s + e.amount, 0);
  const balanceUSD = budgetUSD - totalExpensesUSD;

  const budgetCurr = await convertFromUSD(budgetUSD, currentDisplayCurrency);
  const expensesCurr = await convertFromUSD(
    totalExpensesUSD,
    currentDisplayCurrency,
  );
  const balanceCurr = await convertFromUSD(balanceUSD, currentDisplayCurrency);

  document.getElementById("budgetAmount").innerText = budgetCurr.toFixed(2);
  document.getElementById("totalExpenses").innerText = expensesCurr.toFixed(2);
  document.getElementById("balanceAmount").innerText = balanceCurr.toFixed(2);
  renderExpenseTable(expensesUSD);
  updateChart(expensesUSD);
}

async function setBudget(amountInUserCurrency) {
  const amountUSD = await convertToUSD(
    amountInUserCurrency,
    currentUser.preferredCurrency,
  );
  if (amountUSD <= 0) return showError("Budget must be >0");
  localStorage.setItem(`budget_${currentUser.id}`, amountUSD.toString());
  // Also update user's stored budget in preferred currency for display elsewhere
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const userIndex = users.findIndex((u) => u.id === currentUser.id);
  if (userIndex !== -1) users[userIndex].budget = amountInUserCurrency;
  localStorage.setItem("users", JSON.stringify(users));
  await loadDashboardData();
  return true;
}

async function addExpense(desc, amountInUserCurrency, category) {
  if (!desc || amountInUserCurrency <= 0 || !category)
    return showError("Fill all fields");
  const amountUSD = await convertToUSD(
    amountInUserCurrency,
    currentUser.preferredCurrency,
  );
  const expenses = JSON.parse(
    localStorage.getItem(`expenses_${currentUser.id}`) || "[]",
  );
  const newExpense = {
    id: Date.now().toString(),
    description: desc,
    amount: amountUSD,
    category,
    date: new Date().toISOString(),
  };
  expenses.push(newExpense);
  localStorage.setItem(`expenses_${currentUser.id}`, JSON.stringify(expenses));
  await loadDashboardData();
  showSuccess("Expense added");
  const budgetUSD = parseFloat(
    localStorage.getItem(`budget_${currentUser.id}`) || 0,
  );
  const totalUSD = expenses.reduce((s, e) => s + e.amount, 0);
  if (totalUSD > budgetUSD) showError("⚠️ Budget exceeded!");
  else if (totalUSD > budgetUSD * 0.8) showError("⚠️ 80% used");
}

async function updateExpense(id, desc, amountInUserCurrency, category) {
  const amountUSD = await convertToUSD(
    amountInUserCurrency,
    currentUser.preferredCurrency,
  );
  let expenses = JSON.parse(
    localStorage.getItem(`expenses_${currentUser.id}`) || "[]",
  );
  const idx = expenses.findIndex((e) => e.id === id);
  if (idx !== -1) {
    expenses[idx] = {
      ...expenses[idx],
      description: desc,
      amount: amountUSD,
      category,
    };
    localStorage.setItem(
      `expenses_${currentUser.id}`,
      JSON.stringify(expenses),
    );
    await loadDashboardData();
    showSuccess("Updated");
  }
}

function deleteExpense(id) {
  let expenses = JSON.parse(
    localStorage.getItem(`expenses_${currentUser.id}`) || "[]",
  );
  expenses = expenses.filter((e) => e.id !== id);
  localStorage.setItem(`expenses_${currentUser.id}`, JSON.stringify(expenses));
  loadDashboardData();
  showSuccess("Deleted");
}

async function renderExpenseTable(expensesUSD) {
  const container = document.getElementById("expenseTable");
  if (!container) return;
  if (expensesUSD.length === 0) {
    container.innerHTML = '<div class="empty-state">No expenses</div>';
    return;
  }
  let html =
    '<div class="expense-row expense-header"><span>Description</span><span>Amount</span><span>Category</span><span>Actions</span></div>';
  for (const exp of expensesUSD) {
    const amountCurr = await convertFromUSD(exp.amount, currentDisplayCurrency);
    html += `<div class="expense-row">
      <span>${escapeHtml(exp.description)}</span>
      <span>${amountCurr.toFixed(2)} ${currentDisplayCurrency}</span>
      <span>${exp.category}</span>
      <span><button class="btn-edit" data-id="${exp.id}">Edit</button><button class="btn-delete" data-id="${exp.id}">Delete</button></span>
    </div>`;
  }
  container.innerHTML = html;
  document
    .querySelectorAll(".btn-edit")
    .forEach((btn) => (btn.onclick = () => editExpense(btn.dataset.id)));
  document
    .querySelectorAll(".btn-delete")
    .forEach((btn) => (btn.onclick = () => deleteExpense(btn.dataset.id)));
}

async function editExpense(id) {
  const expenses = JSON.parse(
    localStorage.getItem(`expenses_${currentUser.id}`) || "[]",
  );
  const exp = expenses.find((e) => e.id === id);
  if (exp) {
    const amountCurr = await convertFromUSD(
      exp.amount,
      currentUser.preferredCurrency,
    );
    document.getElementById("expenseDesc").value = exp.description;
    document.getElementById("expenseAmount").value = amountCurr;
    document.getElementById("expenseCategory").value = exp.category;
    const addBtn = document.getElementById("addExpenseBtn");
    const updateBtn = document.getElementById("updateExpenseBtn");
    addBtn.style.display = "none";
    updateBtn.style.display = "block";
    updateBtn.onclick = () => {
      updateExpense(
        id,
        document.getElementById("expenseDesc").value,
        parseFloat(document.getElementById("expenseAmount").value),
        document.getElementById("expenseCategory").value,
      );
      addBtn.style.display = "block";
      updateBtn.style.display = "none";
      document.getElementById("expenseDesc").value = "";
      document.getElementById("expenseAmount").value = "";
    };
  }
}

function updateChart(expensesUSD) {
  const ctx = document.getElementById("expenseChart");
  if (!ctx) return;
  const catTotals = {};
  expensesUSD.forEach((exp) => {
    catTotals[exp.category] = (catTotals[exp.category] || 0) + exp.amount;
  });
  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  if (expenseChart) expenseChart.destroy();
  expenseChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: [
            "#667eea",
            "#f56565",
            "#48bb78",
            "#ed8936",
            "#4299e1",
            "#9f7aea",
          ],
        },
      ],
    },
    options: { responsive: true },
  });
}

function setupEventListeners() {
  document.getElementById("setBudgetBtn").onclick = async () => {
    const val = parseFloat(document.getElementById("budgetInput").value);
    if (await setBudget(val)) document.getElementById("budgetInput").value = "";
  };
  document.getElementById("addExpenseBtn").onclick = async () => {
    await addExpense(
      document.getElementById("expenseDesc").value,
      parseFloat(document.getElementById("expenseAmount").value),
      document.getElementById("expenseCategory").value,
    );
    document.getElementById("expenseDesc").value = "";
    document.getElementById("expenseAmount").value = "";
  };
  document.getElementById("applyCurrencyBtn").onclick = async () => {
    currentDisplayCurrency = document.getElementById(
      "dashboardCurrencySelect",
    ).value;
    await loadDashboardData();
    showSuccess(`Now showing in ${currentDisplayCurrency}`);
  };
}

// ========== ADMIN PAGE ==========
async function initAdminPage() {
  if (!currentUser || currentUser.email !== ADMIN_EMAIL) {
    window.location.href = "index.html";
    return;
  }
  const users = JSON.parse(localStorage.getItem("users") || "[]");
  document.getElementById("totalUsers").innerText = users.length;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600000);
  const newUsers = users.filter(
    (u) => new Date(u.registeredAt) > thirtyDaysAgo,
  ).length;
  document.getElementById("newUsersMonth").innerText = newUsers;
  const tbody = document.getElementById("userTableBody");
  tbody.innerHTML = "";
  for (const user of users) {
    const budgetStored = parseFloat(
      localStorage.getItem(`budget_${user.id}`) || 0,
    );
    const budgetInUserCurr = await convertFromUSD(
      budgetStored,
      user.preferredCurrency,
    );
    const row = `<tr>
      <td>${escapeHtml(user.name)}</td><td>${escapeHtml(user.email)}</td><td>${escapeHtml(user.city)}</td>
      <td>${escapeHtml(user.state)}</td><td>${escapeHtml(user.country)}</td><td>${user.preferredCurrency}</td>
      <td>${budgetInUserCurr.toFixed(2)} ${user.preferredCurrency}</td>
      <td>${new Date(user.registeredAt).toLocaleDateString()}</td>
      <td><button class="delete-user-btn" data-id="${user.id}">Delete</button></td>
    </tr>`;
    tbody.insertAdjacentHTML("beforeend", row);
  }
  document
    .querySelectorAll(".delete-user-btn")
    .forEach((btn) => (btn.onclick = () => deleteUser(btn.dataset.id)));
}

function deleteUser(id) {
  if (confirm("Delete user? All data lost.")) {
    let users = JSON.parse(localStorage.getItem("users") || "[]");
    users = users.filter((u) => u.id !== id);
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.removeItem(`budget_${id}`);
    localStorage.removeItem(`expenses_${id}`);
    initAdminPage();
    showSuccess("User deleted");
  }
}


function showError(msg) {
  const d = document.getElementById("errorMessage");
  if (d) {
    d.querySelector("p").innerText = msg;
    d.style.display = "block";
    setTimeout(() => (d.style.display = "none"), 3000);
  } else alert(msg);
}
function showSuccess(msg) {
  const d = document.createElement("div");
  d.className = "success-toast";
  d.innerText = msg;
  d.style.cssText =
    "position:fixed;bottom:20px;right:20px;background:#48bb78;color:white;padding:1rem 2rem;border-radius:10px;z-index:10000;";
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3000);
}
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}
function handleContactSubmit(e) {
  e.preventDefault();
  alert("Demo: Message saved locally.");
  e.target.reset();
}
function goBack() {
  if (document.referrer && document.referrer.indexOf(window.location.hostname) !== -1) {
    window.history.back();
  } else {
    window.location.href = 'index.html';
  }
}
async function updateChart(expensesUSD, targetCurrency = null) {
  const ctx = document.getElementById('expenseChart');
  if (!ctx) return;
  
  // Use the current display currency if not specified
  const currency = targetCurrency || currentDisplayCurrency || currentUser?.preferredCurrency || 'USD';
  
  // Convert all expenses to target currency
  const convertedExpenses = [];
  for (const exp of expensesUSD) {
    const convertedAmount = await convertFromUSD(exp.amount, currency);
    convertedExpenses.push({ ...exp, amount: convertedAmount });
  }
  
  // Aggregate by category
  const categoryTotals = {};
  convertedExpenses.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
  });
  
  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  const total = data.reduce((a, b) => a + b, 0);
  
  if (expenseChart) expenseChart.destroy();
  
  expenseChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: ['#667eea', '#f56565', '#48bb78', '#ed8936', '#4299e1', '#9f7aea', '#fbbf24'],
        borderWidth: 2,
        borderColor: 'white'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.raw;
              const percentage = ((value / total) * 100).toFixed(1);
              return `${context.label}: ${currency} ${value.toFixed(2)} (${percentage}%)`;
            }
          }
        },
        legend: {
          position: 'bottom',
          labels: {
            generateLabels: function(chart) {
              const original = Chart.defaults.plugins.legend.labels.generateLabels(chart);
              original.forEach(label => {
                const dataset = chart.data.datasets[0];
                const value = dataset.data[label.index];
                const percentage = ((value / total) * 100).toFixed(1);
                label.text = `${label.text} (${percentage}%)`;
              });
              return original;
            }
          }
        }
      }
    }
  });
}
async function updateChart(expensesUSD, targetCurrency = null) {
  const ctx = document.getElementById('expenseChart');
  if (!ctx) return;

  // Use current display currency or user's preferred currency
  const currency = targetCurrency || currentDisplayCurrency || currentUser?.preferredCurrency || 'USD';

  // Convert all expenses to the target currency
  const convertedExpenses = [];
  for (const exp of expensesUSD) {
    const convertedAmount = await convertFromUSD(exp.amount, currency);
    convertedExpenses.push({ ...exp, amount: convertedAmount });
  }

  // Aggregate by category
  const categoryTotals = {};
  convertedExpenses.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
  });

  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  const total = data.reduce((a, b) => a + b, 0);

  if (expenseChart) expenseChart.destroy();

  expenseChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: ['#667eea', '#f56565', '#48bb78', '#ed8936', '#4299e1', '#9f7aea', '#fbbf24'],
        borderWidth: 2,
        borderColor: 'white'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.raw;
              const percentage = ((value / total) * 100).toFixed(1);
              return `${context.label}: ${currency} ${value.toFixed(2)} (${percentage}%)`;
            }
          }
        },
        legend: {
          position: 'bottom',
          labels: {
            generateLabels: function(chart) {
              const original = Chart.defaults.plugins.legend.labels.generateLabels(chart);
              original.forEach(label => {
                const dataset = chart.data.datasets[0];
                const value = dataset.data[label.index];
                const percentage = ((value / total) * 100).toFixed(1);
                label.text = `${label.text} (${percentage}%)`;
              });
              return original;
            }
          }
        }
      }
    }
  });
}
function goBack() {
  if (document.referrer && document.referrer.indexOf(window.location.hostname) !== -1) {
    window.history.back();
  } else {
    window.location.href = 'index.html';
  }
}
// Currency symbol mapping
const currencySymbols = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
  CNY: '¥'
};


