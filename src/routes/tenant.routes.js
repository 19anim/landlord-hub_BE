import express from "express";
import User from "../models/User.model.js";
import Room from "../models/Room.model.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// GET /api/tenants - Get all tenants
router.get("/", protect, async (req, res) => {
  try {
    const query =
      req.user.role === "tenant"
        ? { tenant: req.user._id }
        : { landlord: req.user._id, tenant: { $ne: null } };

    const rooms = await Room.find(query)
      .populate("tenant", "name email phone idCard")
      .sort({ createdAt: -1 });

    // Format response
    const tenants = rooms.map((room) => {
      const tenant = room.tenant;
      const moveInDate = room.moveInDate ? new Date(room.moveInDate) : null;
      const contractEnd = room.contractEndDate ? new Date(room.contractEndDate) : null;
      
      // Check if contract is ending soon (within 3 months)
      let status = "active";
      if (contractEnd) {
        const threeMonthsFromNow = new Date();
        threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
        if (contractEnd <= threeMonthsFromNow) {
          status = "ending_soon";
        }
      }

      return {
        id: tenant._id,
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email,
        room: room.name,
        roomId: room._id,
        moveInDate: moveInDate ? moveInDate.toLocaleDateString("vi-VN") : "N/A",
        contractEnd: contractEnd ? contractEnd.toLocaleDateString("vi-VN") : "N/A",
        deposit: `${(room.deposit / 1000000).toFixed(1)}tr`,
        depositAmount: room.deposit,
        status,
        idCard: tenant.idCard || "N/A",
        avatar: null,
      };
    });

    res.json({ success: true, data: { tenants } });
  } catch (error) {
    console.error("Error fetching tenants:", error);
    res.status(500).json({ message: "Error fetching tenants", error: error.message });
  }
});

// GET /api/tenants/:id - Get single tenant
router.get("/:id", protect, async (req, res) => {
  try {
    const tenant = await User.findById(req.params.id).select("-password");

    if (!tenant || tenant.role !== "tenant") {
      return res.status(404).json({ message: "Tenant not found" });
    }

    // Find room for this tenant
    const room = await Room.findOne({
      tenant: tenant._id,
      ...(req.user.role === "tenant" ? { tenant: req.user._id } : { landlord: req.user._id }),
    }).populate("property", "name address");

    if (!room) {
      return res.status(404).json({ message: "Tenant not associated with any room" });
    }

    res.json({
      success: true,
      data: {
        tenant: {
          ...tenant.toObject(),
          room: room.name,
          roomId: room._id,
          property: room.property,
          moveInDate: room.moveInDate,
          contractEndDate: room.contractEndDate,
          deposit: room.deposit,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching tenant:", error);
    res.status(500).json({ message: "Error fetching tenant", error: error.message });
  }
});

// POST /api/tenants - Create new tenant
router.post("/", protect, async (req, res) => {
  try {
    const { name, email, phone, idCard, roomId, moveInDate, contractEndDate, deposit } = req.body;

    // Check if room exists and belongs to landlord
    const room = await Room.findOne({ _id: roomId, landlord: req.user._id });
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    if (room.tenant) {
      return res.status(400).json({ message: "Room is already occupied" });
    }

    // Create tenant user
    const tenant = await User.create({
      name,
      email,
      phone,
      idCard,
      role: "tenant",
      password: "123456", // Default password
    });

    // Update room with tenant info
    room.tenant = tenant._id;
    room.status = "occupied";
    room.moveInDate = moveInDate;
    room.contractEndDate = contractEndDate;
    if (deposit) room.deposit = deposit;
    await room.save();

    res.status(201).json({
      success: true,
      message: "Tenant created successfully",
      data: { tenant, room },
    });
  } catch (error) {
    console.error("Error creating tenant:", error);
    res.status(500).json({ message: "Error creating tenant", error: error.message });
  }
});

// PUT /api/tenants/:id - Update tenant
router.put("/:id", protect, async (req, res) => {
  try {
    const { name, email, phone, idCard } = req.body;

    const tenant = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, phone, idCard },
      { new: true, runValidators: true }
    ).select("-password");

    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    res.json({ success: true, data: { tenant }, message: "Tenant updated successfully" });
  } catch (error) {
    console.error("Error updating tenant:", error);
    res.status(500).json({ message: "Error updating tenant", error: error.message });
  }
});

// DELETE /api/tenants/:id - Remove tenant (mark room as vacant)
router.delete("/:id", protect, async (req, res) => {
  try {
    const tenant = await User.findById(req.params.id);
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    // Find and update room
    const room = await Room.findOne({
      tenant: tenant._id,
      landlord: req.user._id,
    });

    if (room) {
      room.tenant = null;
      room.status = "vacant";
      room.moveInDate = null;
      room.contractEndDate = null;
      await room.save();
    }

    // Deactivate tenant account instead of deleting
    tenant.isActive = false;
    await tenant.save();

    res.json({ success: true, message: "Tenant removed successfully" });
  } catch (error) {
    console.error("Error removing tenant:", error);
    res.status(500).json({ message: "Error removing tenant", error: error.message });
  }
});

export default router;
