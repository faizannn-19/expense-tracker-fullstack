const cashfree = require("../config/cashfree");
const Order = require("../models/order");
const User = require("../models/user");
const sequelize = require("../config/database");
const crypto = require("crypto");
const logger = require("../config/logger");

// Create payment order
exports.buyPremium = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.isPremiumUser) {
      return res.status(400).json({
        message: "Already a premium member",
      });
    }

    const orderId = crypto.randomUUID();
    const amount = 99;

    await Order.create({
      orderId,
      amount,
      status: "PENDING",
      userId: user.id,
    });

    const request = {
      order_id: orderId,
      order_amount: amount,
      order_currency: "INR",
      customer_details: {
        customer_id: String(user.id),
        customer_phone: "9999999999",
      },
    };

    const response = await cashfree.PGCreateOrder(request);

    res.status(201).json({
      orderId,
      paymentSessionId: response.data.payment_session_id,
    });
  } catch (error) {
    console.error(error.response?.data?.message || error.message);

    res.status(500).json({
      message: "Unable to create payment order",
    });
  }
};

// Verify payment
exports.verifyPayment = async (req, res) => {
  try {
    const { orderId } = req.body;

    const order = await Order.findOne({
      where: {
        orderId,
        userId: req.userId,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    const response = await cashfree.PGOrderFetchPayments(orderId);

    const payments = response.data;

    const success = payments.some(
      (payment) =>
        payment.payment_status === "SUCCESS" &&
        Number(payment.payment_amount) === Number(order.amount) &&
        payment.payment_currency === "INR",
    );

    if (success) {
      await sequelize.transaction(async (transaction) => {
        await order.update(
          {
            status: "SUCCESSFUL",
          },
          { transaction },
        );

        await User.update(
          {
            isPremiumUser: true,
          },
          {
            where: { id: req.userId },
            transaction,
          },
        );
      });

      return res.json({
        status: "SUCCESSFUL",
        message: "Transaction successful",
        isPremiumUser: true,
      });
    }

    const failed =
      payments.length > 0 &&
      payments.every((payment) =>
        ["FAILED", "USER_DROPPED", "CANCELLED"].includes(
          payment.payment_status,
        ),
      );

    if (failed) {
      await Order.update(
        {
          status: "FAILED",
        },
        {
          where: {
            id: order.id,
            status: "PENDING",
          },
        },
      );

      return res.json({
        status: "FAILED",
        message: "Transaction failed",
      });
    }

    res.json({
      status: "PENDING",
      message: "Payment verification pending",
    });
  } catch (error) {
    console.error(error.response?.data?.message || error.message);

    res.status(500).json({
      message: "Payment verification failed",
    });
  }
};

// Check premium membership
exports.getPremiumStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      isPremiumUser: user.isPremiumUser,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch membership status",
    });
  }
};
