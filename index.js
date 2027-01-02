import express from "express";
import cors from "cors";
import "dotenv/config";
import { MongoClient, ObjectId } from 'mongodb';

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
const usersCollection = db.collection("user");
const servicesCollection = db.collection("services");
const appointmentsCollection = db.collection("appointments");
const transactionsCollection = db.collection("transactions");

// Middleware
app.use(cors());
app.use(express.json());

// --------------------- Service Management APIs ---------------------------

// Get all active services
app.get("/services", async (req, res) => {
  const services = await servicesCollection
    .find({ status: "active" })
    .toArray();

  res.send(services);
});

// Get single service
app.get("/services/:id", async (req, res) => {
  const service = await servicesCollection.findOne({
    _id: new ObjectId(req.params.id),
    status: "active",
  });

  if (!service) {
    return res.status(404).send({ message: "Service not found" });
  }

  res.send(service);
});

// Admin: Get all services
app.get("/admin/services", async (req, res) => {
  const services = await servicesCollection.find().toArray();
  res.send(services);
});

// Admin: Add service
app.post("/admin/services", async (req, res) => {
  const service = {
    ...req.body,
    price: Number(req.body.price),
    duration: Number(req.body.duration),
    status: "active",
    createdAt: new Date(),
  };

  const result = await servicesCollection.insertOne(service);

  res.send({ ...service, _id: result.insertedId });
});

// Admin: Update service
app.put("/admin/services/:id", async (req, res) => {
  const { serviceName, category, description, price, duration, image } = req.body;

  await servicesCollection.updateOne(
    { _id: new ObjectId(req.params.id) },
    {
      $set: {
        serviceName,
        category,
        description,
        price: Number(price),
        duration: Number(duration),
        image,
      },
    }
  );

  res.send({ message: "Service updated successfully" });
});

// Admin: Delete service
app.delete("/admin/services/:id", async (req, res) => {
  await servicesCollection.deleteOne({
    _id: new ObjectId(req.params.id),
  });

  res.send({ message: "Service deleted successfully" });
});

// Admin: Change service status
app.patch("/admin/services/:id/status", async (req, res) => {
  await servicesCollection.updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: { status: req.body.status } }
  );

  res.send({ message: "Service status updated" });
});

// -------------------  Customer Appointment API -------------------

// Create appointment
app.post("/appointments", async (req, res) => {
  const {
    serviceId,
    customerId,
    appointmentDate,
    timeSlot,
    message,
  } = req.body;

  const service = await servicesCollection.findOne({
    _id: new ObjectId(serviceId),
    status: "active",
  });

  if (!service) {
    return res.status(404).send({ message: "Service not found" });
  }

  const appointment = {
    serviceId,
    customerId,
    appointmentDate,
    timeSlot,
    message: message || "",
    servicePrice: service.price,
    status: "pending",
    paymentStatus: "unpaid",
    createdAt: new Date(),
  };

  const result = await appointmentsCollection.insertOne(appointment);

  res.send({
    message: "Appointment created successfully",
    insertedId: result.insertedId,
  });
});

// Get customer appointments
app.get("/appointments/my/:customerId", async (req, res) => {
  const appointments = await appointmentsCollection
    .find({ customerId: req.params.customerId })
    .toArray();

  res.send(appointments);
});

// Cancel appointment
app.patch("/appointments/:id/cancel", async (req, res) => {
  await appointmentsCollection.updateOne(
    {
      _id: new ObjectId(req.params.id),
      status: "pending",
    },
    { $set: { status: "cancelled" } }
  );

  res.send({ message: "Appointment cancelled" });
});

// ------------------- Admin Appointment API -------------------

// Get all appointments
app.get("/admin/appointments", async (req, res) => {
  const appointments = await appointmentsCollection.find().toArray();
  res.send(appointments);
});

// Confirm appointment
app.patch("/admin/appointments/:id/confirm", async (req, res) => {
  await appointmentsCollection.updateOne(
    {
      _id: new ObjectId(req.params.id),
      status: "pending",
    },
    { $set: { status: "confirmed" } }
  );

  res.send({ message: "Appointment confirmed" });
});

// Cancel appointment
app.patch("/admin/appointments/:id/cancel", async (req, res) => {
  await appointmentsCollection.updateOne(
    {
      _id: new ObjectId(req.params.id),
      status: { $in: ["pending", "confirmed"] },
    },
    { $set: { status: "cancelled" } }
  );

  res.send({ message: "Appointment cancelled" });
});

// ------------------- User Profile Management APIs -------------------

// Get own profile => Applied
app.get("/profile/:userId", async (req, res) => {
  const user = await usersCollection.findOne({
    _id: new ObjectId(req.params.userId),
  });

  res.send(user);
});

// Update own profile => Applied
app.patch("/profile/:userId", async (req, res) => {
  const { name, email, phone, image } = req.body;

  try {
    await usersCollection.updateOne(
      { _id: new ObjectId(req.params.userId) },
      {
        $set: {
          name,
          email,
          phone,
          image,
        },
      }
    );

    res.send({ message: "Profile updated successfully" });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).send({ message: "Failed to update profile" });
  }
});


// Admin: Get all customers
app.get("/admin/users", async (req, res) => {
  const users = await usersCollection
    .find({ role: "customer" })
    .toArray();

  res.send(users);
});

// Admin: Block customer
app.patch("/admin/users/:id/block", async (req, res) => {
  await usersCollection.updateOne(
    {
      _id: new ObjectId(req.params.id),
      role: "customer",
    },
    {
      $set: { isBlocked: true },
    }
  );

  res.send({ message: "Customer blocked successfully" });
});

// Admin: Unblock customer
app.patch("/admin/users/:id/unblock", async (req, res) => {
  await usersCollection.updateOne(
    {
      _id: new ObjectId(req.params.id),
      role: "customer",
    },
    {
      $set: { isBlocked: false },
    }
  );

  res.send({ message: "Customer unblocked successfully" });
});

// ------------------- Stripe Transaction Management APIs -------------------

// Customer: Get own transactions
app.get("/transactions/my/:customerId", async (req, res) => {
  const transactions = await transactionsCollection
    .find({ customerId: req.params.customerId })
    .toArray();

  res.send(transactions);
});

// Admin: Get all transactions
app.get("/admin/transactions", async (req, res) => {
  const transactions = await transactionsCollection.find().toArray();

  res.send(transactions);
});

// ------------------- Dashboard Statistics APIs -------------------

// Customer Dashboard
app.get("/customer/dashboard/:customerId", async (req, res) => {
  const customerId = req.params.customerId;

  const total = await appointmentsCollection.countDocuments({
    customerId,
  });

  const pending = await appointmentsCollection.countDocuments({
    customerId,
    status: "pending",
  });

  const confirmed = await appointmentsCollection.countDocuments({
    customerId,
    status: "confirmed",
  });

  res.send({ total, pending, confirmed });
});

// Admin Dashboard
app.get("/admin/dashboard", async (req, res) => {
  const services = await servicesCollection.countDocuments();

  const customers = await usersCollection.countDocuments({
    role: "customer",
  });

  const appointments = await appointmentsCollection.countDocuments();

  const pending = await appointmentsCollection.countDocuments({
    status: "pending",
  });

  res.send({
    services,
    customers,
    appointments,
    pending,
  });
});

// Basic API
app.get("/", (req, res) => {
  res.send("Salon Booking Server is Running!");
});

// Server
app.listen(PORT, () => {
  console.log(`Server is running at ${PORT}`);
});

export default app;