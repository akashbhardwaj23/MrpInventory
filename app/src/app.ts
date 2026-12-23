import express from "express";
import cors from "cors";
import mongoose from "mongoose";
// import { auth } from "./middlewares/auth.js";
import authRoutes from "./routes/auth.route.js"
import productRoutes from "./routes/products.route.js"
import contactRoutes from "./routes/contact.route.js"
import transactionRoutes from "./routes/transactions.route.js"
import reportRoutes from "./routes/reports.route.js"

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI || 'mongodb://admin:mypassword@localhost:27017/?authSource=admin');
mongoose.connection.on('connected', () => {
  console.log('Connected to MongoDB');
})

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
})
  
const PORT = process.env.PORT || 3000;

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/contacts', contactRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/reports', reportRoutes);


// health check endpoint
app.get('/', (req, res) => {
    res.json({ message: 'Inventory & Billing Management API is running!' });
  });

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});