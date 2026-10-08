import type { Express, NextFunction, Response } from "express";
import type { LogExportService } from "../../../application/services.js";
import { config } from "../../../infrastructure/config.js";
import {
  asyncHandler,
  requireAuth,
  requireRole,
  type AuthedRequest,
} from "../middleware.js";

export function registerLogRoutes(
  app: Express,
  logExportService: LogExportService,
) {
  app.post(
    "/api/logs/export-weekly",
    requireSalesOrSecret,
    asyncHandler(async (_req, res) => {
      res.json(await logExportService.exportWeekly());
    }),
  );
}

function requireSalesOrSecret(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) {
  const secret = config.logExportSecret.trim();
  const requestSecret = req.get("X-Log-Export-Secret")?.trim();
  if (secret && requestSecret === secret) {
    next();
    return;
  }

  requireAuth(req, res, (authError) => {
    if (authError) {
      next(authError);
      return;
    }
    requireRole("sales")(req, res, next);
  });
}
