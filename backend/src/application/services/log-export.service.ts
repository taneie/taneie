import type { Prisma, PrismaClient } from "@prisma/client";
import { Storage } from "@google-cloud/storage";
import { AppError } from "../../domain/types.js";
import { config } from "../../infrastructure/config.js";

export class LogExportService {
  constructor(
    private readonly db: PrismaClient,
    private readonly storage = new Storage(),
  ) {}

  async recordApiError(input: {
    message: string;
    code?: string;
    statusCode?: number;
    method?: string;
    path?: string;
    userId?: string;
    requestId?: string;
    stack?: string;
    metadata?: Record<string, unknown>;
  }) {
    try {
      await this.db.apiErrorLog.create({
        data: {
          level: "error",
          message: input.message,
          code: input.code,
          statusCode: input.statusCode,
          method: input.method,
          path: input.path,
          userId: input.userId,
          requestId: input.requestId,
          stack: input.stack,
          metadata: toInputJsonValue(input.metadata),
        },
      });
    } catch (error) {
      console.error("API error log write failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async exportWeekly(now = new Date()) {
    const bucketName =
      config.logExportBucketName.trim() || config.gcsBucketName.trim();
    if (!bucketName) {
      throw new AppError(
        503,
        "ログ出力先バケットが未設定です。LOG_EXPORT_BUCKET_NAME または GCS_BUCKET_NAME を設定してください。",
        "LOG_EXPORT_BUCKET_NOT_CONFIGURED",
      );
    }

    const exportedTo = now;
    const exportedFrom = new Date(exportedTo.getTime() - 7 * 86400000);
    const logs = await this.db.apiErrorLog.findMany({
      where: {
        createdAt: {
          gte: exportedFrom,
          lt: exportedTo,
        },
      },
      orderBy: { createdAt: "asc" },
    });
    const body = logs.map((log) => JSON.stringify(log)).join("\n");
    const objectName = buildWeeklyLogObjectName(exportedFrom, exportedTo);

    await this.storage.bucket(bucketName).file(objectName).save(body, {
      contentType: "application/x-ndjson; charset=utf-8",
      resumable: false,
      metadata: {
        cacheControl: "no-store",
      },
    });

    return {
      bucketName,
      objectName,
      exportedFrom: exportedFrom.toISOString(),
      exportedTo: exportedTo.toISOString(),
      count: logs.length,
    };
  }
}

function buildWeeklyLogObjectName(from: Date, to: Date) {
  const fromDate = from.toISOString().slice(0, 10);
  const toDate = to.toISOString().slice(0, 10);
  return `logs/api-errors/${fromDate}_${toDate}.jsonl`;
}

function toInputJsonValue(
  value: Record<string, unknown> | undefined,
): Prisma.InputJsonValue | undefined {
  if (!value) return undefined;
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
