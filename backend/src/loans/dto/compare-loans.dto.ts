import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, Max, Min } from 'class-validator';
import { LoanType } from '../loan-product.entity';

export class CompareLoansDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Loan amount must be a valid number' })
  @Min(10000, { message: 'Loan amount must be at least ₹10,000' })
  @Max(100000000, { message: 'Loan amount cannot exceed ₹10,00,00,000' })
  amount: number;

  @Type(() => Number)
  @IsInt({ message: 'Tenure must be a whole number of months' })
  @Min(1, { message: 'Tenure must be at least 1 month' })
  @Max(360, { message: 'Tenure cannot exceed 360 months' })
  tenureMonths: number;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(LoanType, {
    message: 'Loan type must be HOME, PERSONAL, EDUCATION, or CAR',
  })
  loanType: LoanType;
}
