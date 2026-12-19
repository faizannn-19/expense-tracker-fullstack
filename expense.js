const API_URL = "http://localhost:3000/expense";
const token = sessionStorage.getItem("token");

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("expenseList");

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
};

const icons = {
  Food: "🍔",
  Petrol: "⛽",
  Shopping: "🛍️",
  Travel: "✈️",
  Entertainment: "🎬",
  Bills: "🧾",
  Health: "💊",
  Education: "📚",
  Others: "💳",
};

// Check login
if (!token) {
  window.location.replace("login.html");
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", logout);

function logout() {
  sessionStorage.removeItem("token");
  window.location.replace("login.html");
}

// Format currency
function formatMoney(amount) {
  return Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });
}

// Add expense
expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const amount = document.getElementById("amount").value;
  const description = document.getElementById("description").value.trim();
  const category = document.getElementById("category").value;

  try {
    const response = await fetch(`${API_URL}/add`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        amount,
        description,
        category,
      }),
    });

    if (response.status === 401) {
      logout();
      return;
    }

    const data = await response.json();

    if (response.ok) {
      expenseForm.reset();
      await loadExpenses();
    } else {
      alert(data.message);
    }
  } catch (error) {
    console.error(error);
    alert("Unable to add expense");
  }
});

// Fetch expenses
async function loadExpenses() {
  try {
    const response = await fetch(`${API_URL}/all`, {
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    if (!response.ok) {
      throw new Error("Failed to fetch expenses");
    }

    const expenses = await response.json();

    displayExpenses(expenses);
    updateStatistics(expenses);
  } catch (error) {
    console.error(error);
    expenseList.textContent = "Unable to load expenses.";
  }
}

// Display expenses
function displayExpenses(expenses) {
  expenseList.replaceChildren();

  if (expenses.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No expenses yet. Add your first expense!";
    expenseList.appendChild(empty);
    return;
  }

  expenses.forEach((expense) => {
    const item = document.createElement("div");
    item.className = "expense-item";

    const icon = document.createElement("div");
    icon.className = "expense-icon";
    icon.textContent = icons[expense.category] || "💳";

    const info = document.createElement("div");
    info.className = "expense-info";

    const title = document.createElement("h3");
    title.textContent = expense.description;

    const details = document.createElement("p");
    details.textContent = `${expense.category} • ${new Date(expense.createdAt).toLocaleDateString("en-IN")}`;

    info.append(title, details);

    const amount = document.createElement("span");
    amount.className = "expense-amount";
    amount.textContent = formatMoney(expense.amount);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";

    deleteBtn.addEventListener("click", () => {
      deleteExpense(expense.id);
    });

    item.append(icon, info, amount, deleteBtn);
    expenseList.appendChild(item);
  });
}

// Update dashboard statistics
function updateStatistics(expenses) {
  let total = 0;
  let todayTotal = 0;

  const today = new Date().toDateString();

  expenses.forEach((expense) => {
    const amount = Number(expense.amount);

    total += amount;

    if (new Date(expense.createdAt).toDateString() === today) {
      todayTotal += amount;
    }
  });

  document.getElementById("totalExpense").textContent = formatMoney(total);

  document.getElementById("todayExpense").textContent = formatMoney(todayTotal);

  document.getElementById("transactionCount").textContent = expenses.length;
}

// Delete expense
async function deleteExpense(id) {
  if (!confirm("Are you sure you want to delete this expense?")) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/delete/${id}`, {
      method: "DELETE",
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    if (response.ok) {
      await loadExpenses();
    } else {
      alert("Failed to delete expense");
    }
  } catch (error) {
    console.error(error);
    alert("Unable to delete expense");
  }
}

// Load expenses when page opens
if (token) {
  loadExpenses();
}
const PURCHASE_URL = "http://localhost:3000/purchase";
const premiumBtn = document.getElementById("premiumBtn");

const cashfree = Cashfree({
  mode: "sandbox",
});

// Display premium membership
function showPremium() {
  premiumBtn.textContent = "👑 Premium Member";
  premiumBtn.disabled = true;
}

// Check membership status
async function checkPremiumStatus() {
  try {
    const response = await fetch(`${PURCHASE_URL}/status`, {
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to check membership");
    }

    const data = await response.json();

    if (data.isPremiumUser) {
      showPremium();
    }
  } catch (error) {
    console.error(error);
  }
}

// Buy premium membership
premiumBtn.addEventListener("click", async () => {
  premiumBtn.disabled = true;

  try {
    const response = await fetch(`${PURCHASE_URL}/premium`, {
      method: "POST",
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      alert(data.message);
      return;
    }

    await cashfree.checkout({
      paymentSessionId: data.paymentSessionId,
      redirectTarget: "_modal",
    });

    await verifyPayment(data.orderId);
  } catch (error) {
    console.error(error);
    alert("Unable to complete payment");
  } finally {
    await checkPremiumStatus();

    if (premiumBtn.textContent !== "👑 Premium Member") {
      premiumBtn.disabled = false;
    }
  }
});

// Verify transaction
async function verifyPayment(orderId) {
  const response = await fetch(`${PURCHASE_URL}/verify`, {
    method: "POST",
    headers,
    body: JSON.stringify({ orderId }),
  });

  if (response.status === 401) {
    logout();
    return;
  }

  const data = await response.json();

  if (!response.ok) {
    alert(data.message);
    return;
  }

  if (data.status === "SUCCESSFUL") {
    alert("Transaction Successful!");
    showPremium();
  } else if (data.status === "FAILED") {
    alert("TRANSACTION FAILED");
  } else {
    alert("Payment pending or not completed");
  }
}

if (token) {
  checkPremiumStatus();
}
