import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from "../helpers/queryHelper.js";
import { triggerFrontendRevalidation } from "../helpers/revalidateHelper.js";
import { Project } from "../models/Project.model.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

const buildProjectFilter = (query = {}, isAdmin = false) => {
  const filter = {};
  if (!isAdmin) {
    filter.status = "published";
  } else if (query.status) {
    filter.status = query.status;
  }

  if (query.category && query.category !== "all") {
    filter.category = query.category;
  }

  if (query.featured === "true" || query.featured === true) {
    filter.featured = true;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [
      { title: regex },
      { shortDescription: regex },
      { technologies: regex },
    ];
  }

  return filter;
};

export const listProjects = async (query = {}, { isAdmin = false } = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = buildProjectFilter(query, isAdmin);

  const sortOrder =
    query.sort === "newest"
      ? { createdAt: -1 }
      : { featured: -1, displayOrder: 1, createdAt: -1 };

  const listFields = isAdmin
    ? undefined
    : "title slug shortDescription category projectType technologies thumbnail liveUrl githubUrl featured status displayOrder createdAt";

  const [projects, totalRecords] = await Promise.all([
    Project.find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .select(listFields)
      .lean(),
    Project.countDocuments(filter),
  ]);

  return {
    projects,
    pagination: buildPaginationMeta({ page, limit, totalRecords }),
  };
};

export const getProjectBySlug = async (slug) => {
  const project = await Project.findOne({ slug, status: "published" }).lean();
  if (!project) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Project not found");
  }

  const relatedProjects = await Project.find({
    _id: { $ne: project._id },
    status: "published",
    $or: [
      { category: project.category },
      { technologies: { $in: project.technologies || [] } },
    ],
  })
    .sort({ featured: -1, displayOrder: 1 })
    .limit(3)
    .select("title slug shortDescription category technologies thumbnail liveUrl")
    .lean();

  return { project, relatedProjects };
};

export const getProjectById = async (id) => {
  const project = await Project.findById(id).lean();
  if (!project) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Project not found");
  }
  return project;
};

const ensureUniqueSlug = async (rawSlug, excludeId = null) => {
  const baseSlug = slugify(rawSlug) || `project-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await Project.exists(query);
    if (!exists) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

export const createProject = async (payload) => {
  const slug = await ensureUniqueSlug(payload.slug || payload.title);
  const created = await Project.create({ ...payload, slug });
  triggerFrontendRevalidation(created.slug);
  return created;
};

export const updateProject = async (id, payload) => {
  const project = await Project.findById(id);
  if (!project) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Project not found");
  }

  const nextPayload = { ...payload };
  if (payload.slug !== undefined || payload.title !== undefined) {
    const desiredSlug = payload.slug || project.slug || payload.title;
    if (desiredSlug) {
      nextPayload.slug = await ensureUniqueSlug(desiredSlug, id);
    }
  }

  Object.assign(project, nextPayload);
  const updated = await project.save();
  triggerFrontendRevalidation(updated.slug);
  return updated;
};

export const deleteProject = async (id) => {
  const deleted = await Project.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Project not found");
  }
  triggerFrontendRevalidation(deleted.slug);
  return deleted;
};
