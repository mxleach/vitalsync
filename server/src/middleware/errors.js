const DUPLICATE_KEY = 11000;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Express only treats this as an error handler if it takes four arguments.
export function handleErrors(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === 'ValidationError')
    return res.status(400).json({ error: error.message });
  if (error.code === DUPLICATE_KEY)
    return res.status(409).json({ error: 'That already exists' });
  if (error instanceof HttpError || (error.status && error.status < 500))
    return res.status(error.status).json({ error: error.message });

  console.error(error);
  res.status(500).json({ error: 'Something went wrong on our side' });
}
