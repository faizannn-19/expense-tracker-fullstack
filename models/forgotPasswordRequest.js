const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./user");

const ForgotPasswordRequest = sequelize.define("ForgotPasswordRequest", {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    allowNull: false,
  },

  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false,
  },

  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
});

User.hasMany(ForgotPasswordRequest, {
  foreignKey: {
    name: "userId",
    allowNull: false,
  },
});

ForgotPasswordRequest.belongsTo(User, {
  foreignKey: "userId",
});

module.exports = ForgotPasswordRequest;
