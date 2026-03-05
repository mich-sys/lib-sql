const express = require("express");
const sequelize = require("./config/database");
const cors = require("cors");
const User = require("./models/User");
const Book = require("./models/Book");

// defining relationships
User.hasMany(Book),
Book.belongsTo(User);

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// Test database connection
// sequelize.authenticate()
//     .then(() => {
//         console.log("Database connection established successfully.");
//     })
//     .catch((err) => {
//         console.error("Unable to connect to the database:", err);
//     });

// Routes
app.use("/users", require("./route/Users"));
app.use("/books", require("./route/books"));

sequelize
    .sync({ force: false, alter: true })
    .then(() => console.log("Connected and tables synced"))
    .catch((err) => console.error("Error syncing database:", err));

// Start the server
app.listen(3000, () => console.log("Server is running on port 3000"));
