import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { normalizeIdentifierValue, trimValue } from './transforms';

export class RequestResetOtpDto {
  @Transform(normalizeIdentifierValue)
  @IsString({ message: 'Email or mobile number is required' })
  @IsNotEmpty({ message: 'Email or mobile number is required' })
  identifier: string;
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
