const Expense = require("../models/expense");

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

    const expense = await Expense.create({
      amount,
      description: description.trim(),
      category: category.trim(),
      userId: req.userId,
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

// Get all expenses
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
    const deleted = await Expense.destroy({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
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
