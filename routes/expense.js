const express = require("express");
const expenseController = require("../controllers/expense");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/add", auth.authenticate, expenseController.addExpense);

router.get("/all", auth.authenticate, expenseController.getExpenses);

router.delete(
  "/delete/:id",
  auth.authenticate,
  expenseController.deleteExpense,
);

module.exports = router;
