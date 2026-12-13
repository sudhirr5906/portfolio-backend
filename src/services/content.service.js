import crypto from "node:crypto";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from "../helpers/queryHelper.js";
import { triggerFrontendRevalidation } from "../helpers/revalidateHelper.js";
import { ContactMessage } from "../models/ContactMessage.model.js";
import { Experience } from "../models/Experience.model.js";
import { Service } from "../models/Service.model.js";
import { Skill } from "../models/Skill.model.js";
import { Testimonial } from "../models/Testimonial.model.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

// --- Skills ---
export const listSkills = async (query = {}, { isAdmin = false } = {}) => {
  const filter = {};
  if (!isAdmin) {
    filter.isEnabled = true;
  } else if (query.isEnabled !== undefined) {
    filter.isEnabled = query.isEnabled === "true";
  }
  if (query.category && query.category !== "all") {
    filter.category = query.category;
  }
  return Skill.find(filter).sort({ displayOrder: 1, name: 1 }).lean();
};

export const createSkill = async (payload) => {
  const created = await Skill.create(payload);
  triggerFrontendRevalidation();
  return created;
};

export const updateSkill = async (id, payload) => {
  const updated = await Skill.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) throw new AppError(HTTP_STATUS.NOT_FOUND, "Skill not found");
  triggerFrontendRevalidation();
  return updated;
};

export const deleteSkill = async (id) => {
  const deleted = await Skill.findByIdAndDelete(id).lean();
  if (!deleted) throw new AppError(HTTP_STATUS.NOT_FOUND, "Skill not found");
  triggerFrontendRevalidation();
  return deleted;
};

// --- Experiences ---
export const listExperiences = async () => {
  return Experience.find().sort({ displayOrder: 1, startDate: -1 }).lean();
};

export const createExperience = async (payload) => {
  const created = await Experience.create(payload);
  triggerFrontendRevalidation();
  return created;
};

export const updateExperience = async (id, payload) => {
  const updated = await Experience.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Experience record not found");
  }
  triggerFrontendRevalidation();
  return updated;
};

export const deleteExperience = async (id) => {
  const deleted = await Experience.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Experience record not found");
  }
  triggerFrontendRevalidation();
  return deleted;
};

// --- Services ---
export const listServices = async ({ isAdmin = false } = {}) => {
  const filter = isAdmin ? {} : { isEnabled: true };
  return Service.find(filter).sort({ displayOrder: 1 }).lean();
};

export const createService = async (payload) => {
  const slug = slugify(payload.slug || payload.title);
  const created = await Service.create({ ...payload, slug });
  triggerFrontendRevalidation();
  return created;
};

export const updateService = async (id, payload) => {
  const next = { ...payload };
  if (payload.slug || payload.title) {
    next.slug = slugify(payload.slug || payload.title);
  }
  const updated = await Service.findByIdAndUpdate(id, next, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) throw new AppError(HTTP_STATUS.NOT_FOUND, "Service not found");
  triggerFrontendRevalidation();
  return updated;
};

export const deleteService = async (id) => {
  const deleted = await Service.findByIdAndDelete(id).lean();
  if (!deleted) throw new AppError(HTTP_STATUS.NOT_FOUND, "Service not found");
  triggerFrontendRevalidation();
  return deleted;
};

// --- Testimonials ---
export const listTestimonials = async ({ isAdmin = false } = {}) => {
  const filter = isAdmin ? {} : { isApproved: true, isPublished: true };
  return Testimonial.find(filter).sort({ displayOrder: 1, createdAt: -1 }).lean();
};

export const createTestimonial = async (payload) => {
  const created = await Testimonial.create(payload);
  triggerFrontendRevalidation();
  return created;
};

export const updateTestimonial = async (id, payload) => {
  const updated = await Testimonial.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Testimonial not found");
  }
  triggerFrontendRevalidation();
  return updated;
};

export const deleteTestimonial = async (id) => {
  const deleted = await Testimonial.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Testimonial not found");
  }
  triggerFrontendRevalidation();
  return deleted;
};

// --- Contact Messages ---
export const submitContactMessage = async (payload, clientIp = "") => {
  // Honeypot check: bots often fill hidden fields like "website"
  if (payload.website && payload.website.trim().length > 0) {
    return { ignored: true };
  }

  const ipHash = clientIp
    ? crypto.createHash("sha256").update(clientIp).digest("hex").slice(0, 16)
    : "";

  const message = await ContactMessage.create({
    name: payload.name,
    email: payload.email,
    subject: payload.subject,
    projectType: payload.projectType || "General Inquiry",
    projectBudget: payload.projectBudget || "",
    message: payload.message,
    ipHash,
  });

  return {
    id: message._id.toString(),
    createdAt: message.createdAt,
  };
};

export const listMessages = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.isRead === "true") filter.isRead = true;
  if (query.isRead === "false") filter.isRead = false;

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ name: regex }, { email: regex }, { subject: regex }];
  }

  const [messages, totalRecords] = await Promise.all([
    ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContactMessage.countDocuments(filter),
  ]);

  return {
    messages,
    pagination: buildPaginationMeta({ page, limit, totalRecords }),
  };
};

export const getMessageById = async (id) => {
  const message = await ContactMessage.findById(id).lean();
  if (!message) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Message not found");
  }
  return message;
};

export const updateMessageReadStatus = async (id, { isRead }) => {
  const updated = await ContactMessage.findByIdAndUpdate(
    id,
    { isRead },
    { new: true }
  ).lean();
  if (!updated) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Message not found");
  }
  return updated;
};

export const deleteMessage = async (id) => {
  const deleted = await ContactMessage.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Message not found");
  }
  return deleted;
};
