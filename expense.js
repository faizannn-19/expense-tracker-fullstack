const API_URL = "http://localhost:3000/expense";
const PURCHASE_URL = "http://localhost:3000/purchase";
const LEADERBOARD_URL = "http://localhost:3000/leaderboard/show";

const token = sessionStorage.getItem("token");

const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("expenseList");
const premiumBtn = document.getElementById("premiumBtn");
const premiumBanner = document.getElementById("premiumBanner");
const leaderboardBtn = document.getElementById("leaderboardBtn");
const leaderboardPanel = document.getElementById("leaderboardPanel");
const leaderboardList = document.getElementById("leaderboardList");
let currentPage = 1;
let totalPages = 1;
const allowedPageSizes = [5, 10, 20, 30, 40];

let pageSize = Number(localStorage.getItem("expensesPerPage"));

if (!allowedPageSizes.includes(pageSize)) {
  pageSize = 10;
}

document.getElementById("pageSize").value = pageSize;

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
  const note = document.getElementById("note").value.trim();

  try {
    const response = await fetch(`${API_URL}/add`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        amount,
        description,
        category,
        note,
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

      if (!leaderboardPanel.hidden) {
        await loadLeaderboard();
      }
    } else {
      alert(data.message);
    }
  } catch (error) {
    console.error(error);
    alert("Unable to add expense");
  }
});

// Fetch expenses
async function loadExpenses(page = currentPage) {
  try {
    const response = await fetch(
      `${API_URL}/paginated?page=${page}&limit=${pageSize}`,
      {
        headers,
      },
    );

    if (response.status === 401) {
      sessionStorage.removeItem("token");
      window.location.href = "login.html";
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load expenses");
    }

    const data = await response.json();

    totalPages = Math.max(1, data.totalPages);

    if (page > totalPages) {
      return loadExpenses(totalPages);
    }

    currentPage = data.currentPage;

    displayExpenses(data.expenses);
    updatePagination(data.totalExpenses);

    // Keep dashboard statistics based on all expenses
    const statsResponse = await fetch(`${API_URL}/all`, { headers });

    if (statsResponse.ok) {
      const result = await statsResponse.json();

      updateStatistics(Array.isArray(result) ? result : result.expenses);
    }
  } catch (error) {
    console.error(error);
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
    if (expense.note) {
      const noteText = document.createElement("p");
      noteText.className = "expense-note";
      noteText.textContent = `📝 ${expense.note}`;
      info.appendChild(noteText);
    }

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

      if (!leaderboardPanel.hidden) {
        await loadLeaderboard();
      }
    } else {
      alert("Failed to delete expense");
    }
  } catch (error) {
    console.error(error);
    alert("Unable to delete expense");
  }
}

// PREMIUM MEMBERSHIP

// Display premium membership
function showPremium() {
  premiumBtn.textContent = "👑 Premium Member";
  premiumBtn.disabled = true;
  premiumBanner.hidden = false;
  document.getElementById("reportBtn").hidden = false;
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
    } else {
      premiumBtn.textContent = "👑 Buy Premium Membership";
      premiumBtn.disabled = false;
      premiumBanner.hidden = true;
      leaderboardPanel.hidden = true;
    }
  } catch (error) {
    console.error("Premium status error:", error);
  }
}

// Buy premium membership
premiumBtn.addEventListener("click", async () => {
  premiumBtn.disabled = true;

  try {
    if (typeof Cashfree !== "function") {
      throw new Error("Cashfree SDK not loaded");
    }

    const cashfree = Cashfree({
      mode: "sandbox",
    });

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

// LEADERBOARD

leaderboardBtn.addEventListener("click", loadLeaderboard);

// Fetch and display leaderboard
async function loadLeaderboard() {
  try {
    const response = await fetch(LEADERBOARD_URL, {
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    const users = await response.json();

    if (!response.ok) {
      alert(users.message);
      return;
    }

    leaderboardPanel.hidden = false;
    leaderboardList.replaceChildren();

    if (users.length === 0) {
      leaderboardList.textContent = "No users found.";
      return;
    }

    const maxExpense = Number(users[0]?.totalExpense) || 1;

    users.forEach((user, index) => {
      const item = document.createElement("div");
      item.className = "leaderboard-item";

      const rank = document.createElement("span");
      rank.className = "leaderboard-rank";
      rank.textContent = ["🥇", "🥈", "🥉"][index] || index + 1;

      const info = document.createElement("div");
      info.className = "leaderboard-info";

      const name = document.createElement("strong");
      name.textContent = user.name;

      const track = document.createElement("div");
      track.className = "progress-track";

      const fill = document.createElement("div");
      fill.className = "progress-fill";

      fill.style.width = `${(Number(user.totalExpense) / maxExpense) * 100}%`;

      track.appendChild(fill);
      info.append(name, track);

      const amount = document.createElement("span");
      amount.className = "leaderboard-amount";
      amount.textContent = formatMoney(user.totalExpense);

      item.append(rank, info, amount);
      leaderboardList.appendChild(item);
    });
  } catch (error) {
    console.error(error);
    alert("Unable to load leaderboard");
  }
}

// Initialize dashboard
if (token) {
  loadExpenses();
  checkPremiumStatus();
}
// AI-powered expense categorisation
const descriptionInput = document.getElementById("description");
const categoryInput = document.getElementById("category");
const aiStatus = document.getElementById("aiStatus");

descriptionInput.addEventListener("blur", async () => {
  const description = descriptionInput.value.trim();

  if (description.length < 3) return;

  aiStatus.textContent = "🧠 AI is analysing your expense...";
  aiStatus.style.color = "#7c3aed";

  try {
    const response = await fetch(`${API_URL}/suggest-category`, {
      method: "POST",
      headers,
      body: JSON.stringify({ description }),
    });

    if (response.status === 401) {
      logout();
      return;
    }

    if (!response.ok) {
      throw new Error("AI categorisation failed");
    }

    const data = await response.json();

    if (descriptionInput.value.trim() !== description) {
      aiStatus.textContent = "✨ Enter your expense description";
      return;
    }

    categoryInput.value = data.category;

    aiStatus.textContent = `✨ AI suggested: ${data.category}`;
    aiStatus.style.color = "#16a34a";
  } catch (error) {
    console.error("AI Error:", error);

    aiStatus.textContent = "AI unavailable. Select category manually.";
    aiStatus.style.color = "#dc2626";
  }
});
const insightsBtn = document.getElementById("insightsBtn");
const insightsResult = document.getElementById("insightsResult");

insightsBtn.addEventListener("click", async () => {
  insightsBtn.disabled = true;
  insightsBtn.textContent = "Analysing...";

  insightsResult.textContent =
    "🧠 Gemini AI is analysing your spending patterns...";

  try {
    const response = await fetch(`${API_URL}/ai-insights`, {
      method: "GET",
      headers,
    });

    if (response.status === 401) {
      logout();
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to generate insights");
    }

    const data = await response.json();

    insightsResult.textContent = data.insights;
  } catch (error) {
    console.error(error);

    insightsResult.textContent =
      "Unable to generate insights. Please try again.";
  } finally {
    insightsBtn.disabled = false;
    insightsBtn.textContent = "Generate Insights";
  }
});
document.getElementById("reportBtn").addEventListener("click", () => {
  window.location.href = "report.html";
});
function updatePagination(totalExpenses) {
  const start = totalExpenses === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const end = Math.min(currentPage * pageSize, totalExpenses);

  document.getElementById("paginationInfo").textContent =
    `Showing ${start}–${end} of ${totalExpenses} expenses`;

  document.getElementById("pageIndicator").textContent =
    `Page ${currentPage} of ${totalPages}`;

  document.getElementById("firstPageBtn").disabled = currentPage === 1;

  document.getElementById("prevPageBtn").disabled = currentPage === 1;

  document.getElementById("nextPageBtn").disabled = currentPage >= totalPages;

  document.getElementById("lastPageBtn").disabled = currentPage >= totalPages;
}

document
  .getElementById("firstPageBtn")
  .addEventListener("click", () => loadExpenses(1));

document.getElementById("prevPageBtn").addEventListener("click", () => {
  if (currentPage > 1) {
    loadExpenses(currentPage - 1);
  }
});

document.getElementById("nextPageBtn").addEventListener("click", () => {
  if (currentPage < totalPages) {
    loadExpenses(currentPage + 1);
  }
});

document
  .getElementById("lastPageBtn")
  .addEventListener("click", () => loadExpenses(totalPages));

document.getElementById("pageSize").addEventListener("change", (event) => {
  pageSize = Number(event.target.value);

  localStorage.setItem("expensesPerPage", pageSize);

  currentPage = 1;

  loadExpenses(1);
});
