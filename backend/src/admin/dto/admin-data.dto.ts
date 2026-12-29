import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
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
  ValidateNested,
} from 'class-validator';
import { trimValue } from '../../auth/dto/transforms';
import { BankInstitutionType } from '../../banks/bank.entity';
import { CustomerCategory } from '../../fd/fd-product.entity';
import { LoanType } from '../../loans/loan-product.entity';
import { UserRole } from '../../users/user.entity';

const HTTP_URL_REGEX = /^https?:\/\/[^\s<>"]+$/i;
const MEDIA_PATH_OR_URL_REGEX = /^(https?:\/\/[^\s<>"]+|\/[a-zA-Z0-9/_.-]+\.(png|jpg|jpeg|webp|svg))$/i;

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
  @IsString()
  sortBy?:
    | 'createdAt'
    | 'lastLogin'
    | 'lastSeen'
    | 'totalLogins'
    | 'name'
    | 'email'
    | 'role'
    | 'isBlocked';

  @IsOptional()
  @IsString()
  sortDir?: 'ASC' | 'DESC';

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

export class LoginActivityQueryDto {
  @IsOptional()
  @Transform(trimValue)
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  dateFrom?: string;

  @IsOptional()
  @IsString()
  dateTo?: string;

  @IsOptional()
  @IsString()
  eventType?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  sortBy?: 'loginTime' | 'email' | 'eventType' | 'success';

  @IsOptional()
  @IsString()
  sortDir?: 'ASC' | 'DESC';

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
  limit?: number = 25;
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
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(255)
  @Matches(MEDIA_PATH_OR_URL_REGEX, {
    message: 'logoPath must be an http(s) URL or a valid /uploads or /logos image path',
  })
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
  @MaxLength(255)
  @Matches(MEDIA_PATH_OR_URL_REGEX, {
    message: 'cardImageUrl must be an http(s) URL or valid uploaded image path',
  })
  cardImageUrl?: string | null;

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

export class UpdateHomeVerifiedTextDto {
  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(120, {
    message: 'Home verified text cannot exceed 120 characters.',
  })
  verifiedText?: string | null;
}

export class BulkUpdateBankRatesDto {
  @IsUUID('4', { message: 'Valid bankId is required' })
  bankId: string;

  @IsString()
  @Matches(/^(FD|LOAN)$/, { message: 'productType must be FD or LOAN' })
  productType: 'FD' | 'LOAN';

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  categoryOrLoanType?: string | null;

  @IsString()
  @Matches(/^(DELTA|SET)$/, { message: 'mode must be DELTA or SET' })
  mode: 'DELTA' | 'SET';

  @Type(() => Number)
  @IsNumber()
  @Min(-100)
  @Max(100)
  value: number;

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
}

export class RateCsvImportDto {
  @IsString()
  @Matches(/^(FD|LOAN)$/, { message: 'target must be FD or LOAN' })
  target: 'FD' | 'LOAN';

  @IsString()
  @IsNotEmpty({ message: 'CSV content is required' })
  @MaxLength(500000, { message: 'CSV payload cannot exceed 500 KB' })
  csvText: string;
}

export class SiteFaqItemDto {
  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  question: string;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(800)
  answer: string;
}

export class UpdateSiteContentDto {
  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(120)
  heroHeading?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(300)
  heroSubtext?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(120)
  ratesUpdatedLabel?: string | null;

  @IsOptional()
  @Transform(nullableTrimValue)
  @IsString()
  @MaxLength(300)
  footerDisclaimer?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => SiteFaqItemDto)
  faqs?: SiteFaqItemDto[];
}

export class ToolVisibilityDto {
  @IsBoolean()
  enabled: boolean;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  message: string;
}

export class ToolsVisibilityMapDto {
  @ValidateNested()
  @Type(() => ToolVisibilityDto)
  FD: ToolVisibilityDto;

  @ValidateNested()
  @Type(() => ToolVisibilityDto)
  LOANS: ToolVisibilityDto;

  @ValidateNested()
  @Type(() => ToolVisibilityDto)
  CARDS: ToolVisibilityDto;

  @ValidateNested()
  @Type(() => ToolVisibilityDto)
  AI_ASSISTANT: ToolVisibilityDto;
}

export class UpdateSiteVisibilityDto {
  @IsBoolean()
  maintenanceMode: boolean;

  @Transform(trimValue)
  @IsString()
  @IsNotEmpty()
  @MaxLength(240)
  maintenanceMessage: string;

  @ValidateNested()
  @Type(() => ToolsVisibilityMapDto)
  tools: ToolsVisibilityMapDto;
}
