const express = require("express");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const Papa = require("papaparse");

const router = express.Router();

const User = require("../models/User");
const Booking = require("../models/Booking");
const Helper = require("../models/Helper");

function requireAdmin(req, res, next) {
  const adminId = req.headers["x-admin-id"];
  const adminToken = req.headers["x-admin-token"];

  if (!adminId || !adminToken) {
    return res.status(401).json({ message: "Admin access required" });
  }

  User.findOne({ adminId, role: "admin" })
    .then((admin) => {
      if (!admin) {
        return res.status(401).json({ message: "Invalid admin credentials" });
      }
      bcrypt.compare(adminToken, admin.password).then((match) => {
        if (!match) {
          return res.status(401).json({ message: "Invalid admin token" });
        }
        req.admin = admin;
        next();
      });
    })
    .catch((err) => {
      console.log(err);
      res.status(500).json({ message: "Server error" });
    });
}

// ADMIN LOGIN

router.post("/admin/login", async (req, res) => {
  try {
    const { adminId, password } = req.body;

    if (!adminId || !password) {
      return res.json({ message: "Admin ID and password are required" });
    }

    const admin = await User.findOne({ adminId, role: "admin" });

    if (!admin) {
      return res.json({ message: "Invalid admin credentials" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.json({ message: "Invalid admin credentials" });
    }

    res.json({
      message: "Admin login successful",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        adminId: admin.adminId,
        role: admin.role
      }
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// DASHBOARD STATS

router.get("/admin/stats", requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalBookings = await Booking.countDocuments();
    const totalHelpers = await Helper.countDocuments();
    const pendingBookings = await Booking.countDocuments({ status: "Pending" });
    const completedBookings = await Booking.countDocuments({ status: "Completed" });
    const cancelledBookings = await Booking.countDocuments({ status: "Cancelled" });
    const pendingHelpers = await Helper.countDocuments({ approved: false });

    res.json({
      totalUsers,
      totalBookings,
      totalHelpers,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      pendingHelpers
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching stats" });
  }
});

// GET ALL USERS

router.get("/admin/users", requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching users" });
  }
});

// DELETE USER

router.delete("/admin/users/:id", requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ success: true, message: "User deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error deleting user" });
  }
});

// GET ALL BOOKINGS

router.get("/admin/bookings", requireAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching bookings" });
  }
});

// UPDATE BOOKING STATUS

router.put("/admin/bookings/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["Pending", "Confirmed", "In Progress", "Completed", "Cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    booking.status = status;
    booking.statusHistory.push({
      status,
      timestamp: new Date()
    });

    await booking.save();

    res.json({ success: true, message: "Booking status updated", booking });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error updating booking" });
  }
});

// DELETE BOOKING

router.delete("/admin/bookings/:id", requireAdmin, async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.json({ success: true, message: "Booking deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error deleting booking" });
  }
});

// GET ALL HELPERS

router.get("/admin/helpers", requireAdmin, async (req, res) => {
  try {
    const helpers = await Helper.find().sort({ createdAt: -1 });
    res.json(helpers);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching helpers" });
  }
});

// ADD HELPER (auto-approved since admin is adding)

router.post("/admin/helpers", requireAdmin, async (req, res) => {
  try {
    const helper = new Helper({
      ...req.body,
      approved: true
    });
    await helper.save();
    res.json({ success: true, message: "Helper added successfully", helper });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error adding helper" });
  }
});

// DELETE HELPER

router.delete("/admin/helpers/:id", requireAdmin, async (req, res) => {
  try {
    const helper = await Helper.findByIdAndDelete(req.params.id);
    if (!helper) {
      return res.status(404).json({ message: "Helper not found" });
    }
    res.json({ success: true, message: "Helper deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error deleting helper" });
  }
});

// ADMIN SETUP — creates first admin if none exists

router.post("/admin/setup", async (req, res) => {
  try {
    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      return res.json({ message: "Admin already exists. Setup can only be run once." });
    }

    const { name, email, password, phone, adminId } = req.body;

    if (!name || !email || !password || !adminId) {
      return res.json({ message: "Name, email, password, and adminId are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.json({ message: "User with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = new User({
      name,
      email,
      password: hashedPassword,
      phone: phone || "",
      role: "admin",
      adminId
    });

    await admin.save();

    res.json({
      message: "Admin created successfully",
      admin: {
        name: admin.name,
        email: admin.email,
        adminId: admin.adminId,
        role: admin.role
      }
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET PENDING HELPERS (awaiting approval)

router.get("/admin/helpers/pending", requireAdmin, async (req, res) => {
  try {
    const helpers = await Helper.find({ approved: false }).sort({ createdAt: -1 });
    res.json(helpers);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching pending helpers" });
  }
});

// APPROVE HELPER

router.put("/admin/helpers/:id/approve", requireAdmin, async (req, res) => {
  try {
    const helper = await Helper.findByIdAndUpdate(
      req.params.id,
      { approved: true },
      { new: true }
    );
    if (!helper) {
      return res.status(404).json({ message: "Helper not found" });
    }
    res.json({ success: true, message: "Helper approved successfully", helper });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error approving helper" });
  }
});

// REJECT HELPER (delete)

router.delete("/admin/helpers/:id/reject", requireAdmin, async (req, res) => {
  try {
    const helper = await Helper.findByIdAndDelete(req.params.id);
    if (!helper) {
      return res.status(404).json({ message: "Helper not found" });
    }
    res.json({ success: true, message: "Helper request rejected and deleted" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error rejecting helper" });
  }
});

// GET WORKERS FROM CSV

router.get("/admin/workers", requireAdmin, async (req, res) => {
  try {
    const csvPath = path.join(__dirname, "..", "Fixit(Responses) - Form responses 1.csv");
    const csvContent = fs.readFileSync(csvPath, "utf8");
    const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    res.json(parsed.data);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error reading workers data" });
  }
});

module.exports = router;
