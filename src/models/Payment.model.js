import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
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
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: String,
      required: true, // Format: YYYY-MM
    },
    dueDate: {
      type: Date,
      required: true,
    },
    // Chi tiết hóa đơn
    breakdown: {
      rent: { type: Number, default: 0 }, // Tiền thuê phòng
      electricity: {
        previousReading: Number,
        currentReading: Number,
        usage: Number,
        rate: Number,
        amount: { type: Number, default: 0 },
      },
      water: {
        previousReading: Number,
        currentReading: Number,
        usage: Number,
        rate: Number,
        amount: { type: Number, default: 0 },
      },
      internet: { type: Number, default: 0 },
      parking: { type: Number, default: 0 },
      service: { type: Number, default: 0 },
      other: [
        {
          name: String,
          amount: Number,
        },
      ],
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "partial", "paid", "overdue"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "vietqr", "momo", "other"],
      default: null,
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
    },
    qrCode: {
      url: String,
      data: String,
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster queries
paymentSchema.index({ property: 1, month: 1 });
paymentSchema.index({ tenant: 1, status: 1 });
paymentSchema.index({ dueDate: 1 });

// Virtual for remaining balance
paymentSchema.virtual("balance").get(function () {
  return this.totalAmount - this.paidAmount;
});

// Ensure virtuals are included in JSON
paymentSchema.set("toJSON", { virtuals: true });
paymentSchema.set("toObject", { virtuals: true });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
