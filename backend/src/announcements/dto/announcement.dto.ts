import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { AnnouncementType } from '../announcement.entity';

@ValidatorConstraint({ name: 'isAfterStartDate', async: false })
export class IsAfterStartDateConstraint
  implements ValidatorConstraintInterface
{
  validate(
    endsAt: unknown,
    args: ValidationArguments,
  ): boolean {
    if (endsAt === null || endsAt === undefined || endsAt === '') {
      return true;
    }
    const obj = args.object as { startsAt?: unknown };
    if (!obj.startsAt) {
      return true;
    }
    const startMs = new Date(String(obj.startsAt)).getTime();
    const endMs = new Date(String(endsAt)).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      return false;
    }
    return endMs > startMs;
  }

  defaultMessage(): string {
    return 'endsAt must be after startsAt';
  }
}

export class CreateAnnouncementDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 80)
  title: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(5, 280)
  message: string;

  @IsEnum(AnnouncementType)
  type: AnnouncementType;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @IsDateString()
  @Validate(IsAfterStartDateConstraint)
  endsAt?: string | null;
}

export class UpdateAnnouncementDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 80)
  title?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(5, 280)
  message?: string;

  @IsOptional()
  @IsEnum(AnnouncementType)
  type?: AnnouncementType;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @IsOptional()
  @IsDateString()
  @Validate(IsAfterStartDateConstraint)
  endsAt?: string | null;
}
