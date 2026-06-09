import express from "express";
import mongoose from "mongoose";
import Room from "../models/Room.model.js";
import Payment from "../models/Payment.model.js";
import Property from "../models/Property.model.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// GET /api/rooms - Get all rooms
router.get("/", protect, async (req, res) => {
  try {
    const roomQuery =
      req.user.role === "tenant"
        ? { tenant: req.user._id }
        : { landlord: req.user._id };

    const rooms = await Room.find(roomQuery)
      .populate("tenant", "name email phone")
      .populate("property", "name")
      .sort({ createdAt: -1 });

    const roomIds = rooms.map((room) => room._id);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const unpaidPayments = await Payment.find({
      roomRef: { $in: roomIds },
      month: currentMonth,
      status: { $in: ["pending", "partial", "overdue"] },
    }).select("roomRef");
    const unpaidRoomIds = new Set(unpaidPayments.map((payment) => payment.roomRef?.toString()));

    // Format response to match frontend expectations
    const formattedRooms = rooms.map((room) => ({
      id: room._id,
      name: room.name,
      status: room.status,
      tenant: room.tenant?.name || null,
      tenantId: room.tenant?._id || null,
      tenantInfo: room.tenant || null,
      property: room.property?.name || null,
      propertyId: room.property?._id || null,
      rent: `${(room.price / 1000000).toFixed(1)}tr`,
      price: room.price,
      area: room.area,
      capacity: room.capacity,
      floor: room.floor,
      deposit: room.deposit,
      electricPrice: room.electricPrice,
      waterPrice: room.waterPrice,
      servicePrice: room.servicePrice,
      moveInDate: room.moveInDate,
      contractEndDate: room.contractEndDate,
      paid: !unpaidRoomIds.has(room._id.toString()),
    }));

    res.json({ success: true, data: { rooms: formattedRooms } });
  } catch (error) {
    console.error("Error fetching rooms:", error);
    res.status(500).json({ message: "Error fetching rooms", error: error.message });
  }
});

// GET /api/rooms/:id - Get single room
router.get("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid room id" });
    }

    const room = await Room.findOne({
      _id: req.params.id,
      ...(req.user.role === "tenant" ? { tenant: req.user._id } : { landlord: req.user._id }),
    })
      .populate("tenant", "name email phone idCard")
      .populate("property", "name address");

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.json({ success: true, data: { room } });
  } catch (error) {
    console.error("Error fetching room:", error);
    res.status(500).json({ message: "Error fetching room", error: error.message });
  }
});

// POST /api/rooms - Create new room
router.post("/", protect, async (req, res) => {
  try {
    let propertyId = req.body.property;

    if (!propertyId) {
      let property = await Property.findOne({ owner: req.user._id }).sort({ createdAt: 1 });
      if (!property) {
        property = await Property.create({
          owner: req.user._id,
          name: "Nhà trọ của tôi",
          address: {
            street: req.user.address || "Chưa cập nhật",
            city: "Chưa cập nhật",
            fullAddress: req.user.address || "Chưa cập nhật",
          },
        });
      }
      propertyId = property._id;
    }

    const roomData = {
      ...req.body,
      landlord: req.user._id,
      property: propertyId,
    };

    const room = await Room.create(roomData);
    res.status(201).json({ success: true, data: { room }, message: "Room created successfully" });
  } catch (error) {
    console.error("Error creating room:", error);
    res.status(500).json({ message: "Error creating room", error: error.message });
  }
});

// PUT /api/rooms/:id - Update room
router.put("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid room id" });
    }

    const room = await Room.findOneAndUpdate(
      { _id: req.params.id, landlord: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.json({ success: true, data: { room }, message: "Room updated successfully" });
  } catch (error) {
    console.error("Error updating room:", error);
    res.status(500).json({ message: "Error updating room", error: error.message });
  }
});

// DELETE /api/rooms/:id - Delete room
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid room id" });
    }

    const room = await Room.findOneAndDelete({
      _id: req.params.id,
      landlord: req.user._id,
    });

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.json({ success: true, message: "Room deleted successfully" });
  } catch (error) {
    console.error("Error deleting room:", error);
    res.status(500).json({ message: "Error deleting room", error: error.message });
  }
});

export default router;
