import { PAGINATION_DEFAULTS } from "../constants/enums.js";

export const parsePagination = (query = {}) => {
  const page = Math.max(
    PAGINATION_DEFAULTS.PAGE,
    Number.parseInt(query.page, 10) || PAGINATION_DEFAULTS.PAGE
  );
  const requestedLimit =
    Number.parseInt(query.limit, 10) || PAGINATION_DEFAULTS.LIMIT;
  const limit = Math.min(
    PAGINATION_DEFAULTS.MAX_LIMIT,
    Math.max(1, requestedLimit)
  );
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export const buildPaginationMeta = ({ page, limit, totalRecords }) => {
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  return {
    currentPage: page,
    totalPages,
    totalRecords,
    limit,
  };
};

export const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
