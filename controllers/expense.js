const Expense = require("../models/expense");
const User = require("../models/user");
const sequelize = require("../config/database");
const { suggestCategory, generateInsights } = require("../services/ai");
const logger = require("../config/logger");

// Add expense
exports.addExpense = async (req, res) => {
  try {
    const { amount, description, category, note } = req.body;
    if (
      note != null &&
      (typeof note !== "string" || note.trim().length > 255)
    ) {
      return res.status(400).json({
        message: "Note must be within 255 characters",
      });
    }

    if (
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0 ||
      !description?.trim() ||
      !category?.trim()
    ) {
      return res.status(400).json({
        message: "Please enter valid expense details",
      });
    }

    const expense = await sequelize.transaction(async (t) => {
      const newExpense = await Expense.create(
        {
          amount,
          description: description.trim(),
          category: category.trim(),
          note: note?.trim() || null,
          userId: req.userId,
        },
        { transaction: t },
      );

      await User.increment("totalExpense", {
        by: newExpense.amount,
        where: { id: req.userId },
        transaction: t,
      });

      return newExpense;
    });

    res.status(201).json({
      message: "Expense added successfully",
      expense,
    });
  } catch (error) {
    logger.error("Expense operation failed", {
      errorType: error.name,
    });
    res.status(500).json({
      message: "Failed to add expense",
    });
  }
};

// Get expenses
exports.getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.findAll({
      where: { userId: req.userId },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json(expenses);
  } catch (error) {
    logger.error("Expense operation failed", {
      errorType: error.name,
    });
    res.status(500).json({
      message: "Failed to fetch expenses",
    });
  }
};

// Delete expense
exports.deleteExpense = async (req, res) => {
  try {
    const deleted = await sequelize.transaction(async (t) => {
      const expense = await Expense.findOne({
        where: {
          id: req.params.id,
          userId: req.userId,
        },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!expense) {
        return false;
      }

      await User.decrement("totalExpense", {
        by: expense.amount,
        where: { id: req.userId },
        transaction: t,
      });

      await expense.destroy({ transaction: t });

      return true;
    });

    if (!deleted) {
      return res.status(404).json({
        message: "Expense not found",
      });
    }

    res.status(200).json({
      message: "Expense deleted successfully",
    });
  } catch (error) {
    logger.error("Expense operation failed", {
      errorType: error.name,
    });
    res.status(500).json({
      message: "Failed to delete expense",
    });
  }
};
exports.getAICategory = async (req, res) => {
  try {
    const { description } = req.body;

    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.length > 255
    ) {
      return res.status(400).json({
        message: "Enter a valid description",
      });
    }

    const category = await suggestCategory(description.trim());

    res.status(200).json({ category });
  } catch (error) {
    console.error("AI Error:", error.message);

    res.status(500).json({
      message: "Unable to suggest category",
    });
  }
};
exports.getAIInsights = async (req, res) => {
  try {
    const expenses = await Expense.findAll({
      where: { userId: req.userId },
      attributes: ["amount", "category"],
    });

    if (expenses.length === 0) {
      return res.status(200).json({
        insights: "Add some expenses to receive AI insights.",
      });
    }

    const summary = Object.create(null);

    expenses.forEach((expense) => {
      const category = expense.category;
      const amount = Number(expense.amount);

      summary[category] = (summary[category] || 0) + amount;
    });

    const insights = await generateInsights(summary);

    res.status(200).json({ insights });
  } catch (error) {
    console.error("AI Insights Error:", error.message);

    res.status(500).json({
      message: "Unable to generate AI insights",
    });
  }
};
exports.getPaginatedExpenses = async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 10);

    const allowedLimits = [5, 10, 20, 30, 40];

    if (!allowedLimits.includes(limit)) {
      return res.status(400).json({
        message: "Invalid expenses per page",
      });
    }

    if (!Number.isSafeInteger(page) || page < 1) {
      return res.status(400).json({
        message: "Invalid page number",
      });
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await Expense.findAndCountAll({
      where: {
        userId: req.userId,
      },
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit,
      offset,
    });

    const totalPages = Math.ceil(count / limit);

    res.status(200).json({
      expenses: rows,
      currentPage: page,
      totalExpenses: count,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Unable to fetch expenses",
    });
  }
};
