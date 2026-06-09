import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên phòng"],
      trim: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },
    landlord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    price: {
      type: Number,
      required: [true, "Vui lòng nhập giá thuê"],
    },
    deposit: {
      type: Number,
      default: 0,
    },
    area: {
      type: Number,
      required: [true, "Vui lòng nhập diện tích"],
    },
    capacity: {
      type: Number,
      default: 2,
    },
    status: {
      type: String,
      enum: ["vacant", "reserved", "occupied", "maintenance"],
      default: "vacant",
    },
    floor: {
      type: Number,
    },
    electricPrice: {
      type: Number,
      default: 3500,
    },
    waterPrice: {
      type: Number,
      default: 25000,
    },
    servicePrice: {
      type: Number,
      default: 0,
    },
    moveInDate: {
      type: Date,
    },
    contractEndDate: {
      type: Date,
    },
    amenities: [String],
    images: [
      {
        url: String,
        publicId: String,
        caption: String,
      },
    ],
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
roomSchema.index({ property: 1, status: 1 });
roomSchema.index({ landlord: 1 });
roomSchema.index({ tenant: 1 });

const Room = mongoose.model("Room", roomSchema);

export default Room;
