import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as contentService from "../services/content.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Skills
export const getPublicSkills = asyncHandler(async (req, res) => {
  const skills = await contentService.listSkills(req.query, { isAdmin: false });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { skills },
    "Skills fetched successfully"
  );
});

export const getAdminSkills = asyncHandler(async (req, res) => {
  const skills = await contentService.listSkills(req.query, { isAdmin: true });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { skills },
    "Skills fetched successfully"
  );
});

export const createSkill = asyncHandler(async (req, res) => {
  const skill = await contentService.createSkill(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { skill },
    "Skill created successfully"
  );
});

export const updateSkill = asyncHandler(async (req, res) => {
  const skill = await contentService.updateSkill(req.params.id, req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { skill },
    "Skill updated successfully"
  );
});

export const deleteSkill = asyncHandler(async (req, res) => {
  await contentService.deleteSkill(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, null, "Skill deleted successfully");
});

// Experiences
export const getExperiences = asyncHandler(async (_req, res) => {
  const experiences = await contentService.listExperiences();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { experiences },
    "Experiences fetched successfully"
  );
});

export const createExperience = asyncHandler(async (req, res) => {
  const experience = await contentService.createExperience(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { experience },
    "Experience created successfully"
  );
});

export const updateExperience = asyncHandler(async (req, res) => {
  const experience = await contentService.updateExperience(
    req.params.id,
    req.body
  );
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { experience },
    "Experience updated successfully"
  );
});

export const deleteExperience = asyncHandler(async (req, res) => {
  await contentService.deleteExperience(req.params.id);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    null,
    "Experience deleted successfully"
  );
});

// Services
export const getPublicServices = asyncHandler(async (_req, res) => {
  const services = await contentService.listServices({ isAdmin: false });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { services },
    "Services fetched successfully"
  );
});

export const getAdminServices = asyncHandler(async (_req, res) => {
  const services = await contentService.listServices({ isAdmin: true });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { services },
    "Services fetched successfully"
  );
});

export const createService = asyncHandler(async (req, res) => {
  const service = await contentService.createService(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { service },
    "Service created successfully"
  );
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await contentService.updateService(req.params.id, req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { service },
    "Service updated successfully"
  );
});

export const deleteService = asyncHandler(async (req, res) => {
  await contentService.deleteService(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, null, "Service deleted successfully");
});

// Testimonials
export const getPublicTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await contentService.listTestimonials({
    isAdmin: false,
  });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { testimonials },
    "Testimonials fetched successfully"
  );
});

export const getAdminTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await contentService.listTestimonials({ isAdmin: true });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { testimonials },
    "Testimonials fetched successfully"
  );
});

export const createTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await contentService.createTestimonial(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { testimonial },
    "Testimonial created successfully"
  );
});

export const updateTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await contentService.updateTestimonial(
    req.params.id,
    req.body
  );
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { testimonial },
    "Testimonial updated successfully"
  );
});

export const deleteTestimonial = asyncHandler(async (req, res) => {
  await contentService.deleteTestimonial(req.params.id);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    null,
    "Testimonial deleted successfully"
  );
});

// Contact Messages
export const submitContact = asyncHandler(async (req, res) => {
  const result = await contentService.submitContactMessage(req.body, req.ip);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    result.ignored ? null : { submission: result },
    "Your message has been sent successfully"
  );
});

export const getAdminMessages = asyncHandler(async (req, res) => {
  const data = await contentService.listMessages(req.query);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    data,
    "Messages fetched successfully"
  );
});

export const getAdminMessageById = asyncHandler(async (req, res) => {
  const message = await contentService.getMessageById(req.params.id);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { message },
    "Message fetched successfully"
  );
});

export const updateAdminMessage = asyncHandler(async (req, res) => {
  const message = await contentService.updateMessageReadStatus(
    req.params.id,
    req.body
  );
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { message },
    "Message updated successfully"
  );
});

export const deleteAdminMessage = asyncHandler(async (req, res) => {
  await contentService.deleteMessage(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, null, "Message deleted successfully");
});
