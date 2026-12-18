import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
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
  @Matches(/^\+?[1-9]\d{9,14}$/, {
    message: 'Please enter a valid 10–15 digit mobile number',
  })
  phoneNumber: string;

  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(64, { message: 'Password cannot exceed 64 characters' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'Password must contain at least one letter and one number',
  })
  password: string;
}

export class CompleteRegistrationDto extends RegisterDto {
  @Transform(trimValue)
  @IsString({ message: 'Email OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit email OTP' })
  emailOtp: string;

  @Transform(trimValue)
  @IsString({ message: 'Mobile OTP must be a string' })
  @Matches(/^\d{6}$/, { message: 'Please enter a valid 6-digit mobile OTP' })
  phoneOtp: string;
}
