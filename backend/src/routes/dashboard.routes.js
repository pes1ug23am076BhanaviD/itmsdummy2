// src/routes/dashboard.routes.js
const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboard.controller");

// Dashboard endpoints
router.get("/assets", dashboardController.getAssets);
router.get("/licenses", dashboardController.getLicenses);
router.get("/monitoring", dashboardController.getMonitoring);
router.get("/reports", dashboardController.getReports);

module.exports = router;
