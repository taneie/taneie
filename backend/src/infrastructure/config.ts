import dotenv from "dotenv";

dotenv.config();

function readEnv(name: string, fallback: string) {
  const value = process.env[name];
  if (!value) return fallback;

  return value.trim().replace(/^["']|["']$/g, "");
}

function readNumberEnv(name: string, fallback: number) {
  const value = Number(readEnv(name, String(fallback)));
  return Number.isFinite(value) ? value : fallback;
}

function readOptionalBooleanEnv(name: string) {
  const value = readEnv(name, "").toLowerCase();
  if (!value) return undefined;

  return ["1", "true", "yes", "on"].includes(value);
}

const corsOrigins = readEnv(
  "CORS_ORIGIN",
  "http://127.0.0.1:5173,http://localhost:5173",
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  apiPort: Number(process.env.PORT || readEnv("API_PORT", "8787")),
  apiHost: readEnv("API_HOST", "0.0.0.0"),
  jwtSecret: readEnv("JWT_SECRET", "local-development-secret-change-me"),
  jwtExpiresIn: readEnv("JWT_EXPIRES_IN", "7d"),
  corsOrigins,
  appPublicUrl: readEnv("APP_PUBLIC_URL", corsOrigins[0] || "http://127.0.0.1:5173"),
  privacyPolicyVersion: readEnv("PRIVACY_POLICY_VERSION", "2026-06-10"),
  webPushPublicKey: readEnv("WEB_PUSH_PUBLIC_KEY", ""),
  webPushPrivateKey: readEnv("WEB_PUSH_PRIVATE_KEY", ""),
  webPushSubject: readEnv("WEB_PUSH_SUBJECT", "mailto:admin@example.com"),
  smtpHost: readEnv("SMTP_HOST", ""),
  smtpPort: readNumberEnv("SMTP_PORT", 587),
  smtpSecure: readOptionalBooleanEnv("SMTP_SECURE"),
  smtpUser: readEnv("SMTP_USER", ""),
  smtpPassword: readEnv("SMTP_PASSWORD", ""),
  emailFrom: readEnv("EMAIL_FROM", ""),
  emailReplyTo: readEnv("EMAIL_REPLY_TO", ""),
  dataEncryptionKey: readEnv("DATA_ENCRYPTION_KEY", ""),
  blobReadWriteToken: readEnv("BLOB_READ_WRITE_TOKEN", ""),
  blobUploadCallbackUrl: readEnv("BLOB_UPLOAD_CALLBACK_URL", ""),
  gcsBucketName: readEnv("GCS_BUCKET_NAME", ""),
  externalProjectsApiUrl: readEnv(
    "EXTERNAL_PROJECTS_API_URL",
    "https://simpleprj-0305-489903.web.app/api/external/projectInfos",
  ),
  externalProjectsApiKey: readEnv("EXTERNAL_PROJECTS_API_KEY", ""),
  externalProjectsImportSecret: readEnv("EXTERNAL_PROJECTS_IMPORT_SECRET", ""),
  jobCleanupSecret: readEnv("JOB_CLEANUP_SECRET", ""),
  unreadChatEmailSecret: readEnv("UNREAD_CHAT_EMAIL_SECRET", ""),
  logExportSecret: readEnv("LOG_EXPORT_SECRET", ""),
  logExportBucketName: readEnv("LOG_EXPORT_BUCKET_NAME", ""),
  resumeUploadMaxBytes: Number(
    readEnv("RESUME_UPLOAD_MAX_BYTES", String(10 * 1024 * 1024)),
  ),
};

export function usesGcsResumeStorage() {
  return Boolean(config.gcsBucketName.trim());
}

export function hasValidBlobReadWriteToken() {
  const token = config.blobReadWriteToken.trim();

  return Boolean(token) && !/x{5,}|dummy|placeholder/i.test(token);
}
