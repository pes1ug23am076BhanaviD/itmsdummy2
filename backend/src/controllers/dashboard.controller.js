// src/controllers/dashboard.controller.js

// Placeholder dashboard data

exports.getAssets = async (req, res) => {
  res.json({ assets: ["Laptop", "Projector", "Router"] });
};

exports.getLicenses = async (req, res) => {
  res.json({ licenses: ["Windows 10", "MS Office", "Adobe Photoshop"] });
};

exports.getMonitoring = async (req, res) => {
  res.json({ monitoring: ["Server CPU: 40%", "Memory: 65%", "Disk: 70%"] });
};

exports.getReports = async (req, res) => {
  res.json({ reports: ["Monthly Asset Report", "License Expiry Report"] });
};
