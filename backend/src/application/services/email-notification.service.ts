import type { PrismaClient } from "@prisma/client";
import { getKeyByValue, labelToMeetingStatus } from "../../domain/types.js";
import { config } from "../../infrastructure/config.js";
import { decryptText } from "../../infrastructure/crypto.js";
import {
  buildAliveCheckSalesSummaryEmail,
  buildAliveCheckEmail,
  buildApplicationStatusUpdatedEmail,
  buildEmailVerificationEmail,
  buildJobApplicationSalesEmail,
  buildMeetingCandidateCreatedEmail,
  buildMeetingStatusUpdatedEmail,
  buildPasswordResetCompletedEmail,
  buildPasswordResetEmail,
  buildProfileReadySalesEmail,
  buildRegistrationSuccessEmail,
  buildUnreadChatDigestEmail,
  createEmailSender,
  type EmailMessage,
  type EmailSender,
} from "../../infrastructure/email.js";

type EmailUser = {
  id: string;
  name: string;
  email: string;
  role?: "freelancer" | "sales";
};

type EmailContext = {
  event: string;
  userId?: string | null;
};

type EmailContent = Omit<EmailMessage, "to">;

export const EMAIL_DEMO_RESPONSE_MESSAGE =
  "送信完了しました（デモなので実際には未送信）";

export class EmailNotificationService {
  constructor(
    private readonly db: PrismaClient,
    private readonly emailSender: EmailSender = createEmailSender(),
  ) {}

  async sendEmailVerification(input: {
    email: string;
    verificationToken: string;
    expiresAt: Date;
  }) {
    return this.sendToAddress(
      input.email,
      buildEmailVerificationEmail({
        verificationToken: input.verificationToken,
        expiresAt: input.expiresAt,
        appUrl: config.appPublicUrl,
      }),
      { event: "email_verification" },
    );
  }

  async sendPasswordReset(user: EmailUser, resetToken: string, expiresAt: Date) {
    if (user.role && user.role !== "freelancer") return;
    return this.sendToUser(
      user,
      buildPasswordResetEmail({
        recipientName: decryptText(user.name),
        resetToken,
        expiresAt,
        appUrl: config.appPublicUrl,
      }),
      { event: "password_reset_request", userId: user.id },
    );
  }

  async sendPasswordResetCompleted(user: EmailUser) {
    if (user.role && user.role !== "freelancer") return;
    return this.sendToUser(
      user,
      buildPasswordResetCompletedEmail({
        recipientName: decryptText(user.name),
        appUrl: config.appPublicUrl,
      }),
      { event: "password_reset_completed", userId: user.id },
    );
  }

  async notifyRegistrationCompleted(user: EmailUser) {
    if (user.role && user.role !== "freelancer") return;
    return this.sendToUser(
      user,
      buildRegistrationSuccessEmail({
        recipientName: decryptText(user.name),
        appUrl: config.appPublicUrl,
      }),
      { event: "registration_completed", userId: user.id },
    );
  }

  async notifySalesProfileReady(input: { freelancerName: string }) {
    return this.sendToActiveSales(
      () => buildProfileReadySalesEmail({
        freelancerName: input.freelancerName,
        appUrl: config.appPublicUrl,
      }),
      "profile_ready",
    );
  }

  async notifySalesJobApplication(input: {
    freelancerName: string;
    jobTitle: string;
  }) {
    return this.sendToActiveSales(
      () => buildJobApplicationSalesEmail({
        freelancerName: input.freelancerName,
        jobTitle: input.jobTitle,
        appUrl: config.appPublicUrl,
      }),
      "job_application_created",
    );
  }

  async notifyApplicationStatusUpdated(input: {
    recipient: EmailUser;
    jobTitle: string;
    statusLabel: string;
  }) {
    if (input.recipient.role && input.recipient.role !== "freelancer") return;
    return this.sendToUser(
      input.recipient,
      buildApplicationStatusUpdatedEmail({
        recipientName: decryptText(input.recipient.name),
        jobTitle: input.jobTitle,
        statusLabel: input.statusLabel,
        appUrl: config.appPublicUrl,
      }),
      { event: "application_status_updated", userId: input.recipient.id },
    );
  }

  async notifyMeetingCandidateCreated(meetingId: string) {
    const meeting = await this.db.meetingRequest.findUnique({
      where: { id: meetingId },
      include: {
        creator: true,
        freelancerProfile: { include: { user: true } },
      },
    });
    if (!meeting?.creator) return;

    const creatorName = decryptText(meeting.creator.name);
    if (meeting.creator.role === "freelancer") {
      return this.sendToActiveSales(
        (sales) => buildMeetingCandidateCreatedEmail({
          recipientName: decryptText(sales.name),
          creatorName,
          candidateAt: meeting.candidateAt,
          appUrl: config.appPublicUrl,
        }),
        "meeting_candidate_created",
      );
    }

    return this.sendToUser(
      meeting.freelancerProfile.user,
      buildMeetingCandidateCreatedEmail({
        recipientName: decryptText(meeting.freelancerProfile.user.name),
        creatorName,
        candidateAt: meeting.candidateAt,
        appUrl: config.appPublicUrl,
      }),
      {
        event: "meeting_candidate_created",
        userId: meeting.freelancerProfile.userId,
      },
    );
  }

  async notifyMeetingStatusUpdated(
    meetingId: string,
    actorRole: "freelancer" | "sales" = "sales",
  ) {
    const meeting = await this.db.meetingRequest.findUnique({
      where: { id: meetingId },
      include: {
        freelancerProfile: { include: { user: true } },
      },
    });
    if (!meeting) return;

    if (actorRole === "freelancer") {
      return this.sendToActiveSales(
        (sales) => buildMeetingStatusUpdatedEmail({
          recipientName: decryptText(sales.name),
          candidateAt: meeting.candidateAt,
          statusLabel: getKeyByValue(labelToMeetingStatus, meeting.status),
          appUrl: config.appPublicUrl,
        }),
        "meeting_status_updated",
      );
    }

    return this.sendToUser(
      meeting.freelancerProfile.user,
      buildMeetingStatusUpdatedEmail({
        recipientName: decryptText(meeting.freelancerProfile.user.name),
        candidateAt: meeting.candidateAt,
        statusLabel: getKeyByValue(labelToMeetingStatus, meeting.status),
        appUrl: config.appPublicUrl,
      }),
      {
        event: "meeting_status_updated",
        userId: meeting.freelancerProfile.userId,
      },
    );
  }

  async notifySalesAliveCheckSummary(input: {
    targetCount: number;
    mailSentCount: number;
    mailFailedCount: number;
  }) {
    return this.sendToActiveSales(
      () => buildAliveCheckSalesSummaryEmail({
        ...input,
        appUrl: config.appPublicUrl,
      }),
      "alive_check_sales_summary",
    );
  }

  async sendAliveCheck(user: EmailUser) {
    if (user.role && user.role !== "freelancer") return;
    return this.sendToUser(
      user,
      buildAliveCheckEmail({
        recipientName: decryptText(user.name),
        appUrl: config.appPublicUrl,
      }),
      { event: "alive_check", userId: user.id },
    );
  }

  async sendUnreadChatDigest(now = new Date()) {
    const notificationDate = toJstDateOnly(now);
    const unreadGroups = await this.db.message.groupBy({
      by: ["receiverUserId"],
      where: {
        receiverUserId: { not: null },
        readAt: null,
        messageType: "chat",
      },
      _count: { _all: true },
    });
    const userIds = unreadGroups
      .map((group) => group.receiverUserId)
      .filter((userId): userId is string => Boolean(userId));
    if (!userIds.length) {
      return {
        targetCount: 0,
        mailSentCount: 0,
        mailFailedCount: 0,
        message: undefined,
        emailMessage: undefined,
      };
    }

    const existingLogs = await this.db.unreadChatEmailLog.findMany({
      where: {
        notificationDate,
        userId: { in: userIds },
      },
      select: { userId: true },
    });
    const loggedUserIds = new Set(existingLogs.map((log) => log.userId));
    const users = await this.db.user.findMany({
      where: {
        id: { in: userIds.filter((userId) => !loggedUserIds.has(userId)) },
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true },
    });
    const usersById = new Map(users.map((user) => [user.id, user]));

    let mailSentCount = 0;
    let mailFailedCount = 0;

    for (const group of unreadGroups) {
      const userId = group.receiverUserId;
      if (!userId || loggedUserIds.has(userId)) continue;

      const user = usersById.get(userId);
      if (!user) continue;

      const unreadCount = group._count._all;
      const log = await this.db.unreadChatEmailLog.create({
        data: {
          userId,
          notificationDate,
          status: "pending",
          unreadCount,
        },
      });

      try {
        const emailMessage = await this.sendToUser(
          user,
          buildUnreadChatDigestEmail({
            recipientName: decryptText(user.name),
            unreadCount,
            appUrl: config.appPublicUrl,
          }),
          { event: "unread_chat_digest", userId },
        );
        if (!emailMessage) throw new Error("Email demo send failed");
        mailSentCount += 1;
        await this.db.unreadChatEmailLog.update({
          where: { id: log.id },
          data: { status: "sent" },
        });
      } catch (error) {
        mailFailedCount += 1;
        await this.db.unreadChatEmailLog.update({
          where: { id: log.id },
          data: {
            status: "failed",
            errorMessage: error instanceof Error ? error.message : String(error),
          },
        });
        console.error("Unread chat email failed", {
          userId,
          error,
        });
      }
    }

    return {
      targetCount: users.length,
      mailSentCount,
      mailFailedCount,
      message: users.length ? EMAIL_DEMO_RESPONSE_MESSAGE : undefined,
      emailMessage: users.length ? EMAIL_DEMO_RESPONSE_MESSAGE : undefined,
    };
  }

  private async sendToActiveSales(
    buildMessage: (sales: EmailUser) => EmailContent,
    event: string,
  ): Promise<string | undefined> {
    const salesUsers = await this.db.user.findMany({
      where: { role: "sales", isActive: true },
      select: { id: true, name: true, email: true, role: true },
    });

    const messages = await Promise.all(
      salesUsers.map((sales) =>
        this.sendToUser(sales, buildMessage(sales), {
          event,
          userId: sales.id,
        }),
      ),
    );
    return messages.find(Boolean);
  }

  private async sendToUser(
    user: EmailUser,
    message: EmailContent,
    context: EmailContext,
  ): Promise<string | undefined> {
    const userId = context.userId ?? user.id;
    const existingFailure = await this.db.emailDeliveryFailure.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (existingFailure) {
      console.info("Notification email skipped after prior failure", {
        ...context,
        userId,
        subject: message.subject,
      });
      return undefined;
    }

    try {
      return await this.sendToAddress(decryptText(user.email), message, {
        ...context,
        userId,
      });
    } catch (error) {
      await this.db.emailDeliveryFailure.upsert({
        where: { userId },
        update: {
          event: context.event,
          email: user.email,
          errorMessage: error instanceof Error ? error.message : String(error),
          failedAt: new Date(),
        },
        create: {
          userId,
          event: context.event,
          email: user.email,
          errorMessage: error instanceof Error ? error.message : String(error),
        },
      });
      console.error("Notification email failed", {
        ...context,
        error,
      });
      return undefined;
    }
  }

  private async sendToAddress(
    to: string,
    message: EmailContent,
    context: EmailContext,
  ): Promise<string> {
    void this.emailSender;
    console.info("Notification email demo send skipped", {
      ...context,
      to,
      subject: message.subject,
      message: EMAIL_DEMO_RESPONSE_MESSAGE,
    });
    return EMAIL_DEMO_RESPONSE_MESSAGE;
  }
}

function toJstDateOnly(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}
