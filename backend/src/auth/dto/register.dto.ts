import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PERSONA_IDS,
  PersonaId,
} from '../../users/identity.types';
import { OtpChannel } from '../otp-code.entity';
import { AvatarConfigDto } from './profile.dto';
import {
  normalizeEmailValue,
  normalizePhoneValue,
  trimValue,
} from './transforms';

export class RegisterDto {
  @Transform(trimValue)
  @IsString({ message: 'Name must be a string' })
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  @MaxLength(60, { message: 'Name cannot exceed 60 characters' })
  name: string;

  @Transform(normalizeEmailValue)
  @IsEmail({}, { message: 'Please enter a valid email address' })
  email: string;

  @Transform(normalizePhoneValue)
  @IsString({ message: 'Mobile number is required' })
  @IsNotEmpty({ message: 'Mobile number is required' })
  @Matches(/^\+[1-9]\d{9,14}$/, {
    message: 'Enter mobile number in E.164 format (e.g. +919876543210)',
  })
  phoneNumber: string;

  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(64, { message: 'Password cannot exceed 64 characters' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must contain at least one letter and one number',
  })
  password: string;

  @IsOptional()
  @IsEnum(OtpChannel, { message: 'Verification channel must be EMAIL or PHONE' })
  channel?: OtpChannel;
}

export class CompleteRegistrationDto extends RegisterDto {
  @ValidateIf((dto: CompleteRegistrationDto) => dto.channel !== OtpChannel.PHONE)
  @Transform(trimValue)
  @IsString({ message: 'OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit OTP' })
  otp?: string;

  @ValidateIf((dto: CompleteRegistrationDto) => dto.channel === OtpChannel.PHONE)
  @IsString({ message: 'Firebase phone verification token is required' })
  @IsNotEmpty({ message: 'Please verify your mobile number OTP first' })
  firebaseIdToken?: string;

  @IsOptional()
  @Transform(trimValue)
  @IsString({ message: 'Display name must be text' })
  @MinLength(DISPLAY_NAME_MIN_LENGTH)
  @MaxLength(DISPLAY_NAME_MAX_LENGTH)
  displayName?: string;

  @IsOptional()
  @IsIn(PERSONA_IDS)
  persona?: PersonaId;

  @IsOptional()
  @ValidateNested()
  @Type(() => AvatarConfigDto)
  avatarConfig?: AvatarConfigDto;
}
