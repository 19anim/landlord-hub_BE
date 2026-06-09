import express from "express";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.get("/", async (req, res) => {
  res.json({
    success: true,
    data: {
      settings: req.user.preferences || {},
      profile: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        avatar: req.user.avatar,
        idCard: req.user.idCard,
        address: req.user.address,
      },
    },
  });
});

router.put("/", async (req, res) => {
  const { pricing, payment } = req.body;
  const current = req.user.preferences?.toObject
    ? req.user.preferences.toObject()
    : req.user.preferences || {};

  req.user.preferences = {
    pricing: {
      ...(current.pricing || {}),
      ...pricing,
    },
    payment: {
      ...(current.payment || {}),
      ...payment,
    },
  };

  await req.user.save();

  res.json({
    success: true,
    message: "Cập nhật cài đặt thành công",
    data: {
      settings: req.user.preferences,
    },
  });
});

export default router;
