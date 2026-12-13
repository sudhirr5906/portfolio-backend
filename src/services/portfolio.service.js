import { ContactMessage } from "../models/ContactMessage.model.js";
import { triggerFrontendRevalidation } from "../helpers/revalidateHelper.js";
import { Experience } from "../models/Experience.model.js";
import { Profile } from "../models/Profile.model.js";
import { Project } from "../models/Project.model.js";
import { Service } from "../models/Service.model.js";
import { SiteSettings } from "../models/SiteSettings.model.js";
import { Skill } from "../models/Skill.model.js";
import { Testimonial } from "../models/Testimonial.model.js";

export const getProfile = async () => {
  return Profile.findOne().lean();
};

export const upsertProfile = async (payload) => {
  const existing = await Profile.findOne();
  const saved = !existing
    ? await Profile.create(payload)
    : await Object.assign(existing, payload).save();
  triggerFrontendRevalidation();
  return saved;
};

export const getSiteSettings = async () => {
  return SiteSettings.findOne().lean();
};

export const upsertSiteSettings = async (payload) => {
  const existing = await SiteSettings.findOne();
  const saved = !existing
    ? await SiteSettings.create(payload)
    : await Object.assign(existing, payload).save();
  triggerFrontendRevalidation();
  return saved;
};

export const getAggregatedPortfolio = async () => {
  const [
    profile,
    settings,
    featuredProjects,
    skills,
    experiences,
    services,
    testimonials,
  ] = await Promise.all([
    Profile.findOne().lean(),
    SiteSettings.findOne().lean(),
    Project.find({ status: "published" })
      .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
      .limit(6)
      .select(
        "title slug shortDescription category projectType technologies thumbnail liveUrl githubUrl featured status displayOrder createdAt"
      )
      .lean(),
    Skill.find({ isEnabled: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    Experience.find().sort({ displayOrder: 1, startDate: -1 }).lean(),
    Service.find({ isEnabled: true }).sort({ displayOrder: 1 }).lean(),
    Testimonial.find({ isApproved: true, isPublished: true })
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean(),
  ]);

  return {
    profile,
    settings,
    projects: featuredProjects,
    skills,
    experiences,
    services,
    testimonials,
  };
};

export const getDashboardSummary = async () => {
  const [
    totalProjects,
    publishedProjects,
    draftProjects,
    totalSkills,
    totalExperiences,
    totalServices,
    totalTestimonials,
    unreadMessages,
    totalMessages,
    recentMessages,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: "published" }),
    Project.countDocuments({ status: "draft" }),
    Skill.countDocuments(),
    Experience.countDocuments(),
    Service.countDocuments(),
    Testimonial.countDocuments(),
    ContactMessage.countDocuments({ isRead: false }),
    ContactMessage.countDocuments(),
    ContactMessage.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name email subject projectType isRead createdAt")
      .lean(),
  ]);

  return {
    counts: {
      totalProjects,
      publishedProjects,
      draftProjects,
      totalSkills,
      totalExperiences,
      totalServices,
      totalTestimonials,
      unreadMessages,
      totalMessages,
    },
    recentMessages,
  };
};
