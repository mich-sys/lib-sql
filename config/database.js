// database configuration file
require("dotenv").config();
const { Sequelize } = require("sequelize");

const sequelize = new Sequelize(
    process.env.DB_NAME || "library_db",
    process.env.DB_USER || "postgres",
    process.env.DB_PASSWORD || "",
    {
        host: process.env.DB_HOST || "localhost",
        dialect: "postgres",
        port: Number(process.env.DB_PORT) || 5432,
    }
);

module.exports = sequelize;