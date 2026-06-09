import mongoose from "mongoose";

const maintenanceSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    room: {
      type: String,
      required: true,
    },
    roomRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
    },
    title: {
      type: String,
      required: [true, "Vui lòng nhập tiêu đề"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Vui lòng mô tả vấn đề"],
    },
    category: {
      type: String,
      enum: ["Điện", "Nước", "Máy lạnh", "Tường/Sơn", "Cửa/Khóa", "Vệ sinh", "Khác"],
      required: true,
    },
    priority: {
      type: String,
      enum: ["Khẩn cấp", "Cao", "Trung bình", "Không khẩn cấp"],
      default: "Trung bình",
    },
    status: {
      type: String,
      enum: ["Mới tạo", "Đã tiếp nhận", "Đang hẹn thợ", "Đang sửa chữa", "Hoàn thành", "Đã hủy"],
      default: "Mới tạo",
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: {
      type: String,
      default: null,
    },
    images: [
      {
        url: String,
        publicId: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    schedule: {
      date: Date,
      time: String,
      technician: String,
      company: String,
    },
    checklist: [
      {
        task: String,
        completed: { type: Boolean, default: false },
      },
    ],
    messages: [
      {
        sender: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        senderName: String,
        message: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    cost: {
      type: Number,
      default: 0,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster queries
maintenanceSchema.index({ property: 1, status: 1 });
maintenanceSchema.index({ roomRef: 1, status: 1 });
maintenanceSchema.index({ reportedBy: 1 });

const Maintenance = mongoose.model("Maintenance", maintenanceSchema);

export default Maintenance;
