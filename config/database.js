require("dotenv").config();

const { Sequelize } = require("sequelize");
const fs = require("fs");

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    dialect: "mysql",

    dialectOptions: process.env.DB_SSL_CA
      ? {
          ssl: {
            ca: fs.readFileSync(process.env.DB_SSL_CA, "utf8"),
            rejectUnauthorized: true,
            verifyIdentity: true
          }
        }
      : {}
  }
);

module.exports = sequelize;
