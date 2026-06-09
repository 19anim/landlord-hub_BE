import mongoose from "mongoose";

const tenantApplicationSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    landlord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
    },
    message: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "profiling", "approved", "contract_signed", "move_in", "rejected", "cancelled"],
      default: "pending",
    },
    contactUnlocked: {
      type: Boolean,
      default: false,
    },
    contractMode: {
      type: String,
      enum: ["online", "offline", "hybrid"],
      default: "offline",
    },
    documents: [
      {
        label: String,
        url: String,
        note: String,
        uploadedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    notes: {
      type: String,
      trim: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

tenantApplicationSchema.index({ tenant: 1, status: 1 });
tenantApplicationSchema.index({ landlord: 1, status: 1 });
tenantApplicationSchema.index({ room: 1, status: 1 });

const TenantApplication = mongoose.model("TenantApplication", tenantApplicationSchema);

export default TenantApplication;
