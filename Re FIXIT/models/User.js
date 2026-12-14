const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  phone: String,
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },
  adminId: {
    type: String,
    sparse: true
  }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
