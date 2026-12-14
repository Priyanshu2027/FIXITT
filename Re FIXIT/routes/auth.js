const express = require("express");
const bcrypt = require("bcryptjs");

const router = express.Router();

const User = require("../models/User");

// SIGNUP

router.post("/signup", async (req, res) => {

  try {

    const { name, email, password, phone } = req.body;

    // CHECK EXISTING USER

    const existingUser = await User.findOne({ email });

    if(existingUser){
      return res.json({
        message: "User already exists"
      });
    }

    // HASH PASSWORD

    const hashedPassword = await bcrypt.hash(password, 10);

    // CREATE USER

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      phone
    });

    await newUser.save();

    res.json({
      message: "Signup successful",
      user: {
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role
      }
    });

  } catch(error){
    console.log(error);
  }

});

// LOGIN

router.post("/login", async (req, res) => {

  try {

    const { email, password } = req.body;

    // FIND USER

    const user = await User.findOne({ email });

    if(!user){
      return res.json({
        message: "User not found"
      });
    }

    // CHECK PASSWORD

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if(!isMatch){
      return res.json({
        message: "Incorrect password"
      });
    }

    res.json({
      message: "Login successful",
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });

  } catch(error){
    console.log(error);
  }

});

module.exports = router;
