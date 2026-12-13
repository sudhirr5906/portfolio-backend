import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as projectService from "../services/project.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPublicProjects = asyncHandler(async (req, res) => {
  const data = await projectService.listProjects(req.query, { isAdmin: false });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    data,
    "Projects fetched successfully"
  );
});

export const getPublicProjectBySlug = asyncHandler(async (req, res) => {
  const data = await projectService.getProjectBySlug(req.params.slug);
  return sendSuccess(res, HTTP_STATUS.OK, data, "Project fetched successfully");
});

export const getAdminProjects = asyncHandler(async (req, res) => {
  const data = await projectService.listProjects(req.query, { isAdmin: true });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    data,
    "Projects fetched successfully"
  );
});

export const getAdminProjectById = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { project },
    "Project fetched successfully"
  );
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { project },
    "Project created successfully"
  );
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(req.params.id, req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { project },
    "Project updated successfully"
  );
});

export const deleteProject = asyncHandler(async (req, res) => {
  await projectService.deleteProject(req.params.id);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    null,
    "Project deleted successfully"
  );
});
