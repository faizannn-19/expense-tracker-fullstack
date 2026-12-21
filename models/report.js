const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./user");

const Report = sequelize.define("report", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  fileName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  fileKey: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

User.hasMany(Report, {
  foreignKey: {
    name: "userId",
    allowNull: false,
  },
});

Report.belongsTo(User, {
  foreignKey: "userId",
});

module.exports = Report;
