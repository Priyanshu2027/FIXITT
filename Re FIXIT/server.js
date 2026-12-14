const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const Booking = require("./models/Booking");
const Helper = require("./models/Helper");
const Review = require("./models/Review");

const app = express();

app.use(cors());
app.use(express.json());

// REQUEST LOGGER

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// MONGODB CONNECTION

mongoose.connect(
"mongodb+srv://priyanshusanwal56_db_user:bbDggBvMcDkHyLeW@cluster0.79pzvxj.mongodb.net/?appName=Cluster0"
)
.then(() => {
  console.log("MongoDB Connected");
})
.catch((err) => {
  console.log(err);
});





// SAVE BOOKING

app.post("/bookings", async (req, res) => {

  try {

    const booking = new Booking({
      ...req.body,
      statusHistory: [{
        status: "Pending",
        timestamp: new Date()
      }]
    });

    await booking.save();

    res.json({
      success: true,
      message: "Booking saved successfully",
      bookingId: booking._id
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      success: false,
      message: "Error saving booking"
    });

  }

});



// GET BOOKINGS BY PHONE

app.get("/bookings", async (req, res) => {

  try {

    const { phone } = req.query;

    if(!phone){
      return res.status(400).json({
        message: "Phone number is required"
      });
    }

    const bookings = await Booking.find({ phone })
      .sort({ createdAt: -1 });

    res.json(bookings);

  } catch (err) {

    console.log(err);

    res.status(500).json({
      message: "Error fetching bookings"
    });

  }

});

// CANCEL BOOKING

app.put("/bookings/:id/cancel", async (req, res) => {

  try {

    const booking = await Booking.findById(req.params.id);

    if(!booking){
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if(booking.status === "Cancelled"){
      return res.json({
        message: "Booking is already cancelled"
      });
    }

    if(booking.status === "Completed"){
      return res.status(400).json({
        message: "Cannot cancel a completed booking"
      });
    }

    booking.status = "Cancelled";

    booking.statusHistory.push({
      status: "Cancelled",
      timestamp: new Date()
    });

    await booking.save();

    res.json({
      success: true,
      message: "Booking cancelled successfully",
      booking
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      message: "Error cancelling booking"
    });

  }

});

// RESCHEDULE BOOKING

app.put("/bookings/:id/reschedule", async (req, res) => {

  try {

    const { bookingDate, bookingTime } = req.body;

    if(!bookingDate || !bookingTime){
      return res.status(400).json({
        message: "New date and time are required"
      });
    }

    const booking = await Booking.findById(req.params.id);

    if(!booking){
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if(booking.status === "Cancelled" || booking.status === "Completed"){
      return res.status(400).json({
        message: "Cannot reschedule a cancelled or completed booking"
      });
    }

    booking.bookingDate = bookingDate;
    booking.bookingTime = bookingTime;

    booking.statusHistory.push({
      status: `Rescheduled to ${bookingDate} at ${bookingTime}`,
      timestamp: new Date()
    });

    await booking.save();

    res.json({
      success: true,
      message: "Booking rescheduled successfully",
      booking
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      message: "Error rescheduling booking"
    });

  }

});

// SAVE HELPER (pending admin approval)

app.post("/helpers", async (req, res) => {

  try {

    const helper = new Helper({
      ...req.body,
      approved: false
    });

    await helper.save();

    res.json({
      success: true,
      message: "Your request has been sent for admin approval. You will be notified once approved."
    });

  } catch (err) {

    console.log(err);

    res.status(500).json({
      success: false,
      message: "Error saving helper"
    });

  }

});

// GET ALL APPROVED HELPERS (public)

app.get("/helpers", async (req, res) => {

  try {

    const helpers = await Helper.find({ approved: true })
      .sort({ createdAt: -1 });

    res.json(helpers);

  } catch (err) {

    console.log(err);

    res.status(500).json({
      message: "Error fetching helpers"
    });

  }

});

// SUBMIT REVIEW

app.post("/reviews", async (req, res) => {
  try {
    const { bookingId, helperName, customerName, rating, comment } = req.body;

    if (!bookingId || !helperName || !customerName || !rating) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existing = await Review.findOne({ bookingId });
    if (existing) {
      return res.json({ message: "You have already reviewed this booking" });
    }

    const review = new Review({ bookingId, helperName, customerName, rating, comment });
    await review.save();

    res.json({ success: true, message: "Review submitted", review });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error submitting review" });
  }
});

// GET REVIEWS FOR A HELPER

app.get("/reviews/:helperName", async (req, res) => {
  try {
    const reviews = await Review.find({ helperName: req.params.helperName }).sort({ createdAt: -1 });
    const avg = reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : 0;
    res.json({ reviews, averageRating: avg, total: reviews.length });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching reviews" });
  }
});

// ROUTES

app.use("/", authRoutes);
app.use("/", adminRoutes);

// SERVER

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
