const express = require('express')
const helmet = require('helmet')
const cors = require('cors');

// Getting Route Config
const userRoutes = require('./routes/userRoutes');
const trackRoutes = require('./routes/trackRoutes');
const foodRoutes = require('./routes/foodRoutes');

// Creating Server
const app = express()


app.use(express.json());
app.use(helmet());
app.use(cors());

// Routes
app.use("/api/users",userRoutes);
app.use("/api/tracks",trackRoutes);
app.use("/api/foods",foodRoutes);

module.exports = app;