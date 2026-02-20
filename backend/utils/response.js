/**
 * Send a successful JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {*} data
 */
export const sendSuccess = (res, statusCode = 200, message = 'Success', data = null) => {
  const response = { success: true, message };
  if (data !== null && data !== undefined) {
    response.data = data;
  }
  return res.status(statusCode).json(response);
};

/**
 * Send an error JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {*} errors
 */
export const sendError = (res, statusCode = 500, message = 'Something went wrong', errors = null) => {
  const response = { success: false, message };
  if (errors !== null && errors !== undefined) {
    response.errors = errors;
  }
  return res.status(statusCode).json(response);
};

/**
 * Send a paginated JSON response.
 * @param {import('express').Response} res
 * @param {string} message
 * @param {Array} data
 * @param {number} total
 * @param {number} page
 * @param {number} limit
 */
export const sendPaginated = (res, message = 'Success', data = [], total = 0, page = 1, limit = 10) => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1,
    },
  });
};
