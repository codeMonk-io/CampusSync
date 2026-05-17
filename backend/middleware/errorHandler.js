const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  
  // Custom Mongoose Error handlers
  if (err.name === 'CastError') {
    err.statusCode = 400;
    err.message = `Resource not found. Invalid: ${err.path}`;
  }
  
  if (err.name === 'ValidationError') {
    err.statusCode = 400;
    const errors = Object.values(err.errors).map(val => val.message);
    err.message = `Invalid input data. ${errors.join('. ')}`;
  }

  if (err.code === 11000) {
    err.statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    err.message = `Duplicate field value entered for ${field}. Please use another value!`;
  }

  if (err.name === 'JsonWebTokenError') {
    err.statusCode = 401;
    err.message = 'Invalid token. Please log in again!';
  }

  if (err.name === 'TokenExpiredError') {
    err.statusCode = 401;
    err.message = 'Your token has expired! Please log in again.';
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
