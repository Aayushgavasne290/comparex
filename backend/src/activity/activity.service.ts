import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  ComparisonActivity,
  ComparisonToolType,
} from './comparison-activity.entity';
import { ActivityEventType, LoginActivity } from './login-activity.entity';

export interface RecordAuthActivityParams {
  userId?: string | null;
  email: string;
  eventType: ActivityEventType;
  ipAddress?: string | null;
  userAgent?: string | null;
  success: boolean;
  failureReason?: string | null;
  isLogout?: boolean;
}

export function parseBrowserDevice(rawUserAgent?: string | null): string | null {
  if (!rawUserAgent) return null;
  const ua = rawUserAgent.replace(/[<>]/g, '').trim();
  if (!ua) return null;

  let browser = 'Unknown Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/curl|Postman|Insomnia|node/i.test(ua)) browser = 'API Client';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`.slice(0, 180);
}

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(LoginActivity)
    private readonly loginActivityRepo: Repository<LoginActivity>,
    @InjectRepository(ComparisonActivity)
    private readonly comparisonRepo: Repository<ComparisonActivity>,
  ) {}

  async recordAuthEvent(params: RecordAuthActivityParams): Promise<LoginActivity> {
    const cleanEmail = params.email.trim().toLowerCase().slice(0, 255);
    const now = new Date();
    const record = this.loginActivityRepo.create({
      userId: params.userId ?? null,
      email: cleanEmail,
      eventType: params.eventType,
      logoutTime: params.isLogout ? now : null,
      ipAddress: params.ipAddress ? params.ipAddress.trim().slice(0, 64) : null,
      browserDevice: parseBrowserDevice(params.userAgent),
      success: Boolean(params.success),
      failureReason: params.failureReason
        ? params.failureReason.replace(/[<>]/g, '').trim().slice(0, 255)
        : null,
    });
    return this.loginActivityRepo.save(record);
  }

  async recordLogout(params: {
    userId?: string | null;
    email?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  }): Promise<void> {
    const now = new Date();
    if (params.userId) {
      const lastOpenSession = await this.loginActivityRepo.findOne({
        where: [
          {
            userId: params.userId,
            eventType: 'LOGIN',
            success: true,
            logoutTime: IsNull(),
          },
          {
            userId: params.userId,
            eventType: 'ADMIN_LOGIN',
            success: true,
            logoutTime: IsNull(),
          },
          {
            userId: params.userId,
            eventType: 'SIGNUP',
            success: true,
            logoutTime: IsNull(),
          },
        ],
        order: { loginTime: 'DESC' },
      });

      if (lastOpenSession) {
        lastOpenSession.logoutTime = now;
        await this.loginActivityRepo.save(lastOpenSession);
      }
    }

    await this.recordAuthEvent({
      userId: params.userId ?? null,
      email: params.email || 'anonymous',
      eventType: 'LOGOUT',
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      success: true,
      isLogout: true,
    });
  }

  async recordComparison(params: {
    userId?: string | null;
    toolType: ComparisonToolType;
    summary: string;
  }): Promise<ComparisonActivity> {
    const record = this.comparisonRepo.create({
      userId: params.userId ?? null,
      toolType: params.toolType,
      summary: params.summary.replace(/[<>]/g, '').trim().slice(0, 255),
    });
    return this.comparisonRepo.save(record);
  }
}
