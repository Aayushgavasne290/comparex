import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, Max, Min } from 'class-validator';
import { CustomerCategory } from '../fd-product.entity';

export class CompareFdDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Deposit amount must be a valid number' })
  @Min(1000, { message: 'Deposit amount must be at least ₹1,000' })
  @Max(100000000, { message: 'Deposit amount cannot exceed ₹10,00,00,000' })
  amount: number;

  @Type(() => Number)
  @IsInt({ message: 'Tenure must be a whole number of months' })
  @Min(1, { message: 'Tenure must be at least 1 month' })
  @Max(120, { message: 'Tenure cannot exceed 120 months' })
  tenureMonths: number;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(CustomerCategory, {
    message: 'Category must be REGULAR or SENIOR',
  })
  category: CustomerCategory;
}
