const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  helperName: String,
  service: String,
  location: String,
  customerName: String,
  phone: String,
  address: String,
  issue: String,
  bookingDate: String,
  bookingTime: String,
  servicePrice: Number,
  platformFee: Number,
  totalAmount: Number,
  status: {
    type: String,
    default: "Pending"
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Booking", bookingSchema);
