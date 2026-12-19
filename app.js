require("dotenv").config();

const express = require("express");
const cors = require("cors");
const sequelize = require("./config/database");
const userRoutes = require("./routes/user");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/user", userRoutes);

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
