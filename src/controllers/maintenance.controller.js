import Maintenance from "../models/Maintenance.model.js";
import Property from "../models/Property.model.js";
import Room from "../models/Room.model.js";

// @desc    Get all maintenance requests
// @route   GET /api/maintenance
// @access  Private
export const getMaintenances = async (req, res) => {
  try {
    const { property, status, priority, page = 1, limit = 10 } = req.query;

    const query = {};

    // Filter by property if provided
    if (property) {
      query.property = property;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by priority
    if (priority) {
      query.priority = priority;
    }

    // If user is landlord, only show their properties' maintenance
    if (req.user.role === "landlord") {
      const properties = await Property.find({ owner: req.user.id });
      const propertyIds = properties.map((p) => p._id);
      query.property = { $in: propertyIds };
    }

    // If user is tenant, only show their reported maintenance
    if (req.user.role === "tenant") {
      query.reportedBy = req.user.id;
    }

    const maintenances = await Maintenance.find(query)
      .populate("property", "name address")
      .populate("reportedBy", "name phone email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Maintenance.countDocuments(query);

    res.json({
      success: true,
      data: {
        maintenances,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        total: count,
      },
    });
  } catch (error) {
    console.error("Get maintenances error:", error);
    res.status(500).json({
      success: false,
      message: "Lấy danh sách yêu cầu thất bại",
      error: error.message,
    });
  }
};

// @desc    Get single maintenance request
// @route   GET /api/maintenance/:id
// @access  Private
export const getMaintenance = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id)
      .populate("property", "name address")
      .populate("reportedBy", "name phone email")
      .populate("messages.sender", "name avatar");

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy yêu cầu",
      });
    }

    res.json({
      success: true,
      data: {
        maintenance,
      },
    });
  } catch (error) {
    console.error("Get maintenance error:", error);
    res.status(500).json({
      success: false,
      message: "Lấy thông tin yêu cầu thất bại",
      error: error.message,
    });
  }
};

// @desc    Create maintenance request
// @route   POST /api/maintenance
// @access  Private
export const createMaintenance = async (req, res) => {
  try {
    const { property, room, roomRef, title, description, category, priority, images } = req.body;
    let selectedRoom = null;
    let propertyId = property;
    let roomName = room;

    if (roomRef) {
      selectedRoom = await Room.findOne({
        _id: roomRef,
        ...(req.user.role === "tenant" ? { tenant: req.user._id } : { landlord: req.user._id }),
      });

      if (!selectedRoom) {
        return res.status(400).json({
          success: false,
          message: "Phòng không hợp lệ hoặc bạn không có quyền gửi yêu cầu cho phòng này",
        });
      }

      propertyId = selectedRoom.property;
      roomName = selectedRoom.name;
    }

    if (!propertyId || !roomName) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn phòng hoặc cung cấp đầy đủ nhà trọ/phòng",
      });
    }

    const maintenance = await Maintenance.create({
      property: propertyId,
      room: roomName,
      roomRef: selectedRoom?._id || roomRef,
      title,
      description,
      category,
      priority: priority || "Trung bình",
      reportedBy: req.user.id,
      images: images || [],
    });

    const populatedMaintenance = await Maintenance.findById(maintenance._id)
      .populate("property", "name address")
      .populate("reportedBy", "name phone email");

    res.status(201).json({
      success: true,
      message: "Tạo yêu cầu thành công",
      data: {
        maintenance: populatedMaintenance,
      },
    });
  } catch (error) {
    console.error("Create maintenance error:", error);
    res.status(500).json({
      success: false,
      message: "Tạo yêu cầu thất bại",
      error: error.message,
    });
  }
};

// @desc    Update maintenance request
// @route   PUT /api/maintenance/:id
// @access  Private
export const updateMaintenance = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id);

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy yêu cầu",
      });
    }

    const { status, priority, assignedTo, schedule, checklist, cost, completedAt } = req.body;

    if (status) maintenance.status = status;
    if (priority) maintenance.priority = priority;
    if (assignedTo) maintenance.assignedTo = assignedTo;
    if (schedule) maintenance.schedule = schedule;
    if (checklist) maintenance.checklist = checklist;
    if (cost !== undefined) maintenance.cost = cost;
    if (completedAt) maintenance.completedAt = completedAt;

    await maintenance.save();

    const updatedMaintenance = await Maintenance.findById(maintenance._id)
      .populate("property", "name address")
      .populate("reportedBy", "name phone email");

    res.json({
      success: true,
      message: "Cập nhật yêu cầu thành công",
      data: {
        maintenance: updatedMaintenance,
      },
    });
  } catch (error) {
    console.error("Update maintenance error:", error);
    res.status(500).json({
      success: false,
      message: "Cập nhật yêu cầu thất bại",
      error: error.message,
    });
  }
};

// @desc    Add message to maintenance
// @route   POST /api/maintenance/:id/messages
// @access  Private
export const addMessage = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id);

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy yêu cầu",
      });
    }

    const { message } = req.body;

    maintenance.messages.push({
      sender: req.user.id,
      senderName: req.user.name,
      message,
      timestamp: new Date(),
    });

    await maintenance.save();

    const updatedMaintenance = await Maintenance.findById(maintenance._id)
      .populate("property", "name address")
      .populate("reportedBy", "name phone email")
      .populate("messages.sender", "name avatar");

    res.json({
      success: true,
      message: "Đã gửi tin nhắn",
      data: {
        maintenance: updatedMaintenance,
      },
    });
  } catch (error) {
    console.error("Add message error:", error);
    res.status(500).json({
      success: false,
      message: "Gửi tin nhắn thất bại",
      error: error.message,
    });
  }
};

// @desc    Update checklist item
// @route   PUT /api/maintenance/:id/checklist/:itemIndex
// @access  Private
export const updateChecklistItem = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id);

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy yêu cầu",
      });
    }

    const { itemIndex } = req.params;
    const { completed } = req.body;

    if (!maintenance.checklist || itemIndex >= maintenance.checklist.length) {
      return res.status(400).json({
        success: false,
        message: "Checklist item không hợp lệ",
      });
    }

    maintenance.checklist[itemIndex].completed = completed;
    await maintenance.save();

    res.json({
      success: true,
      message: "Cập nhật checklist thành công",
      data: {
        maintenance,
      },
    });
  } catch (error) {
    console.error("Update checklist error:", error);
    res.status(500).json({
      success: false,
      message: "Cập nhật checklist thất bại",
      error: error.message,
    });
  }
};

// @desc    Delete maintenance request
// @route   DELETE /api/maintenance/:id
// @access  Private (Landlord only)
export const deleteMaintenance = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id);

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy yêu cầu",
      });
    }

    await maintenance.deleteOne();

    res.json({
      success: true,
      message: "Xóa yêu cầu thành công",
    });
  } catch (error) {
    console.error("Delete maintenance error:", error);
    res.status(500).json({
      success: false,
      message: "Xóa yêu cầu thất bại",
      error: error.message,
    });
  }
};
