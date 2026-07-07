import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export function authRoutes({ jwtSecret }) {
  const r = Router();

  r.post("/register", async (req, res) => {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const password = String(req.body.password || "");
      const displayName = String(req.body.displayName || "").trim();
      if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
      }
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ error: "Email already registered" });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ email, passwordHash, displayName });
      const token = jwt.sign({ sub: user._id.toString() }, jwtSecret, { expiresIn: "7d" });
      return res.status(201).json({
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          displayName: user.displayName,
          hasProfile: false,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Registration failed" });
    }
  });

  r.post("/login", async (req, res) => {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const password = String(req.body.password || "");
      const user = await User.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      const token = jwt.sign({ sub: user._id.toString() }, jwtSecret, { expiresIn: "7d" });
      return res.json({
        token,
        user: {
          id: user._id.toString(),
          email: user.email,
          displayName: user.displayName,
          hasProfile: Array.isArray(user.encryptedVector) && user.encryptedVector.length > 0,
        },
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Login failed" });
    }
  });

  return r;
}
