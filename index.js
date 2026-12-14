import express from "express";
import cors from "cors";
import "dotenv/config";
import { MongoClient } from 'mongodb';

const app = express();
const PORT = process.env.PORT || 8000;

// MongoDB Connection
const client = new MongoClient(process.env.MONGODB_URI);
export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

// MongoDB Database
const mongoClient = await connectToMongoDB();
const db = mongoClient.db(process.env.MONGODB_DB || "salon-booking");

// Middleware
app.use(cors());
app.use(express.json());

// Basic API
app.get("/", (req, res) => {
  res.send("Salon Booking Server is Running!");
});

// Server
app.listen(PORT, () => {
  console.log(`Server is running at ${PORT}`);
});

export default app;