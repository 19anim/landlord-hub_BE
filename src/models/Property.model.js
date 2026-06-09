import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên nhà trọ"],
      trim: true,
    },
    address: {
      street: { type: String, required: true },
      ward: String,
      district: String,
      city: { type: String, required: true },
      fullAddress: String,
    },
    description: {
      type: String,
      trim: true,
    },
    images: [
      {
        url: String,
        publicId: String,
        caption: String,
      },
    ],
    totalRooms: {
      type: Number,
      default: 0,
    },
    occupiedRooms: {
      type: Number,
      default: 0,
    },
    amenities: [String],
    rules: [String],
    status: {
      type: String,
      enum: ["active", "inactive", "maintenance"],
      default: "active",
    },
  },
  {
    timestamps: true,
  },
);

// Virtual for occupancy rate
propertySchema.virtual("occupancyRate").get(function () {
  if (this.totalRooms === 0) return 0;
  return ((this.occupiedRooms / this.totalRooms) * 100).toFixed(2);
});

// Ensure virtuals are included in JSON
propertySchema.set("toJSON", { virtuals: true });
propertySchema.set("toObject", { virtuals: true });

const Property = mongoose.model("Property", propertySchema);

export default Property;
