export const ApiResponse = {
  success: (res, message, data = {}, statusCode = 200) => {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    });
  },

  error: (res, message, errorDetails = null, statusCode = 500) => {
    const response = {
      success: false,
      message,
      timestamp: new Date().toISOString()
    };

    if (errorDetails) {
      if (errorDetails instanceof Error) {
        response.error = {
          name: errorDetails.name,
          message: errorDetails.message,
          stack: process.env.NODE_ENV === 'development' ? errorDetails.stack : undefined
        };
      } else {
        response.error = errorDetails;
      }
    }

    return res.status(statusCode).json(response);
  }
};

export default ApiResponse;
