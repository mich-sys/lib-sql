const express = require("express");
const router = express.Router();
const Book = require("../models/Book");
const User = require("../models/User");
const authMiddleware = require("../middleware/auth");

// Create a new book -- Post /books
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title } = req.body;
        const book = await Book.create({ title, UserId: req.user.id });
        res.status(201).json(book);
    } catch(err) {
        res.status(400).json({ error: err.message });
    }
});

//Get all books (any user can view) with optional search
router.get("/", authMiddleware, async (req, res) => {
    try {
        const { search } = req.query;
        const whereClause = {};
        
        // If search parameter exists, filter by title
        if (search) {
            const { Op } = require("sequelize");
            whereClause.title = { [Op.iLike]: `%${search}%` };
        }
        
        const books = await Book.findAll({
            where: whereClause,
            include: {
                model: User,
                attributes: { exclude: ["password"] }
            }
        });
        res.json(books);
    } catch(err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /books/:id
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    
    // Admin can delete any book, regular users can only delete their own
    if (!req.user.isAdmin && book.UserId !== req.user.id) {
      return res.status(403).json({ error: "You can only delete your own books" });
    }

    await book.destroy();
    res.json({ message: "Book deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE /books/:id
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    
    // Admin can update any book, regular users can only update their own
    if (!req.user.isAdmin && book.UserId !== req.user.id) {
      return res.status(403).json({ error: "You can only update your own books" });
    }

    const { title } = req.body;
    if (title) book.title = title;

    await book.save();
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;