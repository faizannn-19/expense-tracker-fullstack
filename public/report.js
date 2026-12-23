const API_URL = "";
const token = sessionStorage.getItem("token");

const headers = {
  Authorization: `Bearer ${token}`,
};

let expenses = [];
let selectedPeriod = "daily";

const reportContent = document.getElementById("reportContent");
const premiumNotice = document.getElementById("premiumNotice");
const downloadBtn = document.getElementById("downloadBtn");
const downloadResult = document.getElementById("downloadResult");
const reportHistory = document.getElementById("reportHistory");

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
    await loadReportHistory();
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

// Save CSV directly to the user's device
async function saveReport(response) {
  if (response.status === 401) {
    sessionStorage.removeItem("token");
    window.location.href = "login.html";
    throw new Error("Please log in again");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Download failed");
  }

  const blob = await response.blob();

  const disposition = response.headers.get("Content-Disposition");

  const match = disposition?.match(/filename="([^"]+)"/);

  const fileName = match ? match[1] : "expense-report.csv";

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Generate and download a new report
downloadBtn.addEventListener("click", async () => {
  downloadBtn.disabled = true;
  downloadBtn.textContent = "Generating Report...";

  try {
    const response = await fetch(`${API_URL}/report/download`, {
      method: "POST",
      headers,
    });

    await saveReport(response);

    downloadResult.textContent = "Report download started!";

    await loadReportHistory();
  } catch (error) {
    downloadResult.textContent = error.message;
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.textContent = "↓ Download Report";
  }
});

// Load previous reports
async function loadReportHistory() {
  try {
    const response = await fetch(`${API_URL}/report/history`, {
      headers,
    });

    if (!response.ok) {
      throw new Error("Unable to load report history");
    }

    const reports = await response.json();

    reportHistory.replaceChildren();

    if (reports.length === 0) {
      reportHistory.textContent = "No reports downloaded yet.";
      return;
    }

    reports.forEach((report) => {
      const item = document.createElement("div");
      item.className = "history-item";

      const info = document.createElement("div");

      const name = document.createElement("h3");
      name.textContent = report.fileName;

      const date = document.createElement("p");
      date.textContent = new Date(report.createdAt).toLocaleString("en-IN");

      info.append(name, date);

      const button = document.createElement("button");
      button.textContent = "↓ Download";
      button.className = "history-download-btn";

      button.addEventListener("click", () => {
        downloadOldReport(report.id);
      });

      item.append(info, button);
      reportHistory.appendChild(item);
    });
  } catch (error) {
    reportHistory.textContent = error.message;
  }
}

// Download a previously stored local report
async function downloadOldReport(id) {
  try {
    const response = await fetch(`${API_URL}/report/download/${id}`, {
      headers,
    });

    await saveReport(response);
  } catch (error) {
    alert(error.message);
  }
}

initializeReport();
