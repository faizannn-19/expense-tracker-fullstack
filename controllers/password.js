const bcrypt = require("bcrypt");
const User = require("../models/user");
const ForgotPasswordRequest = require("../models/forgotPasswordRequest");
const sequelize = require("../config/database");
const { sendEmail } = require("../services/email");
const { v4: uuidv4 } = require("uuid");
const logger = require("../config/logger");

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Please enter your email address",
      });
    }

    const user = await User.findOne({
      where: { email: email.trim() },
    });

    if (user) {
      const id = uuidv4();

      await sequelize.transaction(async (t) => {
        await ForgotPasswordRequest.create(
          {
            id,
            userId: user.id,
            isActive: true,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
          { transaction: t },
        );
      });

      const resetLink = `${process.env.APP_URL}/password/resetpassword/${id}`;

      await sendEmail(
        user.email,
        "Reset Your Expense Tracker Password",
        `Click the link below to reset your password:

${resetLink}

This link expires in 15 minutes.

If you did not request this, ignore this email.`,
      );
    }

    res.status(200).json({
      message: "If your account exists, an email will be sent.",
    });
  } catch (error) {
    console.error("Password Error:", error.response?.status || error.message);

    res.status(500).json({
      message: "Unable to process password reset request",
    });
  }
};
exports.resetPassword = async (req, res) => {
  try {
    const request = await ForgotPasswordRequest.findByPk(req.params.id);

    if (
      !request ||
      !request.isActive ||
      new Date(request.expiresAt) <= new Date()
    ) {
      return res
        .status(400)
        .send("This password reset link is invalid or expired.");
    }

    res.set("Cache-Control", "no-store");
    res.set("Referrer-Policy", "no-referrer");

    res.sendFile(require("path").join(__dirname, "../reset-password.html"));
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Something went wrong.");
  }
};
exports.updatePassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { id } = req.params;

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Please enter a valid password of at least 8 characters.",
      });
    }

    const updated = await sequelize.transaction(async (t) => {
      const request = await ForgotPasswordRequest.findByPk(id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (
        !request ||
        !request.isActive ||
        new Date(request.expiresAt) <= new Date()
      ) {
        return false;
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await User.update(
        { password: hashedPassword },
        {
          where: { id: request.userId },
          transaction: t,
        },
      );

      await request.update({ isActive: false }, { transaction: t });

      return true;
    });

    if (!updated) {
      return res.status(400).json({
        message: "Reset link is invalid or expired.",
      });
    }

    res.status(200).json({
      message: "Password updated successfully!",
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: "Unable to update password.",
    });
  }
};
