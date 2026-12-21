const User = require("../models/user");
const logger = require("../config/logger");
exports.getLeaderboard = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user || !user.isPremiumUser) {
      return res.status(403).json({
        message: "Premium membership required",
      });
    }

    const leaderboard = await User.findAll({
      attributes: ["id", "name", "totalExpense"],
      order: [
        ["totalExpense", "DESC"],
        ["id", "ASC"],
      ],
    });

    res.status(200).json(leaderboard);
  } catch (error) {
    logger.error("Expense operation failed", {
      errorType: error.name,
    });

    res.status(500).json({
      message: "Unable to fetch leaderboard",
    });
  }
};
