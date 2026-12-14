const mongoose = require("mongoose");

const helperSchema = new mongoose.Schema({
  name: String,
  service: String,
  price: Number,
  location: String,
  phone: String,
  experience: String,
  image: String,
  approved: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Helper", helperSchema);
