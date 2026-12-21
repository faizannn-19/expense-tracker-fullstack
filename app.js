require("dotenv").config();
const path = require("path");
const morgan = require("morgan");
const logger = require("./config/logger");
const express = require("express");
const cors = require("cors");
const sequelize = require("./config/database");
const userRoutes = require("./routes/user");
const expenseRoutes = require("./routes/expense");
const purchaseRoutes = require("./routes/purchase");
const leaderboardRoutes = require("./routes/leaderboard");
const passwordRoutes = require("./routes/password");
const reportRoutes = require("./routes/report");

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

app.use(
  morgan(":method :status :response-time ms", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  }),
);

app.use("/user", userRoutes);
app.use("/expense", expenseRoutes);
app.use("/purchase", purchaseRoutes);
app.use("/leaderboard", leaderboardRoutes);
app.use("/password", passwordRoutes);
app.use("/report", reportRoutes);
app.use((err, req, res, next) => {
  logger.error("Unhandled application error", {
    method: req.method,
    errorType: err.name,
  });

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    message: "Internal server error",
  });
});

sequelize
  .sync()
  .then(() => {
    console.log("Database connected successfully");

    app.listen(process.env.PORT || 3000, () => {
      console.log("Server running on port 3000");
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
  });
