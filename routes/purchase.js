const express = require("express");
const purchaseController = require("../controllers/purchase");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/premium", auth.authenticate, purchaseController.buyPremium);

router.post("/verify", auth.authenticate, purchaseController.verifyPayment);

router.get("/status", auth.authenticate, purchaseController.getPremiumStatus);

module.exports = router;
