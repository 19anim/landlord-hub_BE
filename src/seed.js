import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.model.js";
import Property from "./models/Property.model.js";
import Room from "./models/Room.model.js";
import Maintenance from "./models/Maintenance.model.js";
import Payment from "./models/Payment.model.js";

dotenv.config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Clear existing data
    await User.deleteMany({});
    await Property.deleteMany({});
    await Room.deleteMany({});
    await Maintenance.deleteMany({});
    await Payment.deleteMany({});
    console.log("🗑️  Cleared existing data");

    // Create Landlord User
    const landlord = await User.create({
      name: "Nguyễn Văn Chủ",
      email: "test@test.com",
      password: "123456", // Will be hashed by pre-save hook
      phone: "0987654321",
      role: "landlord",
      address: "123 Đường ABC, Quận 1, TP.HCM",
    });
    console.log("👤 Created landlord user");

    // Create Tenant Users
    const tenants = await Promise.all([
      User.create({
        name: "Nguyễn Văn A",
        email: "nguyenvana@email.com",
        password: "123456",
        phone: "0901234567",
        role: "tenant",
        idCard: "001234567890",
      }),
      User.create({
        name: "Trần Thị B",
        email: "tranthib@email.com",
        password: "123456",
        phone: "0902345678",
        role: "tenant",
        idCard: "001234567891",
      }),
      User.create({
        name: "Lê Văn C",
        email: "levanc@email.com",
        password: "123456",
        phone: "0903456789",
        role: "tenant",
        idCard: "001234567892",
      }),
      User.create({
        name: "Phạm Thị D",
        email: "phamthid@email.com",
        password: "123456",
        phone: "0904567890",
        role: "tenant",
        idCard: "001234567893",
      }),
    ]);
    console.log("👥 Created 4 tenant users");

    // Create Property (Building)
    const property = await Property.create({
      owner: landlord._id,
      name: "Nhà trọ ABC",
      address: {
        street: "123 Đường ABC",
        ward: "Phường 1",
        district: "Quận 1",
        city: "TP.HCM",
        fullAddress: "123 Đường ABC, Phường 1, Quận 1, TP.HCM",
      },
      description: "Nhà trọ 2 tầng, 6 phòng, đầy đủ tiện nghi",
      totalRooms: 6,
      occupiedRooms: 4,
      amenities: ["Wifi", "Máy giặt chung", "Bãi đỗ xe", "Camera an ninh"],
      status: "active",
    });
    console.log("🏢 Created property (building)");

    // Create Rooms
    const rooms = await Room.insertMany([
      {
        name: "Phòng 101",
        property: property._id,
        landlord: landlord._id,
        tenant: tenants[0]._id,
        price: 2500000,
        deposit: 5000000,
        area: 25,
        capacity: 2,
        status: "occupied",
        floor: 1,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
        moveInDate: new Date("2025-01-01"),
        contractEndDate: new Date("2025-12-31"),
      },
      {
        name: "Phòng 102",
        property: property._id,
        landlord: landlord._id,
        tenant: tenants[1]._id,
        price: 2500000,
        deposit: 5000000,
        area: 25,
        capacity: 2,
        status: "occupied",
        floor: 1,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
        moveInDate: new Date("2025-02-01"),
        contractEndDate: new Date("2026-01-31"),
      },
      {
        name: "Phòng 103",
        property: property._id,
        landlord: landlord._id,
        price: 2500000,
        deposit: 5000000,
        area: 25,
        capacity: 2,
        status: "vacant",
        floor: 1,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
      },
      {
        name: "Phòng 104",
        property: property._id,
        landlord: landlord._id,
        tenant: tenants[2]._id,
        price: 2800000,
        deposit: 5600000,
        area: 30,
        capacity: 3,
        status: "occupied",
        floor: 1,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
        moveInDate: new Date("2025-03-01"),
        contractEndDate: new Date("2026-02-28"),
      },
      {
        name: "Phòng 201",
        property: property._id,
        landlord: landlord._id,
        tenant: tenants[3]._id,
        price: 2800000,
        deposit: 5600000,
        area: 30,
        capacity: 3,
        status: "occupied",
        floor: 2,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
        moveInDate: new Date("2025-01-15"),
        contractEndDate: new Date("2026-01-14"),
      },
      {
        name: "Phòng 202",
        property: property._id,
        landlord: landlord._id,
        price: 2800000,
        deposit: 5600000,
        area: 30,
        capacity: 3,
        status: "maintenance",
        floor: 2,
        electricPrice: 3500,
        waterPrice: 25000,
        servicePrice: 150000,
      },
    ]);
    console.log("🏠 Created 6 rooms");

    // Create Payments (Bills)
    const payments = await Payment.insertMany([
      {
        property: property._id,
        roomRef: rooms[0]._id,
        room: rooms[0].name,
        tenant: tenants[0]._id,
        month: "2025-05",
        dueDate: new Date("2025-05-05"),
        breakdown: {
          rent: 2500000,
          electricity: {
            usage: 120,
            rate: 3500,
            amount: 420000,
          },
          water: {
            usage: 8,
            rate: 25000,
            amount: 200000,
          },
          service: 150000,
        },
        totalAmount: 3270000,
        paidAmount: 3270000,
        status: "paid",
        paymentMethod: "bank_transfer",
        paymentDate: new Date("2025-05-05"),
      },
      {
        property: property._id,
        roomRef: rooms[1]._id,
        room: rooms[1].name,
        tenant: tenants[1]._id,
        month: "2025-05",
        dueDate: new Date("2025-05-05"),
        breakdown: {
          rent: 2500000,
          electricity: {
            usage: 100,
            rate: 3500,
            amount: 350000,
          },
          water: {
            usage: 6,
            rate: 25000,
            amount: 150000,
          },
          service: 150000,
        },
        totalAmount: 3150000,
        paidAmount: 3150000,
        status: "paid",
        paymentMethod: "cash",
        paymentDate: new Date("2025-05-03"),
      },
      {
        property: property._id,
        roomRef: rooms[3]._id,
        room: rooms[3].name,
        tenant: tenants[2]._id,
        month: "2025-05",
        dueDate: new Date("2025-05-05"),
        breakdown: {
          rent: 2800000,
          electricity: {
            usage: 150,
            rate: 3500,
            amount: 525000,
          },
          water: {
            usage: 10,
            rate: 25000,
            amount: 250000,
          },
          service: 150000,
        },
        totalAmount: 3725000,
        status: "overdue",
      },
      {
        property: property._id,
        roomRef: rooms[4]._id,
        room: rooms[4].name,
        tenant: tenants[3]._id,
        month: "2025-05",
        dueDate: new Date("2025-05-05"),
        breakdown: {
          rent: 2800000,
          electricity: {
            usage: 130,
            rate: 3500,
            amount: 455000,
          },
          water: {
            usage: 9,
            rate: 25000,
            amount: 225000,
          },
          service: 150000,
        },
        totalAmount: 3630000,
        paidAmount: 3630000,
        status: "paid",
        paymentMethod: "momo",
        paymentDate: new Date("2025-05-02"),
      },
      {
        property: property._id,
        roomRef: rooms[0]._id,
        room: rooms[0].name,
        tenant: tenants[0]._id,
        month: "2025-06",
        dueDate: new Date("2025-06-05"),
        breakdown: {
          rent: 2500000,
          electricity: {
            usage: 115,
            rate: 3500,
            amount: 402500,
          },
          water: {
            usage: 7,
            rate: 25000,
            amount: 175000,
          },
          service: 150000,
        },
        totalAmount: 3227500,
        status: "pending",
      },
      {
        property: property._id,
        roomRef: rooms[1]._id,
        room: rooms[1].name,
        tenant: tenants[1]._id,
        month: "2025-06",
        dueDate: new Date("2025-06-05"),
        breakdown: {
          rent: 2500000,
          electricity: {
            usage: 105,
            rate: 3500,
            amount: 367500,
          },
          water: {
            usage: 6,
            rate: 25000,
            amount: 150000,
          },
          service: 150000,
        },
        totalAmount: 3167500,
        status: "pending",
      },
    ]);
    console.log("💰 Created 6 payment records (bills)");

    // Create Maintenance Requests
    const maintenances = await Maintenance.insertMany([
      {
        property: property._id,
        roomRef: rooms[0]._id,
        room: rooms[0].name,
        reportedBy: tenants[0]._id,
        title: "Máy lạnh phòng ngủ kêu to",
        description: "Máy lạnh kêu to khi hoạt động, nhất là vào ban đêm. Tiếng kêu giống như tiếng rít hoặc tiếng ồn từ động cơ.",
        category: "Máy lạnh",
        priority: "Trung bình",
        status: "Đang sửa chữa",
        schedule: {
          date: new Date("2025-06-12"),
          time: "09:00 - 11:00",
          technician: "Minh",
          company: "Điện lạnh An Phát",
        },
        messages: [
          {
            sender: tenants[0]._id,
            senderName: "Nguyễn Văn A",
            message: "Máy kêu to từ tối qua, mong anh sắp xếp kiểm tra giúp.",
            timestamp: new Date("2025-06-08T10:21:00"),
          },
          {
            sender: landlord._id,
            senderName: "Nguyễn Văn Chủ",
            message: "Đã tiếp nhận. Mình sẽ liên hệ thợ và báo lịch sớm nhé.",
            timestamp: new Date("2025-06-08T14:15:00"),
          },
        ],
        checklist: [
          { task: "Kiểm tra hoạt động máy", completed: false },
          { task: "Vệ sinh lưới lọc", completed: false },
          { task: "Kiểm tra gas", completed: false },
          { task: "Kiểm tra ống thoát nước", completed: false },
          { task: "Chạy thử và bàn giao", completed: false },
        ],
      },
      {
        property: property._id,
        roomRef: rooms[4]._id,
        room: rooms[4].name,
        reportedBy: tenants[3]._id,
        title: "Vòi nước bồn rửa bát bị rò",
        description: "Vòi nước bồn rửa bát bị rò nước, nước chảy ra ngoài.",
        category: "Nước",
        priority: "Cao",
        status: "Hoàn thành",
        schedule: {
          date: new Date("2025-05-20"),
          technician: "Tuấn",
          company: "Sửa chữa nước Hoàng Anh",
        },
        completedAt: new Date("2025-05-20"),
        checklist: [
          { task: "Kiểm tra vòi nước", completed: true },
          { task: "Thay vòi mới", completed: true },
          { task: "Kiểm tra đường ống", completed: true },
          { task: "Chạy thử", completed: true },
        ],
      },
      {
        property: property._id,
        roomRef: rooms[5]._id,
        room: rooms[5].name,
        reportedBy: landlord._id,
        title: "Sơn lại tường phòng",
        description: "Tường phòng bị bong tróc, cần sơn lại trước khi cho thuê.",
        category: "Tường/Sơn",
        priority: "Không khẩn cấp",
        status: "Đang hẹn thợ",
        schedule: {
          date: new Date("2025-06-15"),
          time: "08:00 - 17:00",
          technician: "Đội sơn Minh Phát",
        },
        checklist: [
          { task: "Chuẩn bị mặt bằng", completed: false },
          { task: "Trét tường", completed: false },
          { task: "Sơn lớp lót", completed: false },
          { task: "Sơn hoàn thiện", completed: false },
          { task: "Vệ sinh", completed: false },
        ],
      },
    ]);
    console.log("🔧 Created 3 maintenance requests");

    console.log("\n✨ Seed data created successfully!");
    console.log("\n📊 Summary:");
    console.log(`   - 1 Landlord: ${landlord.email} / 123456`);
    console.log(`   - 4 Tenants`);
    console.log(`   - 1 Property (building)`);
    console.log(`   - 6 Rooms (4 occupied, 1 vacant, 1 maintenance)`);
    console.log(`   - 6 Payment records`);
    console.log(`   - 3 Maintenance requests`);
    console.log("\n🔐 Login credentials:");
    console.log(`   Email: test@test.com`);
    console.log(`   Password: 123456`);

    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    process.exit(1);
  }
};

seedData();
