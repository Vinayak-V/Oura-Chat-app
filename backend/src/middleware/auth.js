import { verifyAccessToken } from "../utils/jwt.js";
import { User } from "../models/User.js";

/**
 * Express middleware: expects header `Authorization: Bearer <token>`
 * Adds `req.user` with the authenticated user document (minus password hash).
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");

    if (type !== "Bearer" || !token) {
      return res.status(401).json({ message: "Missing or invalid Authorization header" });
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select("-passwordHash");
    if (!user) return res.status(401).json({ message: "User no longer exists" });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized" });
  }
}


