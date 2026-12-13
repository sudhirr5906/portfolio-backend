export const COOKIE_NAMES = Object.freeze({
  ACCESS_TOKEN: "portfolio_access_token",
  REFRESH_TOKEN: "portfolio_refresh_token",
});

export const PROJECT_CATEGORIES = Object.freeze([
  "frontend",
  "backend",
  "fullstack",
  "mern",
  "nextjs",
  "other",
]);

export const PROJECT_STATUSES = Object.freeze(["draft", "published"]);

export const SKILL_CATEGORIES = Object.freeze([
  "frontend",
  "backend",
  "database",
  "tools",
  "other",
]);

export const EMPLOYMENT_TYPES = Object.freeze([
  "full-time",
  "part-time",
  "contract",
  "freelance",
  "internship",
]);

export const AVAILABILITY_STATUSES = Object.freeze([
  "available",
  "busy",
  "unavailable",
]);

export const THEME_PREFERENCES = Object.freeze(["dark", "light", "system"]);

export const PAGINATION_DEFAULTS = Object.freeze({
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 50,
});
