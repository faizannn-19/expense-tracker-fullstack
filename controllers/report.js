const Expense = require("../models/expense");
const User = require("../models/user");
const Report = require("../models/report");
const logger = require("../config/logger");

const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const REPORT_DIR = path.join(__dirname, "..", "private-reports");

// Safely format CSV values
function csvValue(value) {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

// Resolve only valid local report paths
function getReportPath(fileKey) {
  if (!/^local\/[a-f0-9-]{36}\.csv$/i.test(fileKey)) {
    return null;
  }

  return path.join(REPORT_DIR, path.basename(fileKey));
}

// Generate and download report
exports.downloadReport = async (req, res) => {
  let filePath;
  let saved = false;

  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(403).json({
        message: "Premium membership required",
      });
    }

    const expenses = await Expense.findAll({
      where: { userId: req.userId },
      order: [["createdAt", "DESC"]],
    });

    const rows = [
      ["Date", "Description", "Category", "Amount", "Note"],
      ...expenses.map((expense) => [
        new Date(expense.createdAt).toISOString(),
        expense.description,
        expense.category,
        expense.amount,
        expense.note || "",
      ]),
    ];

    const csv = rows.map((row) => row.map(csvValue).join(",")).join("\r\n");

    const fileName = `expense-report-${Date.now()}.csv`;
    const fileKey = `local/${randomUUID()}.csv`;

    await fs.mkdir(REPORT_DIR, { recursive: true });

    filePath = getReportPath(fileKey);

    await fs.writeFile(filePath, "\uFEFF" + csv, "utf8");

    await Report.create({
      fileName,
      fileKey,
      userId: req.userId,
    });

    saved = true;

    res.setHeader("Cache-Control", "no-store");

    return res.download(filePath, fileName);
  } catch (error) {
    if (filePath && !saved) {
      await fs.unlink(filePath).catch(() => {});
    }

    logger.error("Report generation failed", {
      errorType: error.name,
    });

    return res.status(500).json({
      message: "Failed to generate report",
    });
  }
};

// Retrieve available local reports
exports.getReports = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(403).json({
        message: "Premium membership required",
      });
    }

    const reports = await Report.findAll({
      where: { userId: req.userId },
      order: [["createdAt", "DESC"]],
      attributes: ["id", "fileName", "fileKey", "createdAt"],
    });

    const availableReports = [];

    for (const report of reports) {
      const filePath = getReportPath(report.fileKey);

      if (!filePath) continue;

      try {
        await fs.access(filePath);

        availableReports.push({
          id: report.id,
          fileName: report.fileName,
          createdAt: report.createdAt,
        });
      } catch {
        // Ignore unavailable reports
      }
    }

    return res.status(200).json(availableReports);
  } catch (error) {
    logger.error("Report history failed", {
      errorType: error.name,
    });

    return res.status(500).json({
      message: "Failed to fetch reports",
    });
  }
};

// Download an existing local report
exports.downloadExistingReport = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(403).json({
        message: "Premium membership required",
      });
    }

    const report = await Report.findOne({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!report) {
      return res.status(404).json({
        message: "Report not found",
      });
    }

    const filePath = getReportPath(report.fileKey);

    if (!filePath) {
      return res.status(404).json({
        message: "Old report is no longer available",
      });
    }

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        message: "Report file not found",
      });
    }

    res.setHeader("Cache-Control", "no-store");

    return res.download(filePath, report.fileName);
  } catch (error) {
    logger.error("Report download failed", {
      errorType: error.name,
    });

    return res.status(500).json({
      message: "Failed to download report",
    });
  }
};
