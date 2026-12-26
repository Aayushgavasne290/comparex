import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { trimValue } from '../../auth/dto/transforms';
import { BankInstitutionType } from '../../banks/bank.entity';
import { CustomerCategory } from '../../fd/fd-product.entity';
import { LoanType } from '../../loans/loan-product.entity';
import { UserRole } from '../../users/user.entity';

const HTTP_URL_REGEX = /^https?:\/\/[^\s<>"]+$/i;

const nullableTrimValue = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export class AdminUsersQueryDto {
  @IsOptional()
  @Transform(trimValue)
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  verified?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class UpdateUserBlockDto {
  @IsBoolean()
  blocked: boolean;
}

export class UpdateUserRoleDto {
  @IsEnum(UserRole, { message: 'Role must be USER or ADMIN' })
  role: UserRole;
}

export class SaveBankDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(80)
  shortName?: string | null;

  @IsEnum(BankInstitutionType, {
    message: 'institutionType must be PUBLIC_BANK, PRIVATE_BANK, or NBFC',
  })
  institutionType: BankInstitutionType;

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(80)
  ratingLabel?: string | null;

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(255)
  logoPath?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'officialUrl must start with http:// or https://',
  })
  officialUrl?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'sourceUrl must start with http:// or https://',
  })
  sourceUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  lastVerified?: string | null;
}

export class SaveFdProductDto {
  @IsUUID('4', { message: 'Valid bankId is required' })
  bankId: string;

  @IsEnum(CustomerCategory, {
    message: 'category must be REGULAR or SENIOR',
  })
  category: CustomerCategory;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  minTenureMonths: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  maxTenureMonths: number;

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(80)
  slabLabel?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'interestRate must be between 0 and 100' })
  @Max(100, { message: 'interestRate must be between 0 and 100' })
  interestRate: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  compoundingPerYear?: number = 4;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsString()
  lastVerified?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'sourceUrl must start with http:// or https://',
  })
  sourceUrl?: string | null;

  @IsOptional()
  @IsString()
  expiresAt?: string | null;
}

export class SaveLoanProductDto {
  @IsUUID('4', { message: 'Valid bankId is required' })
  bankId: string;

  @IsEnum(LoanType, {
    message: 'loanType must be HOME, CAR, PERSONAL, or EDUCATION',
  })
  loanType: LoanType;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'minAmount cannot be negative' })
  minAmount: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'maxAmount cannot be negative' })
  maxAmount: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(480)
  minTenureMonths: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(480)
  maxTenureMonths: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'interestRate must be between 0 and 100' })
  @Max(100, { message: 'interestRate must be between 0 and 100' })
  interestRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'processingFeePercent must be between 0 and 100' })
  @Max(100, { message: 'processingFeePercent must be between 0 and 100' })
  processingFeePercent: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'processingFeeFixed cannot be negative' })
  processingFeeFixed: number;

  @Type(() => Number)
  @IsInt()
  @Min(300)
  @Max(900)
  minCibilScore: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsString()
  lastVerified?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'sourceUrl must start with http:// or https://',
  })
  sourceUrl?: string | null;

  @IsOptional()
  @IsString()
  expiresAt?: string | null;
}

export class SaveCreditCardDto {
  @IsUUID('4', { message: 'Valid bankId is required' })
  bankId: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  cardName: string;

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(40)
  tierLabel?: string = 'SIGNATURE';

  @IsOptional()
  @Transform(trimValue)
  @IsString()
  @MaxLength(30)
  cardTheme?: string = 'navy';

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  bestRewardLabel: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  rewardRateDisplay: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  maxCashbackRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: 'annualFee cannot be negative' })
  annualFee: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  foodRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  fuelRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  shoppingRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  travelRate: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  otherRate: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyRewardCap?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  foodRewardCap?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fuelRewardCap?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shoppingRewardCap?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  travelRewardCap?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  otherRewardCap?: number | null;

  @Type(() => Number)
  @IsInt()
  @Min(300)
  @Max(900)
  minCibilScore: number;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'officialUrl must start with http:// or https://',
  })
  officialUrl?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(600)
  conditions?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsString()
  lastVerified?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @Matches(HTTP_URL_REGEX, {
    message: 'sourceUrl must start with http:// or https://',
  })
  sourceUrl?: string | null;

  @IsOptional()
  @IsString()
  expiresAt?: string | null;
}
