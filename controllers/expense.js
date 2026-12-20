const Expense = require("../models/expense");
const User = require("../models/user");
const sequelize = require("../config/database");

// Add expense
exports.addExpense = async (req, res) => {
  try {
    const { amount, description, category } = req.body;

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
    console.error(error);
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
    console.error(error);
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
    console.error(error);
    res.status(500).json({
      message: "Failed to delete expense",
    });
  }
};
