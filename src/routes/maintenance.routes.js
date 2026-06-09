import express from "express";
import {
  getMaintenances,
  getMaintenance,
  createMaintenance,
  updateMaintenance,
  addMessage,
  updateChecklistItem,
  deleteMaintenance,
} from "../controllers/maintenance.controller.js";
import { protect, authorize } from "../middleware/auth.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Get all maintenances & Create new maintenance
router.route("/").get(getMaintenances).post(createMaintenance);

// Get, Update, Delete specific maintenance
router
  .route("/:id")
  .get(getMaintenance)
  .put(updateMaintenance)
  .delete(authorize("landlord"), deleteMaintenance);

// Add message to maintenance
router.post("/:id/messages", addMessage);

// Update checklist item
router.put("/:id/checklist/:itemIndex", updateChecklistItem);

export default router;
