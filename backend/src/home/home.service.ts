import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FdProduct } from '../fd/fd-product.entity';
import {
  DEFAULT_SITE_CONFIG,
  HOME_VERIFIED_TEXT_SETTING_KEY,
  PublicSiteConfig,
  SITE_CONTENT_SETTING_KEY,
  SITE_VISIBILITY_SETTING_KEY,
} from './site-config.types';
import { SiteSetting } from './site-setting.entity';

export interface HomeRateUpdateItem {
  id: string;
  bankName: string;
  productLine: string;
  rate: number | null;
  changePercent: number | null;
  updatedAt: string;
}

export interface HomeHighlightsResponse {
  bestFdRate: number | null;
  lowestHomeLoanRate: number | null;
  bestCashbackRate: number | null;
  latestUpdatedAt: string | null;
  latestVerifiedAt: string | null;
  lastVerifiedText: string | null;
  recentUpdates: HomeRateUpdateItem[];
}

interface TableSummaryResult {
  rate: number | null;
  latestUpdatedAt: Date | null;
  latestVerifiedAt: Date | null;
  updates: HomeRateUpdateItem[];
}

function parseOptionalDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pickLatestDate(dates: Array<Date | null | undefined>): Date | null {
  const valid = dates
    .filter((value): value is Date => value instanceof Date && !Number.isNaN(value.getTime()));
  if (valid.length === 0) return null;
  return new Date(Math.max(...valid.map((d) => d.getTime())));
}

@Injectable()
export class HomeService {
  constructor(
    @InjectRepository(FdProduct)
    private readonly fdRepo: Repository<FdProduct>,
    private readonly dataSource: DataSource,
    @Optional()
    @InjectRepository(SiteSetting)
    private readonly siteSettingRepo?: Repository<SiteSetting>,
  ) {}

  async getHighlights(): Promise<HomeHighlightsResponse> {
    const fdSummary = await this.getFdSummary();
    const loanSummary = await this.getOptionalLoanSummary();
    const cardSummary = await this.getOptionalCardSummary();

    const config = await this.getSiteConfig();
    const lastVerifiedText = config.content.ratesUpdatedLabel || null;

    const latestUpdatedDate = pickLatestDate([
      fdSummary.latestUpdatedAt,
      loanSummary.latestUpdatedAt,
      cardSummary.latestUpdatedAt,
    ]);
    const latestUpdatedAt = latestUpdatedDate
      ? latestUpdatedDate.toISOString()
      : null;

    const latestVerifiedDate = pickLatestDate([
      fdSummary.latestVerifiedAt,
      loanSummary.latestVerifiedAt,
      cardSummary.latestVerifiedAt,
    ]);
    const latestVerifiedAt = latestVerifiedDate
      ? latestVerifiedDate.toISOString()
      : null;

    const recentUpdates = [
      ...fdSummary.updates,
      ...loanSummary.updates,
      ...cardSummary.updates,
    ]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 4);

    return {
      bestFdRate: fdSummary.rate,
      lowestHomeLoanRate: loanSummary.rate,
      bestCashbackRate: cardSummary.rate,
      latestUpdatedAt,
      latestVerifiedAt,
      lastVerifiedText,
      recentUpdates,
    };
  }

  async getSiteConfig(): Promise<PublicSiteConfig> {
    const content = {
      ...DEFAULT_SITE_CONFIG.content,
      faqs: DEFAULT_SITE_CONFIG.content.faqs.map((item) => ({ ...item })),
    };
    const visibility = {
      maintenanceMode: DEFAULT_SITE_CONFIG.visibility.maintenanceMode,
      maintenanceMessage: DEFAULT_SITE_CONFIG.visibility.maintenanceMessage,
      tools: {
        FD: { ...DEFAULT_SITE_CONFIG.visibility.tools.FD },
        LOANS: { ...DEFAULT_SITE_CONFIG.visibility.tools.LOANS },
        CARDS: { ...DEFAULT_SITE_CONFIG.visibility.tools.CARDS },
        AI_ASSISTANT: { ...DEFAULT_SITE_CONFIG.visibility.tools.AI_ASSISTANT },
      },
    };

    if (!this.siteSettingRepo) {
      return { content, visibility };
    }

    const rows = await this.siteSettingRepo.find();
    const byKey = new Map(rows.map((r) => [r.key, r.value]));

    const rawContent = byKey.get(SITE_CONTENT_SETTING_KEY);
    if (rawContent) {
      try {
        const parsed = JSON.parse(rawContent) as Partial<typeof content>;
        if (parsed.heroHeading !== undefined) content.heroHeading = parsed.heroHeading;
        if (parsed.heroSubtext !== undefined) content.heroSubtext = parsed.heroSubtext;
        if (parsed.ratesUpdatedLabel !== undefined) {
          content.ratesUpdatedLabel = parsed.ratesUpdatedLabel;
        }
        if (parsed.footerDisclaimer && parsed.footerDisclaimer.trim()) {
          content.footerDisclaimer = parsed.footerDisclaimer;
        }
        if (Array.isArray(parsed.faqs)) {
          content.faqs = parsed.faqs
            .filter(
              (f) =>
                f &&
                typeof f.question === 'string' &&
                typeof f.answer === 'string' &&
                f.question.trim() &&
                f.answer.trim(),
            )
            .slice(0, 20);
        }
      } catch {
        // Ignore malformed legacy JSON and keep defaults.
      }
    }

    const legacyVerified = byKey.get(HOME_VERIFIED_TEXT_SETTING_KEY)?.trim();
    if (!content.ratesUpdatedLabel && legacyVerified) {
      content.ratesUpdatedLabel = legacyVerified;
    }

    const rawVisibility = byKey.get(SITE_VISIBILITY_SETTING_KEY);
    if (rawVisibility) {
      try {
        const parsed = JSON.parse(rawVisibility) as Partial<typeof visibility>;
        if (typeof parsed.maintenanceMode === 'boolean') {
          visibility.maintenanceMode = parsed.maintenanceMode;
        }
        if (typeof parsed.maintenanceMessage === 'string' && parsed.maintenanceMessage.trim()) {
          visibility.maintenanceMessage = parsed.maintenanceMessage;
        }
        if (parsed.tools && typeof parsed.tools === 'object') {
          for (const key of ['FD', 'LOANS', 'CARDS', 'AI_ASSISTANT'] as const) {
            const toolCfg = parsed.tools[key];
            if (toolCfg && typeof toolCfg === 'object') {
              if (typeof toolCfg.enabled === 'boolean') {
                visibility.tools[key].enabled = toolCfg.enabled;
              }
              if (typeof toolCfg.message === 'string' && toolCfg.message.trim()) {
                visibility.tools[key].message = toolCfg.message;
              }
            }
          }
        }
      } catch {
        // Ignore malformed JSON and keep defaults.
      }
    }

    return { content, visibility };
  }

  private async getFdSummary(): Promise<TableSummaryResult> {
    const now = new Date();
    const rows = await this.fdRepo
      .createQueryBuilder('fd')
      .innerJoinAndSelect('fd.bank', 'bank')
      .where('fd.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .andWhere('(fd.expiresAt IS NULL OR fd.expiresAt > :now)', { now })
      .orderBy('fd.lastUpdated', 'DESC')
      .addOrderBy('fd.interestRate', 'DESC')
      .getMany();

    if (rows.length === 0) {
      return {
        rate: null,
        latestUpdatedAt: null,
        latestVerifiedAt: null,
        updates: [],
      };
    }

    let bestRate = rows[0].interestRate;
    let latestUpdatedAt = rows[0].lastUpdated;
    let latestVerifiedAt = parseOptionalDate(rows[0].lastVerified);
    const seenBanks = new Set<string>();
    const updates: HomeRateUpdateItem[] = [];

    for (const row of rows) {
      if (row.interestRate > bestRate) {
        bestRate = row.interestRate;
      }
      if (row.lastUpdated > latestUpdatedAt) {
        latestUpdatedAt = row.lastUpdated;
      }
      const rowVerified = parseOptionalDate(row.lastVerified);
      if (rowVerified && (!latestVerifiedAt || rowVerified > latestVerifiedAt)) {
        latestVerifiedAt = rowVerified;
      }
      if (!seenBanks.has(row.bank.id) && updates.length < 4) {
        seenBanks.add(row.bank.id);
        updates.push({
          id: `fd-${row.id}`,
          bankName: row.bank.name,
          productLine: 'FD rate',
          rate: Number(row.interestRate.toFixed(2)),
          changePercent: null,
          updatedAt: row.lastUpdated.toISOString(),
        });
      }
    }

    return {
      rate: Number(bestRate.toFixed(2)),
      latestUpdatedAt,
      latestVerifiedAt,
      updates,
    };
  }

  private async tableExists(tableName: string): Promise<boolean> {
    const result = (await this.dataSource.query(
      `SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = $1
      ) AS exists`,
      [tableName],
    )) as Array<{ exists: boolean }>;

    return Boolean(result[0]?.exists);
  }

  private async getOptionalLoanSummary(): Promise<TableSummaryResult> {
    const exists = await this.tableExists('loan_products');
    if (!exists) {
      return {
        rate: null,
        latestUpdatedAt: null,
        latestVerifiedAt: null,
        updates: [],
      };
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT lp.id, b.name AS bank_name, lp.interest_rate, lp.last_updated, lp.last_verified
         FROM loan_products lp
         INNER JOIN banks b ON b.id = lp.bank_id
         WHERE lp.is_active = true
           AND b.is_active = true
           AND (lp.expires_at IS NULL OR lp.expires_at > NOW())
           AND UPPER(lp.loan_type::text) = 'HOME'
         ORDER BY lp.last_updated DESC, lp.interest_rate ASC`,
      )) as Array<{
        id: string;
        bank_name: string;
        interest_rate: number;
        last_updated: string | Date;
        last_verified?: string | Date | null;
      }>;

      if (rows.length === 0) {
        return {
          rate: null,
          latestUpdatedAt: null,
          latestVerifiedAt: null,
          updates: [],
        };
      }

      const lowestRate = Math.min(
        ...rows.map((row) => Number(row.interest_rate)),
      );
      const latestDate = new Date(
        Math.max(...rows.map((row) => new Date(row.last_updated).getTime())),
      );
      const latestVerifiedAt = pickLatestDate(
        rows.map((row) => parseOptionalDate(row.last_verified)),
      );

      const seenBanks = new Set<string>();
      const updates: HomeRateUpdateItem[] = [];
      for (const row of rows) {
        if (seenBanks.has(row.bank_name) || updates.length >= 2) continue;
        seenBanks.add(row.bank_name);
        updates.push({
          id: `loan-${row.id}`,
          bankName: row.bank_name,
          productLine: 'Home loan',
          rate: Number(Number(row.interest_rate).toFixed(2)),
          changePercent: null,
          updatedAt: new Date(row.last_updated).toISOString(),
        });
      }

      return {
        rate: Number(lowestRate.toFixed(2)),
        latestUpdatedAt: latestDate,
        latestVerifiedAt,
        updates,
      };
    } catch {
      return {
        rate: null,
        latestUpdatedAt: null,
        latestVerifiedAt: null,
        updates: [],
      };
    }
  }

  private async getOptionalCardSummary(): Promise<TableSummaryResult> {
    const exists = await this.tableExists('credit_cards');
    if (!exists) {
      return {
        rate: null,
        latestUpdatedAt: null,
        latestVerifiedAt: null,
        updates: [],
      };
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT cc.id, b.name AS bank_name, cc.max_cashback_rate, cc.last_updated, cc.last_verified
         FROM credit_cards cc
         INNER JOIN banks b ON b.id = cc.bank_id
         WHERE cc.is_active = true
           AND b.is_active = true
           AND (cc.expires_at IS NULL OR cc.expires_at > NOW())
         ORDER BY cc.last_updated DESC, cc.max_cashback_rate DESC`,
      )) as Array<{
        id: string;
        bank_name: string;
        max_cashback_rate: number;
        last_updated: string | Date;
        last_verified?: string | Date | null;
      }>;

      if (rows.length === 0) {
        return {
          rate: null,
          latestUpdatedAt: null,
          latestVerifiedAt: null,
          updates: [],
        };
      }

      const bestCashback = Math.max(
        ...rows.map((row) => Number(row.max_cashback_rate)),
      );
      const latestDate = new Date(
        Math.max(...rows.map((row) => new Date(row.last_updated).getTime())),
      );
      const latestVerifiedAt = pickLatestDate(
        rows.map((row) => parseOptionalDate(row.last_verified)),
      );

      const seenBanks = new Set<string>();
      const updates: HomeRateUpdateItem[] = [];
      for (const row of rows) {
        if (seenBanks.has(row.bank_name) || updates.length >= 2) continue;
        seenBanks.add(row.bank_name);
        updates.push({
          id: `card-${row.id}`,
          bankName: row.bank_name,
          productLine: 'Card rewards',
          rate: Number(Number(row.max_cashback_rate).toFixed(2)),
          changePercent: null,
          updatedAt: new Date(row.last_updated).toISOString(),
        });
      }

      return {
        rate: Number(bestCashback.toFixed(2)),
        latestUpdatedAt: latestDate,
        latestVerifiedAt,
        updates,
      };
    } catch {
      return {
        rate: null,
        latestUpdatedAt: null,
        latestVerifiedAt: null,
        updates: [],
      };
    }
  }
}
