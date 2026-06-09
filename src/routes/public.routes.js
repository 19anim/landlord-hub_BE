import express from "express";
import Property from "../models/Property.model.js";
import Room from "../models/Room.model.js";
import User from "../models/User.model.js";

const router = express.Router();

const searchLandlords = async (req, res) => {
  const { q = "" } = req.query;
  const query = {
    role: "landlord",
    isActive: true,
    ...(q
      ? {
          $or: [
            { name: new RegExp(q, "i") },
            { email: new RegExp(q, "i") },
            { phone: new RegExp(q, "i") },
          ],
        }
      : {}),
  };

  const landlords = await User.find(query)
    .select("name email phone avatar address")
    .limit(20)
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { landlords } });
};

router.get("/landlords/search", searchLandlords);
router.get("/search", searchLandlords);

router.get("/rooms", async (req, res) => {
  const { landlordId, status = "vacant" } = req.query;
  const query = {
    ...(landlordId ? { landlord: landlordId } : {}),
    ...(status ? { status } : {}),
  };

  const rooms = await Room.find(query)
    .populate("landlord", "name phone email")
    .populate("property", "name address")
    .sort({ price: 1 })
    .limit(50);

  res.json({ success: true, data: { rooms } });
});

router.get("/properties", async (req, res) => {
  const { landlordId } = req.query;
  const properties = await Property.find({
    ...(landlordId ? { owner: landlordId } : {}),
    status: "active",
  })
    .populate("owner", "name phone email")
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ success: true, data: { properties } });
});

export default router;
