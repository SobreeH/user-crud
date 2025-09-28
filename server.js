require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Register = require("./models/Register");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.MONGO_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
app.get("/api/message", async (req, res) => {
  try {
    res.json({
      message: "hello printer",
      status: "active",
    });
  } catch (error) {
    console.log(`error`, error);
  }
});

app.get("/api/register", async (req, res) => {
  try {
    const registers = await Register.find();
    res.json(registers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/register/:id", async (req, res) => {
  try {
    const register = await Register.findById(req.params.id);
    if (!register) return res.status(404).json({ message: "User not found" });
    res.json(register);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/register/create", async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // ตรวจข้อมูลเบื้องต้น
    if (!email || !username || !password) {
      return res.status(400).json({ message: "Missing fields" });
    }

    // ตรวจว่าชื่อผู้ใช้ซ้ำหรือไม่
    const existing = await Register.findOne({
      username: username.toLowerCase(),
    });
    if (existing) {
      return res.status(400).json({ message: "Username already taken" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new Register({
      email,
      username: username.toLowerCase(),
      password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({ message: "สร้าง user สำเร็จ" });
  } catch (err) {
    console.error(err);
    // กรณี duplicate key ที่ไม่จับได้ข้างบน (เผื่อ race condition)
    console.log("post", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/register/edit/:id", async (req, res) => {
  try {
    const { email, username, password } = req.body;

    const user = await Register.findById(req.params.id);

    // ถ้ามีการเปลี่ยน username ให้ตรวจ uniqueness
    if (username && username.toLowerCase() !== user.username) {
      const exists = await Register.findOne({
        username: username.toLowerCase(),
      });
      if (exists)
        return res.status(400).json({ message: "Username already taken" });
      user.username = username.toLowerCase();
    }

    // ถ้ามีการส่ง password ใหม่ ให้ hash ก่อนเก็บ
    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();

    const userObj = user.toObject();
    delete userObj.password;
    res.json(userObj);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
});
