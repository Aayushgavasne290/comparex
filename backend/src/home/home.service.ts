import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FdProduct } from '../fd/fd-product.entity';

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
  recentUpdates: HomeRateUpdateItem[];
}

interface TableSummaryResult {
  rate: number | null;
  latestUpdatedAt: Date | null;
  updates: HomeRateUpdateItem[];
}

@Injectable()
export class HomeService {
  constructor(
    @InjectRepository(FdProduct)
    private readonly fdRepo: Repository<FdProduct>,
    private readonly dataSource: DataSource,
  ) {}

  async getHighlights(): Promise<HomeHighlightsResponse> {
    const fdSummary = await this.getFdSummary();
    const loanSummary = await this.getOptionalLoanSummary();
    const cardSummary = await this.getOptionalCardSummary();

    const timestamps = [
      fdSummary.latestUpdatedAt,
      loanSummary.latestUpdatedAt,
      cardSummary.latestUpdatedAt,
    ].filter((value): value is Date => value !== null);

    const latestUpdatedAt =
      timestamps.length > 0
        ? new Date(
            Math.max(...timestamps.map((date) => date.getTime())),
          ).toISOString()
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
      recentUpdates,
    };
  }

  private async getFdSummary(): Promise<TableSummaryResult> {
    const rows = await this.fdRepo
      .createQueryBuilder('fd')
      .innerJoinAndSelect('fd.bank', 'bank')
      .where('fd.isActive = :active', { active: true })
      .andWhere('bank.isActive = :bankActive', { bankActive: true })
      .orderBy('fd.lastUpdated', 'DESC')
      .addOrderBy('fd.interestRate', 'DESC')
      .getMany();

    if (rows.length === 0) {
      return { rate: null, latestUpdatedAt: null, updates: [] };
    }

    let bestRate = rows[0].interestRate;
    let latestUpdatedAt = rows[0].lastUpdated;
    const seenBanks = new Set<string>();
    const updates: HomeRateUpdateItem[] = [];

    for (const row of rows) {
      if (row.interestRate > bestRate) {
        bestRate = row.interestRate;
      }
      if (row.lastUpdated > latestUpdatedAt) {
        latestUpdatedAt = row.lastUpdated;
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
      return { rate: null, latestUpdatedAt: null, updates: [] };
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT lp.id, b.name AS bank_name, lp.interest_rate, lp.last_updated
         FROM loan_products lp
         INNER JOIN banks b ON b.id = lp.bank_id
         WHERE lp.is_active = true
           AND b.is_active = true
           AND UPPER(lp.loan_type::text) = 'HOME'
         ORDER BY lp.last_updated DESC, lp.interest_rate ASC`,
      )) as Array<{
        id: string;
        bank_name: string;
        interest_rate: number;
        last_updated: string | Date;
      }>;

      if (rows.length === 0) {
        return { rate: null, latestUpdatedAt: null, updates: [] };
      }

      const lowestRate = Math.min(
        ...rows.map((row) => Number(row.interest_rate)),
      );
      const latestDate = new Date(
        Math.max(...rows.map((row) => new Date(row.last_updated).getTime())),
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
        updates,
      };
    } catch {
      return { rate: null, latestUpdatedAt: null, updates: [] };
    }
  }

  private async getOptionalCardSummary(): Promise<TableSummaryResult> {
    const exists = await this.tableExists('credit_cards');
    if (!exists) {
      return { rate: null, latestUpdatedAt: null, updates: [] };
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT cc.id, b.name AS bank_name, cc.max_cashback_rate, cc.last_updated
         FROM credit_cards cc
         INNER JOIN banks b ON b.id = cc.bank_id
         WHERE cc.is_active = true AND b.is_active = true
         ORDER BY cc.last_updated DESC, cc.max_cashback_rate DESC`,
      )) as Array<{
        id: string;
        bank_name: string;
        max_cashback_rate: number;
        last_updated: string | Date;
      }>;

      if (rows.length === 0) {
        return { rate: null, latestUpdatedAt: null, updates: [] };
      }

      const bestCashback = Math.max(
        ...rows.map((row) => Number(row.max_cashback_rate)),
      );
      const latestDate = new Date(
        Math.max(...rows.map((row) => new Date(row.last_updated).getTime())),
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
        updates,
      };
    } catch {
      return { rate: null, latestUpdatedAt: null, updates: [] };
    }
  }
}
