import cors from "cors";
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  ApplicationService,
  AuthService,
  CatalogService,
  CommunicationService,
  JobService,
  LogExportService,
  ProfileService,
  PushSubscriptionService,
  ResumeService,
} from "../../application/services.js";
import { AppError } from "../../domain/types.js";
import { config } from "../../infrastructure/config.js";
import { prisma } from "../../infrastructure/prisma.js";
import { errorHandler } from "./middleware.js";
import { registerAliveCheckRoutes } from "./routes/alive-checks.routes.js";
import { registerApplicationRoutes } from "./routes/applications.routes.js";
import { registerAuthRoutes } from "./routes/auth.routes.js";
import { registerBootstrapRoutes } from "./routes/bootstrap.routes.js";
import { registerHealthRoutes } from "./routes/health.routes.js";
import { registerJobRoutes } from "./routes/jobs.routes.js";
import { registerLogRoutes } from "./routes/logs.routes.js";
import { registerMeetingRoutes } from "./routes/meetings.routes.js";
import { registerMessageRoutes } from "./routes/messages.routes.js";
import { registerProfileRoutes } from "./routes/profiles.routes.js";
import { registerPushRoutes } from "./routes/push.routes.js";
import { registerResumeRoutes } from "./routes/resumes.routes.js";

const authService = new AuthService(prisma);
const catalogService = new CatalogService(prisma);
const jobService = new JobService(prisma);
const profileService = new ProfileService(prisma);
const applicationService = new ApplicationService(prisma);
const communicationService = new CommunicationService(prisma);
const logExportService = new LogExportService(prisma);
const resumeService = new ResumeService(prisma);
const pushSubscriptionService = new PushSubscriptionService(prisma);

export function createApp() {
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader("Permissions-Policy", "unload=(self)");
    next();
  });
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(
          new AppError(403, "許可されていないオリジンです。", "CORS_FORBIDDEN"),
        );
      },
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  registerHealthRoutes(app);
  registerPushRoutes(app, pushSubscriptionService);
  registerAuthRoutes(app, authService);
  registerBootstrapRoutes(app, catalogService);
  registerJobRoutes(app, jobService);
  registerProfileRoutes(app, profileService);
  registerResumeRoutes(app, resumeService);
  registerApplicationRoutes(app, applicationService);
  registerMeetingRoutes(app, communicationService);
  registerMessageRoutes(app, communicationService);
  // 問い合わせ機能は一時封鎖中。復活時は ContactService と registerContactRoutes を戻す。
  registerAliveCheckRoutes(app, communicationService);
  registerLogRoutes(app, logExportService);

  app.use("/api", (_req, _res, next) => {
    next(new AppError(404, "APIが見つかりません。", "API_NOT_FOUND"));
  });

  const staticDir =
    process.env.STATIC_DIR ||
    path.resolve(process.cwd(), "Frontend/.output/public");
  if (existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, "index.html"));
    });
  }

  app.use(errorHandler);

  return app;
}
