import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { HttpError } from './errors.js';

export const SESSION_COOKIE = 'vitalsync_session';

export function requireUser({ jwtSecret }) {
  return async (req, res, next) => {
    let payload;
    try {
      payload = jwt.verify(req.cookies[SESSION_COOKIE], jwtSecret, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new HttpError(401, 'Please log in');
    }

    const user = await User.findById(payload.sub);
    // Changing the password bumps the version, which ends every older session.
    if (!user || user.sessionVersion !== payload.version)
      throw new HttpError(401, 'Please log in');
    req.user = user;
    next();
  };
}
