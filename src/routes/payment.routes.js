import express from "express";
import Payment from "../models/Payment.model.js";
import Room from "../models/Room.model.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// GET /api/payments - Get all payments
router.get("/", protect, async (req, res) => {
  try {
    let query = {};

    if (req.user.role === "tenant") {
      query.tenant = req.user._id;
    } else {
      const rooms = await Room.find({ landlord: req.user._id }).select("_id name property");
      const roomIds = rooms.map((room) => room._id);
      const roomNames = rooms.map((room) => room.name);
      const propertyIds = [...new Set(rooms.map((room) => room.property?.toString()).filter(Boolean))];
      query = {
        $or: [
          { roomRef: { $in: roomIds } },
          { property: { $in: propertyIds } },
          { room: { $in: roomNames } },
        ],
      };
    }

    const payments = await Payment.find(query)
      .populate("tenant", "name email phone")
      .populate("roomRef", "name price area")
      .populate("property", "name")
      .sort({ createdAt: -1 });

    // Format response
    const formattedPayments = payments.map((payment) => ({
      id: payment._id,
      room: payment.room,
      tenant: payment.tenant?.name || "N/A",
      month: payment.month,
      amount: payment.totalAmount,
      status: payment.status,
      dueDate: payment.dueDate ? new Date(payment.dueDate).toLocaleDateString("vi-VN") : "N/A",
      paidDate: payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString("vi-VN") : null,
      paymentMethod: payment.paymentMethod,
    }));

    res.json({ success: true, data: { payments: formattedPayments } });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({ message: "Error fetching payments", error: error.message });
  }
});

// GET /api/payments/:id - Get single payment
router.get("/:id", protect, async (req, res) => {
  try {
    let payment = await Payment.findById(req.params.id)
      .populate("tenant", "name email phone")
      .populate("roomRef", "name landlord")
      .populate("property", "name");

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (req.user.role === "tenant" && payment.tenant?._id?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    if (req.user.role === "landlord") {
      const room = payment.roomRef || (await Room.findOne({ name: payment.room, landlord: req.user._id }));
      if (!room || room.landlord?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: "Access denied" });
      }
    }

    res.json({ success: true, data: { payment } });
  } catch (error) {
    console.error("Error fetching payment:", error);
    res.status(500).json({ message: "Error fetching payment", error: error.message });
  }
});

// POST /api/payments - Create new payment
router.post("/", protect, async (req, res) => {
  try {
    const payment = await Payment.create(req.body);
    res.status(201).json({ success: true, data: { payment }, message: "Payment created successfully" });
  } catch (error) {
    console.error("Error creating payment:", error);
    res.status(500).json({ message: "Error creating payment", error: error.message });
  }
});

// PUT /api/payments/:id - Update payment
router.put("/:id", protect, async (req, res) => {
  try {
    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    res.json({ success: true, data: { payment }, message: "Payment updated successfully" });
  } catch (error) {
    console.error("Error updating payment:", error);
    res.status(500).json({ message: "Error updating payment", error: error.message });
  }
});

// POST /api/payments/:id/pay - Mark payment as paid
router.post("/:id/pay", protect, async (req, res) => {
  try {
    const { paymentMethod, paymentDate } = req.body;

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    payment.status = "paid";
    payment.paidAmount = payment.totalAmount;
    payment.paymentMethod = paymentMethod || "cash";
    payment.paymentDate = paymentDate || new Date();
    await payment.save();

    res.json({ success: true, data: { payment }, message: "Payment marked as paid" });
  } catch (error) {
    console.error("Error marking payment as paid:", error);
    res.status(500).json({ message: "Error updating payment", error: error.message });
  }
});

// DELETE /api/payments/:id - Delete payment
router.delete("/:id", protect, async (req, res) => {
  try {
    const payment = await Payment.findByIdAndDelete(req.params.id);

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    res.json({ success: true, message: "Payment deleted successfully" });
  } catch (error) {
    console.error("Error deleting payment:", error);
    res.status(500).json({ message: "Error deleting payment", error: error.message });
  }
});

export default router;
