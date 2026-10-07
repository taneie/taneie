import nodemailer from "nodemailer";
import { AppError } from "../domain/types.js";
import { config } from "./config.js";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSender {
  assertReady(): void;
  send(message: EmailMessage): Promise<void>;
}

type MailPayload = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

type MailTransporter = {
  sendMail(message: MailPayload): Promise<unknown>;
};

interface SmtpEmailSenderOptions {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  password?: string;
  from?: string;
  replyTo?: string;
  transporter?: MailTransporter;
}

export class SmtpEmailSender implements EmailSender {
  private readonly host: string;
  private readonly port: number;
  private readonly secure: boolean;
  private readonly user: string;
  private readonly password: string;
  private readonly from: string;
  private readonly replyTo: string;
  private readonly transporter: MailTransporter;

  constructor(options: SmtpEmailSenderOptions = {}) {
    this.host = (options.host ?? config.smtpHost).trim();
    this.port = options.port ?? config.smtpPort;
    this.secure = options.secure ?? config.smtpSecure ?? this.port === 465;
    this.user = (options.user ?? config.smtpUser).trim();
    this.password = (options.password ?? config.smtpPassword).trim();
    this.from = (options.from ?? config.emailFrom).trim();
    this.replyTo = (options.replyTo ?? config.emailReplyTo).trim();
    this.transporter =
      options.transporter ??
      nodemailer.createTransport({
        host: this.host,
        port: this.port,
        secure: this.secure,
        requireTLS: !this.secure,
        auth: {
          user: this.user,
          pass: this.password,
        },
      });
  }

  assertReady() {
    if (
      this.host &&
      Number.isFinite(this.port) &&
      this.port > 0 &&
      this.user &&
      this.password &&
      this.from
    )
      return;

    throw new AppError(
      503,
      "メール送信設定が未設定です。SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD / EMAIL_FROM を設定してください。",
      "EMAIL_NOT_CONFIGURED",
    );
  }

  async send(message: EmailMessage) {
    this.assertReady();

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        ...(this.replyTo ? { replyTo: this.replyTo } : {}),
      });

      return;
    } catch (error) {
      console.error("Email delivery failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new AppError(
        502,
        "メール送信に失敗しました。SMTP設定を確認してください。",
        "EMAIL_DELIVERY_FAILED",
      );
    }
  }
}

export function createEmailSender(): EmailSender {
  return new SmtpEmailSender();
}

export function buildAliveCheckEmail(input: {
  recipientName: string;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const appUrl = input.appUrl.trim() || "https://frichy-322534405950.asia-northeast1.run.app";
  const subject = "【Frichy】現在の稼働状況をご確認ください";
  const text = [
    `${name} 様`,
    "",
    "Frichyチームです。",
    "現在の稼働状況や案件へのご希望に変更がないか確認しています。",
    "",
    "以下のURLからFrichyへログインし、プロフィールまたはチャットで現在の状況をお知らせください。",
    appUrl,
    "",
    "すでに営業担当へ連絡済みの場合は、このメールへの対応は不要です。",
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>Frichyチームです。</p>
    <p>現在の稼働状況や案件へのご希望に変更がないか確認しています。</p>
    <p>
      <a href="${escapeHtml(appUrl)}">Frichyへログイン</a>し、
      プロフィールまたはチャットで現在の状況をお知らせください。
    </p>
    <p>すでに営業担当へ連絡済みの場合は、このメールへの対応は不要です。</p>
  `.trim();

  return { subject, text, html };
}

export function buildRegistrationSuccessEmail(input: {
  recipientName: string;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】会員登録が完了しました";
  const text = [
    `${name} 様`,
    "",
    "Frichyへの会員登録が完了しました。",
    "プロフィール、レジュメ、面談候補日を登録すると案件検索をご利用いただけます。",
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>Frichyへの会員登録が完了しました。</p>
    <p>プロフィール、レジュメ、面談候補日を登録すると案件検索をご利用いただけます。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildEmailVerificationEmail(input: {
  verificationToken: string;
  expiresAt: Date;
  appUrl: string;
}) {
  const appUrl = normalizeAppUrl(input.appUrl);
  const expiresAt = formatJstDateTime(input.expiresAt);
  const verificationUrl = `${appUrl}?emailVerificationToken=${encodeURIComponent(input.verificationToken)}`;
  const subject = "【Frichy】メールアドレス認証のお願い";
  const text = [
    "Frichyへの会員登録を受け付けました。",
    "以下のURLからメールアドレス認証を完了してください。",
    "",
    verificationUrl,
    "",
    `有効期限: ${expiresAt}`,
    "",
    "このメールに心当たりがない場合は、対応不要です。",
  ].join("\n");
  const html = `
    <p>Frichyへの会員登録を受け付けました。</p>
    <p>以下のリンクからメールアドレス認証を完了してください。</p>
    <p><a href="${escapeHtml(verificationUrl)}">メールアドレスを認証する</a></p>
    <p><strong>有効期限:</strong> ${escapeHtml(expiresAt)}</p>
    <p>このメールに心当たりがない場合は、対応不要です。</p>
  `.trim();

  return { subject, text, html };
}

export function buildPasswordResetEmail(input: {
  recipientName: string;
  resetToken: string;
  expiresAt: Date;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const appUrl = normalizeAppUrl(input.appUrl);
  const expiresAt = formatJstDateTime(input.expiresAt);
  const subject = "【Frichy】パスワード再設定のご案内";
  const text = [
    `${name} 様`,
    "",
    "パスワード再設定のリクエストを受け付けました。",
    "以下のリセットコードをFrichyのパスワード再設定画面に入力してください。",
    "",
    `リセットコード: ${input.resetToken}`,
    `有効期限: ${expiresAt}`,
    "",
    appUrl,
    "",
    "このメールに心当たりがない場合は、対応不要です。",
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>パスワード再設定のリクエストを受け付けました。</p>
    <p>以下のリセットコードをFrichyのパスワード再設定画面に入力してください。</p>
    <p><strong>リセットコード:</strong> ${escapeHtml(input.resetToken)}</p>
    <p><strong>有効期限:</strong> ${escapeHtml(expiresAt)}</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
    <p>このメールに心当たりがない場合は、対応不要です。</p>
  `.trim();

  return { subject, text, html };
}

export function buildPasswordResetCompletedEmail(input: {
  recipientName: string;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】パスワード再設定が完了しました";
  const text = [
    `${name} 様`,
    "",
    "Frichyのパスワード再設定が完了しました。",
    "ご自身の操作でない場合は、速やかに運営までご連絡ください。",
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>Frichyのパスワード再設定が完了しました。</p>
    <p>ご自身の操作でない場合は、速やかに運営までご連絡ください。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildProfileReadySalesEmail(input: {
  freelancerName: string;
  appUrl: string;
}) {
  const name = input.freelancerName.trim() || "求職者";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】プロフィール・レジュメ登録が完了しました";
  const text = [
    "営業担当者 様",
    "",
    `${name} さんのプロフィール・レジュメ登録が完了しました。`,
    "初回面談候補日も登録されています。",
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>営業担当者 様</p>
    <p>${escapeHtml(name)} さんのプロフィール・レジュメ登録が完了しました。</p>
    <p>初回面談候補日も登録されています。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildJobApplicationSalesEmail(input: {
  freelancerName: string;
  jobTitle: string;
  appUrl: string;
}) {
  const freelancerName = input.freelancerName.trim() || "求職者";
  const jobTitle = input.jobTitle.trim() || "案件";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】案件への応募がありました";
  const text = [
    "営業担当者 様",
    "",
    `${freelancerName} さんが「${jobTitle}」に応募しました。`,
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>営業担当者 様</p>
    <p>${escapeHtml(freelancerName)} さんが「${escapeHtml(jobTitle)}」に応募しました。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildApplicationStatusUpdatedEmail(input: {
  recipientName: string;
  jobTitle: string;
  statusLabel: string;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const jobTitle = input.jobTitle.trim() || "案件";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】応募ステータスが更新されました";
  const text = [
    `${name} 様`,
    "",
    `「${jobTitle}」の応募ステータスが「${input.statusLabel}」に更新されました。`,
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>「${escapeHtml(jobTitle)}」の応募ステータスが「${escapeHtml(input.statusLabel)}」に更新されました。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildUnreadChatDigestEmail(input: {
  recipientName: string;
  unreadCount: number;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "ユーザー";
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】未読チャットがあります";
  const text = [
    `${name} 様`,
    "",
    `Frichyに未読チャットが${input.unreadCount}件あります。`,
    "内容をご確認ください。",
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>Frichyに未読チャットが${escapeHtml(String(input.unreadCount))}件あります。</p>
    <p>内容をご確認ください。</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildMeetingCandidateCreatedEmail(input: {
  recipientName: string;
  creatorName: string;
  candidateAt: Date;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "ユーザー";
  const creatorName = input.creatorName.trim() || "相手ユーザー";
  const candidateAt = formatJstDateTime(input.candidateAt);
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】面談候補日が登録されました";
  const text = [
    `${name} 様`,
    "",
    `${creatorName} さんが面談候補日を登録しました。`,
    `候補日時: ${candidateAt}`,
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>${escapeHtml(creatorName)} さんが面談候補日を登録しました。</p>
    <p><strong>候補日時:</strong> ${escapeHtml(candidateAt)}</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildMeetingStatusUpdatedEmail(input: {
  recipientName: string;
  candidateAt: Date;
  statusLabel: string;
  appUrl: string;
}) {
  const name = input.recipientName.trim() || "フリーランス";
  const candidateAt = formatJstDateTime(input.candidateAt);
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】面談ステータスが更新されました";
  const text = [
    `${name} 様`,
    "",
    "面談ステータスが更新されました。",
    `候補日時: ${candidateAt}`,
    `ステータス: ${input.statusLabel}`,
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>${escapeHtml(name)} 様</p>
    <p>面談ステータスが更新されました。</p>
    <p><strong>候補日時:</strong> ${escapeHtml(candidateAt)}</p>
    <p><strong>ステータス:</strong> ${escapeHtml(input.statusLabel)}</p>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

export function buildAliveCheckSalesSummaryEmail(input: {
  targetCount: number;
  mailSentCount: number;
  mailFailedCount: number;
  appUrl: string;
}) {
  const appUrl = normalizeAppUrl(input.appUrl);
  const subject = "【Frichy】稼働確認メールの送信結果";
  const text = [
    "営業担当者 様",
    "",
    "稼働確認メールの送信処理が完了しました。",
    `対象者数: ${input.targetCount}`,
    `送信成功: ${input.mailSentCount}`,
    `送信失敗: ${input.mailFailedCount}`,
    "",
    appUrl,
  ].join("\n");
  const html = `
    <p>営業担当者 様</p>
    <p>稼働確認メールの送信処理が完了しました。</p>
    <ul>
      <li>対象者数: ${escapeHtml(String(input.targetCount))}</li>
      <li>送信成功: ${escapeHtml(String(input.mailSentCount))}</li>
      <li>送信失敗: ${escapeHtml(String(input.mailFailedCount))}</li>
    </ul>
    <p><a href="${escapeHtml(appUrl)}">Frichyを開く</a></p>
  `.trim();

  return { subject, text, html };
}

function normalizeAppUrl(value: string) {
  return value.trim() || "https://frichy-322534405950.asia-northeast1.run.app";
}

function formatJstDateTime(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
