const User = require("../models/user");
const sequelize = require("../config/database");
const { QueryTypes } = require("sequelize");

exports.getLeaderboard = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(403).json({
        message: "Premium membership required",
      });
    }

    const leaderboard = await sequelize.query(
      `
            SELECT
                Users.id,
                Users.name,
                COALESCE(SUM(Expenses.amount), 0) AS totalExpense
            FROM Users
            LEFT JOIN Expenses
                ON Users.id = Expenses.userId
            GROUP BY Users.id, Users.name
            ORDER BY totalExpense DESC, Users.id ASC
        `,
      {
        type: QueryTypes.SELECT,
      },
    );

    res.status(200).json(leaderboard);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Unable to fetch leaderboard",
    });
  }
};
