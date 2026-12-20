const path = require("path");
const express = require("express");
const passwordController = require("../controllers/password");

const router = express.Router();

router.post("/forgotpassword", passwordController.forgotPassword);
router.get("/resetpassword/:id", passwordController.resetPassword);
router.get("/reset-password.css", (req, res) => {
  res.sendFile(path.join(__dirname, "../reset-password.css"));
});

router.get("/reset-password.js", (req, res) => {
  res.sendFile(path.join(__dirname, "../reset-password.js"));
});
router.post("/updatepassword/:id", passwordController.updatePassword);
module.exports = router;
