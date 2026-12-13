import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { AppError } from "../utils/AppError.js";

export const validate =
  (schema, target = "body") =>
  (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || target,
        message: issue.message,
      }));
      return next(
        new AppError(HTTP_STATUS.UNPROCESSABLE_ENTITY, "Validation failed", {
          errors,
        })
      );
    }

    req[target] = result.data;
    return next();
  };

export const validateObjectId =
  (paramName = "id") =>
  (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(
        new AppError(HTTP_STATUS.BAD_REQUEST, `Invalid ${paramName} parameter`)
      );
    }
    return next();
  };
