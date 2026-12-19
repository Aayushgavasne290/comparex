import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { LoanType } from '../loan-product.entity';

export class CompareLoansDto {
  @IsEnum(LoanType)
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const normalized = value.trim().toUpperCase();
    return normalized === 'VEHICLE' ? LoanType.CAR : normalized;
  })
  loanType: LoanType = LoanType.HOME;

  @Type(() => Number)
  @IsNumber()
  @Min(10000)
  @Max(100000000)
  amount: number = 3000000;

  @Type(() => Number)
  @IsInt()
  @Min(6)
  @Max(360)
  tenureMonths: number = 180;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(300)
  @Max(900)
  cibilScore?: number;
}
