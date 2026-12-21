const Expense = require("../models/expense");
const User = require("../models/user");
const Report = require("../models/report");
const s3 = require("../config/s3");
const logger = require("../config/logger");
const { randomUUID } = require("crypto");

const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");

const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Safely format CSV values
function csvValue(value) {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

// Generate and upload expense report
exports.downloadReport = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(401).json({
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
    const fileKey = `reports/${req.userId}/${randomUUID()}.csv`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: fileKey,
        Body: "\uFEFF" + csv,
        ContentType: "text/csv; charset=utf-8",
        ContentDisposition: `attachment; filename="${fileName}"`,
      }),
    );

    await Report.create({
      fileName,
      fileKey,
      userId: req.userId,
    });

    const fileUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: fileKey,
      }),
      { expiresIn: 300 },
    );

    res.status(200).json({
      message: "Report generated successfully",
      fileUrl,
    });
  } catch (error) {
    logger.error("Report generation failed", {
      errorType: error.name,
    });

    res.status(500).json({
      message: "Failed to generate report",
    });
  }
};

// Retrieve previous reports
exports.getReports = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(401).json({
        message: "Premium membership required",
      });
    }

    const reports = await Report.findAll({
      where: { userId: req.userId },
      order: [["createdAt", "DESC"]],
      attributes: ["id", "fileName", "createdAt"],
    });

    res.status(200).json(reports);
  } catch (error) {
    logger.error("Report history failed", {
      errorType: error.name,
    });

    res.status(500).json({
      message: "Failed to fetch reports",
    });
  }
};

// Download an existing report
exports.downloadExistingReport = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(401).json({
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

    const fileUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: report.fileKey,
      }),
      { expiresIn: 300 },
    );

    res.status(200).json({ fileUrl });
  } catch (error) {
    logger.error("Report download failed", {
      errorType: error.name,
    });

    res.status(500).json({
      message: "Failed to download report",
    });
  }
};
