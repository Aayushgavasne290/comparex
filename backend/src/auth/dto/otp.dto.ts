import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OtpChannel } from '../otp-code.entity';
import {
  normalizeIdentifierValue,
  normalizePhoneValue,
  trimValue,
} from './transforms';

export class RequestResetOtpDto {
  @Transform(normalizeIdentifierValue)
  @IsString({ message: 'Email or mobile number is required' })
  @IsNotEmpty({ message: 'Email or mobile number is required' })
  identifier: string;

  @IsOptional()
  @IsEnum(OtpChannel, { message: 'Channel must be EMAIL or PHONE' })
  channel?: OtpChannel;
}

export class VerifyResetOtpDto extends RequestResetOtpDto {
  @Transform(trimValue)
  @IsString({ message: 'OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit OTP' })
  otp: string;
}

export class ResetPasswordWithOtpDto extends VerifyResetOtpDto {
  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(64, { message: 'Password cannot exceed 64 characters' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must contain at least one letter and one number',
  })
  newPassword: string;
}

export class RequestVerifyAccountOtpDto {
  @IsEnum(OtpChannel, { message: 'Channel must be EMAIL or PHONE' })
  channel: OtpChannel;

  @IsOptional()
  @Transform(normalizePhoneValue)
  @IsString()
  @Matches(/^\+[1-9]\d{9,14}$/, {
    message: 'Enter mobile number in E.164 format (e.g. +919876543210)',
  })
  phoneNumber?: string;
}

export class ConfirmVerifyAccountOtpDto extends RequestVerifyAccountOtpDto {
  @Transform(trimValue)
  @IsString({ message: 'OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit OTP' })
  otp: string;
}
