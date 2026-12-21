const express = require("express");
const reportController = require("../controllers/report");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/download", auth.authenticate, reportController.downloadReport);

router.get("/history", auth.authenticate, reportController.getReports);

router.get(
  "/download/:id",
  auth.authenticate,
  reportController.downloadExistingReport,
);

module.exports = router;
