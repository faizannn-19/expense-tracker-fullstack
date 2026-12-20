const API_URL = "http://localhost:3000";
const token = sessionStorage.getItem("token");

const headers = {
  Authorization: `Bearer ${token}`,
};

let expenses = [];
let selectedPeriod = "daily";

const reportContent = document.getElementById("reportContent");
const premiumNotice = document.getElementById("premiumNotice");
const downloadBtn = document.getElementById("downloadBtn");

async function initializeReport() {
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_URL}/purchase/status`, { headers });

    if (response.status === 401) {
      window.location.href = "login.html";
      return;
    }

    if (!response.ok) {
      throw new Error("Premium verification failed");
    }

    const data = await response.json();

    if (data.isPremiumUser !== true) {
      premiumNotice.hidden = false;
      return;
    }

    const expenseResponse = await fetch(`${API_URL}/expense/all`, { headers });

    if (!expenseResponse.ok) {
      throw new Error("Unable to load expenses");
    }

    const result = await expenseResponse.json();

    expenses = Array.isArray(result) ? result : result.expenses;

    if (!Array.isArray(expenses)) {
      throw new Error("Unexpected expense response");
    }

    reportContent.hidden = false;
    downloadBtn.disabled = false;

    renderReport();
  } catch (error) {
    console.error(error);
    premiumNotice.hidden = false;
    premiumNotice.textContent = "Unable to load reports.";
  }
}

function filterExpenses() {
  const now = new Date();
  const start = new Date(now);

  start.setHours(0, 0, 0, 0);

  if (selectedPeriod === "weekly") {
    start.setDate(start.getDate() - 6);
  }

  if (selectedPeriod === "monthly") {
    start.setDate(1);
  }

  if (selectedPeriod === "all") {
    return expenses;
  }

  return expenses.filter((expense) => {
    const date = new Date(expense.createdAt);
    return date >= start && date <= now;
  });
}

function formatMoney(amount) {
  return Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });
}

function renderReport() {
  const filtered = filterExpenses();

  const total = filtered.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0,
  );

  document.getElementById("totalExpenses").textContent = formatMoney(total);

  document.getElementById("transactionCount").textContent = filtered.length;

  const titles = {
    daily: "Daily Report",
    weekly: "Weekly Report",
    monthly: "Monthly Report",
    all: "All Time Report",
  };

  document.getElementById("reportTitle").textContent = titles[selectedPeriod];

  const table = document.getElementById("reportTable");

  table.replaceChildren();

  filtered.forEach((expense) => {
    const row = document.createElement("tr");

    const values = [
      new Date(expense.createdAt).toLocaleDateString("en-IN"),
      expense.description,
      expense.category,
      "—",
      formatMoney(expense.amount),
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });

  document.getElementById("emptyMessage").hidden = filtered.length !== 0;
}

document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    button.classList.add("active");
    selectedPeriod = button.dataset.period;

    renderReport();
  });
});

downloadBtn.addEventListener("click", () => {
  alert("Report download will be available in the next update.");
});

initializeReport();
