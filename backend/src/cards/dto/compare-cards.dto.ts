import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class CompareCardsDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500000)
  food: number = 12000;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500000)
  fuel: number = 6000;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500000)
  shopping: number = 15000;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500000)
  travel: number = 8000;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500000)
  other: number = 9000;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(300)
  @Max(900)
  cibilScore?: number;
}
