/**
 * Strict 3-key API response formatter.
 * Top-level keys are strictly limited to: success, data, message.
 */
export const sendSuccess = (
  res,
  statusCode = 200,
  data = null,
  message = "Request completed successfully"
) => {
  return res.status(statusCode).json({
    success: true,
    data: data === undefined ? null : data,
    message,
  });
};

export const sendError = (
  res,
  statusCode = 500,
  message = "Internal server error",
  data = null
) => {
  return res.status(statusCode).json({
    success: false,
    data: data === undefined ? null : data,
    message,
  });
};
