import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { trimValue } from '../../auth/dto/transforms';
import { ComparisonToolType } from '../saved-comparison.entity';

export const COMPARISON_TOOLS: readonly ComparisonToolType[] = [
  'FD',
  'LOANS',
  'CARDS',
];

export class SaveComparisonDto {
  @IsIn(COMPARISON_TOOLS, { message: 'Tool must be FD, LOANS, or CARDS' })
  tool: ComparisonToolType;

  @Transform(trimValue)
  @IsString({ message: 'Title must be a string' })
  @IsNotEmpty({ message: 'Please enter a comparison title' })
  @MinLength(2, { message: 'Title must be at least 2 characters' })
  @MaxLength(120, { message: 'Title cannot exceed 120 characters' })
  title: string;

  @IsObject({ message: 'Input summary must be a valid object' })
  inputSummary: Record<string, unknown>;

  @IsArray({ message: 'Result summary must be a list of offers' })
  @ArrayMinSize(1, { message: 'Select or include at least 1 result to save' })
  @ArrayMaxSize(10, { message: 'Result snapshot cannot exceed 10 items' })
  resultSummary: Array<Record<string, unknown>>;
}
