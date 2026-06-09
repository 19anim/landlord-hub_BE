import express from "express";
import Room from "../models/Room.model.js";
import Payment from "../models/Payment.model.js";
import Maintenance from "../models/Maintenance.model.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// GET /api/dashboard/stats - Get dashboard statistics
router.get("/stats", protect, async (req, res) => {
  try {
    const roomQuery =
      req.user.role === "tenant"
        ? { tenant: req.user._id }
        : { landlord: req.user._id };
    const rooms = await Room.find(roomQuery).select("_id name property status contractEndDate");
    const roomIds = rooms.map((room) => room._id);
    const roomNames = rooms.map((room) => room.name);
    const propertyIds = [...new Set(rooms.map((room) => room.property?.toString()).filter(Boolean))];

    // Get total rooms
    const totalRooms = rooms.length;

    // Get occupied rooms
    const occupiedRooms = rooms.filter((room) => room.status === "occupied").length;

    // Calculate occupancy rate
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

    // Get current month revenue (paid payments)
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const paidPayments = await Payment.find({
      ...(req.user.role === "tenant"
        ? { tenant: req.user._id }
        : {
            $or: [
              { roomRef: { $in: roomIds } },
              { property: { $in: propertyIds } },
              { room: { $in: roomNames } },
            ],
          }),
      month: currentMonth,
      status: "paid",
    });
    const monthlyRevenue = paidPayments.reduce((sum, p) => sum + p.totalAmount, 0);

    // Get unpaid amount
    const unpaidPayments = await Payment.find({
      ...(req.user.role === "tenant"
        ? { tenant: req.user._id }
        : {
            $or: [
              { roomRef: { $in: roomIds } },
              { property: { $in: propertyIds } },
              { room: { $in: roomNames } },
            ],
          }),
      status: { $in: ["pending", "overdue"] },
    });
    const unpaidAmount = unpaidPayments.reduce((sum, p) => sum + p.totalAmount, 0);
    const unpaidCount = unpaidPayments.length;

    // Mock revenue growth (TODO: Calculate from historical data)
    const revenueGrowth = 12;

    const maintenanceOpen = await Maintenance.countDocuments({
      ...(req.user.role === "tenant"
        ? { reportedBy: req.user._id }
        : {
            $or: [
              { roomRef: { $in: roomIds } },
              { property: { $in: propertyIds } },
              { room: { $in: roomNames } },
            ],
          }),
      status: { $nin: ["Hoàn thành", "Đã hủy", "HoÃ n thÃ nh", "ÄÃ£ há»§y"] },
    });

    const contractEndingSoon = rooms.filter((room) => {
      if (!room.contractEndDate) return false;
      const threshold = new Date();
      threshold.setDate(threshold.getDate() + 60);
      return new Date(room.contractEndDate) <= threshold;
    }).length;

    res.json({
      success: true,
      data: {
      totalRooms,
      occupiedRooms,
      occupancyRate,
      monthlyRevenue,
      revenueGrowth,
      unpaidAmount,
      unpaidCount,
      maintenanceOpen,
      contractEndingSoon,
      },
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({ message: "Error fetching stats", error: error.message });
  }
});

// GET /api/dashboard/activities - Get recent activities
router.get("/activities", protect, async (req, res) => {
  try {
    const activities = [];

    // Get recent maintenance requests
    const rooms = await Room.find(
      req.user.role === "tenant" ? { tenant: req.user._id } : { landlord: req.user._id },
    ).select("_id name property");
    const roomIds = rooms.map((room) => room._id);
    const roomNames = rooms.map((room) => room.name);
    const propertyIds = [...new Set(rooms.map((room) => room.property?.toString()).filter(Boolean))];

    const recentMaintenance = await Maintenance.find(
      req.user.role === "tenant"
        ? { reportedBy: req.user._id }
        : {
            $or: [
              { roomRef: { $in: roomIds } },
              { property: { $in: propertyIds } },
              { room: { $in: roomNames } },
            ],
          },
    )
      .sort({ createdAt: -1 })
      .limit(3)
      .populate("reportedBy", "name")
      .populate("property");

    recentMaintenance.forEach((m) => {
      const date = new Date(m.createdAt);
      activities.push({
        date: `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}`,
        time: `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`,
        type: "maintenance",
        title: m.title,
        subtitle: `${m.room} - ${m.status}`,
      });
    });

    // Get upcoming payment due dates
    const upcomingPayments = await Payment.find({
      ...(req.user.role === "tenant"
        ? { tenant: req.user._id }
        : {
            $or: [
              { roomRef: { $in: roomIds } },
              { property: { $in: propertyIds } },
              { room: { $in: roomNames } },
            ],
          }),
      status: "pending",
      dueDate: { $gte: new Date() },
    })
      .sort({ dueDate: 1 })
      .limit(2)
      .populate("tenant", "name");

    upcomingPayments.forEach((p) => {
      const date = new Date(p.dueDate);
      activities.push({
        date: `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}`,
        time: "",
        type: "payment",
        title: "Đến hạn thanh toán tiền thuê",
        subtitle: `${p.room} - ${p.tenant?.name}`,
      });
    });

    // Sort by date
    activities.sort((a, b) => {
      const [dayA, monthA] = a.date.split("/");
      const [dayB, monthB] = b.date.split("/");
      const dateA = new Date(2025, parseInt(monthA) - 1, parseInt(dayA));
      const dateB = new Date(2025, parseInt(monthB) - 1, parseInt(dayB));
      return dateA - dateB;
    });

    res.json({ success: true, data: { activities: activities.slice(0, 6) } });
  } catch (error) {
    console.error("Error fetching activities:", error);
    res.status(500).json({ message: "Error fetching activities", error: error.message });
  }
});

export default router;
