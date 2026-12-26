import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';
import { normalizeEmailValue, trimValue } from '../../auth/dto/transforms';

export class AdminLoginDto {
  @Transform(normalizeEmailValue)
  @IsEmail({}, { message: 'Please enter a valid admin email address' })
  email: string;

  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}

export class AdminVerifyOtpDto {
  @IsString({ message: 'Challenge token is required' })
  @IsNotEmpty({ message: 'Challenge token is required' })
  challengeToken: string;

  @Transform(trimValue)
  @IsString({ message: 'OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit OTP' })
  otp: string;
}

export class AdminResendOtpDto {
  @IsString({ message: 'Challenge token is required' })
  @IsNotEmpty({ message: 'Challenge token is required' })
  challengeToken: string;
}
