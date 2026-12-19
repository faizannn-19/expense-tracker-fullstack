const express = require("express");
const leaderboardController = require("../controllers/leaderboard");
const auth = require("../middleware/auth");

const router = express.Router();

router.get("/show", auth.authenticate, leaderboardController.getLeaderboard);

module.exports = router;
