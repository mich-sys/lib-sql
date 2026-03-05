const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();
const User = require("../models/User");
const Book = require("../models/Book");
const authMiddleware = require("../middleware/auth");

// Login endpoint -- Post /users/login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password required" });
        }

        const user = await User.findOne({ where: { email } });
        
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        if (!user.password) {
            return res.status(401).json({ error: "This account has no password set. Please create a new account." });
        }

        const isValid = await user.validPassword(password);
        
        if (!isValid) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // Auto-set isAdmin for hardcoded admin account
        let isAdmin = user.isAdmin;
        if (email === "admin@gmail.com" && password === "adminonlyalllowed") {
            isAdmin = true;
        }

        const { password: _, ...userWithoutPassword } = user.toJSON();
        userWithoutPassword.isAdmin = isAdmin; // Override with computed isAdmin
        
        const token = jwt.sign(
            { id: user.id, email: user.email, isAdmin },
            process.env.JWT_SECRET || "dev-secret-change-me",
            { expiresIn: "12h" }
        );

        res.json({ user: userWithoutPassword, token });
    } catch(err) {
        res.status(500).json({ error: err.message });
    }
});

// Create a new user -- Post /users
router.post("/", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: "Name, email, and password are required" });
        }

        const user = await User.create({ name, email, password });
        // Don't send password back
        const { password: hiddenPassword, ...userWithoutPassword } = user.toJSON();
        res.status(201).json(userWithoutPassword);
    } catch(err) {
        res.status(400).json({ error: err.message });
    }
});



// Get current user only -- Get /users
router.get("/", authMiddleware, async (req, res) => {
    try {
        // If admin, return all users; otherwise return only current user
        if (req.user.isAdmin) {
            const users = await User.findAll({
                attributes: { exclude: ["password"] }
            });
            return res.json(users);
        }

        const user = await User.findByPk(req.user.id, {
            attributes: { exclude: ["password"] }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json([user]);
    } catch(err) {
        res.status(500).json({ error: err.message });
    }
});
// Get books for current user only -- Get /users/:id/books
router.get("/:id/books", authMiddleware, async (req, res) => {
    try {
        if (Number(req.params.id) !== req.user.id) {
            return res.status(403).json({ error: "Forbidden" });
        }

        const user = await User.findByPk(req.params.id, {
            attributes: { exclude: ["password"] },
            include: Book
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json(user);
    } catch(err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /users/:id
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    // Admin can delete anyone, regular users can only delete themselves
    if (!req.user.isAdmin && Number(req.params.id) !== req.user.id) {
      return res.status(403).json({ error: "You can only delete your own profile" });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    await user.destroy();
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE /users/:id
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    // Admin can update anyone, regular users can only update themselves
    if (!req.user.isAdmin && Number(req.params.id) !== req.user.id) {
      return res.status(403).json({ error: "You can only update your own profile" });
    }

    const { name, email } = req.body;
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (name) user.name = name;
    if (email) user.email = email;

    await user.save();
    const { password: _, ...userWithoutPassword } = user.toJSON();
    res.json(userWithoutPassword);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;