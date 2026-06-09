import express from "express";
import TenantApplication from "../models/TenantApplication.model.js";
import Room from "../models/Room.model.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

const applicationStatusLabel = {
  pending: "Chờ duyệt",
  profiling: "Đang làm hồ sơ",
  approved: "Đã duyệt",
  contract_signed: "Đã ký hợp đồng",
  move_in: "Đã nhận phòng",
  rejected: "Đã từ chối",
  cancelled: "Đã hủy",
};

router.get("/", async (req, res) => {
  const query =
    req.user.role === "landlord"
      ? { landlord: req.user._id }
      : { tenant: req.user._id };

  const applications = await TenantApplication.find(query)
    .populate("tenant", "name email phone avatar address idCard")
    .populate("landlord", "name email phone avatar address")
    .populate("property", "name address")
    .populate("room", "name price area status")
    .sort({ createdAt: -1 });

  res.json({ success: true, data: { applications } });
});

router.post("/", async (req, res) => {
  const { landlord, property, room, message } = req.body;

  if (req.user.role !== "tenant") {
    return res.status(403).json({
      success: false,
      message: "Chỉ người thuê mới có thể gửi yêu cầu thuê phòng",
    });
  }

  if (!landlord) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng chọn chủ nhà",
    });
  }

  if (room) {
    const selectedRoom = await Room.findOne({ _id: room, landlord, status: "vacant" });
    if (!selectedRoom) {
      return res.status(400).json({
        success: false,
        message: "Phòng không còn trống hoặc không thuộc chủ nhà đã chọn",
      });
    }
  }

  const existing = await TenantApplication.findOne({
    tenant: req.user._id,
    landlord,
    room: room || null,
    status: "pending",
  });

  if (existing) {
    return res.status(400).json({
      success: false,
      message: "Bạn đã gửi yêu cầu đang chờ duyệt cho lựa chọn này",
    });
  }

  const application = await TenantApplication.create({
    tenant: req.user._id,
    landlord,
    property,
    room,
    message,
  });

  const populated = await TenantApplication.findById(application._id)
    .populate("tenant", "name email phone avatar address idCard")
    .populate("landlord", "name email phone avatar address")
    .populate("property", "name address")
    .populate("room", "name price area status");

  res.status(201).json({
    success: true,
    message: "Đã gửi yêu cầu thuê phòng",
    data: { application: populated },
  });
});

router.post("/:id/approve", async (req, res) => {
  if (req.user.role !== "landlord") {
    return res.status(403).json({ success: false, message: "Chỉ chủ nhà được duyệt yêu cầu" });
  }

  const application = await TenantApplication.findOne({
    _id: req.params.id,
    landlord: req.user._id,
    status: "pending",
  });

  if (!application) {
    return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu đang chờ duyệt" });
  }

  if (!application.room) {
    return res.status(400).json({ success: false, message: "Yêu cầu chưa chọn phòng cụ thể" });
  }

  const room = await Room.findOne({
    _id: application.room,
    landlord: req.user._id,
    status: "vacant",
  });

  if (!room) {
    return res.status(400).json({ success: false, message: "Phòng không còn trống" });
  }

  room.tenant = application.tenant;
  room.status = "reserved";
  await room.save();

  application.status = "profiling";
  application.contactUnlocked = true;
  application.reviewedAt = new Date();
  await application.save();

  await TenantApplication.updateMany(
    { room: room._id, status: "pending", _id: { $ne: application._id } },
    { status: "rejected", reviewedAt: new Date() },
  );

  res.json({
    success: true,
    message: "Đã duyệt yêu cầu và gán người thuê vào phòng",
    data: { application, room },
  });
});

router.post("/:id/status", async (req, res) => {
  if (req.user.role !== "landlord") {
    return res.status(403).json({ success: false, message: "Chỉ chủ nhà được cập nhật hồ sơ thuê" });
  }

  const { status, contractMode, note, document } = req.body;
  const allowedStatuses = ["profiling", "contract_signed", "move_in", "cancelled"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: "Trạng thái hồ sơ không hợp lệ" });
  }

  const application = await TenantApplication.findOne({
    _id: req.params.id,
    landlord: req.user._id,
    status: { $in: ["profiling", "approved", "contract_signed", "move_in"] },
  });

  if (!application) {
    return res.status(404).json({ success: false, message: "Không tìm thấy hồ sơ thuê đang xử lý" });
  }

  const room = application.room
    ? await Room.findOne({ _id: application.room, landlord: req.user._id })
    : null;

  if (status === "move_in" && room) {
    room.status = "occupied";
    room.tenant = application.tenant;
    room.moveInDate = room.moveInDate || new Date();
    await room.save();
  }

  if (status === "cancelled" && room && room.tenant?.toString() === application.tenant.toString()) {
    room.status = "vacant";
    room.tenant = undefined;
    room.moveInDate = undefined;
    await room.save();
  }

  application.status = status;
  application.contactUnlocked = status !== "cancelled";
  if (contractMode) application.contractMode = contractMode;
  if (note) application.notes = note;
  if (document?.label || document?.url || document?.note) {
    application.documents.push({
      ...document,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    });
  }
  await application.save();

  const populated = await TenantApplication.findById(application._id)
    .populate("tenant", "name email phone avatar address idCard")
    .populate("landlord", "name email phone avatar address")
    .populate("property", "name address")
    .populate("room", "name price area status");

  res.json({
    success: true,
    message: `Đã cập nhật hồ sơ: ${applicationStatusLabel[status]}`,
    data: { application: populated, room },
  });
});

router.post("/:id/reject", async (req, res) => {
  if (req.user.role !== "landlord") {
    return res.status(403).json({ success: false, message: "Chỉ chủ nhà được từ chối yêu cầu" });
  }

  const application = await TenantApplication.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id, status: "pending" },
    { status: "rejected", reviewedAt: new Date() },
    { new: true },
  );

  if (!application) {
    return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu đang chờ duyệt" });
  }

  res.json({ success: true, message: "Đã từ chối yêu cầu", data: { application } });
});

export default router;
