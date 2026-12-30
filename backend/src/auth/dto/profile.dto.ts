import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  AVATAR_ACCESSORY_IDS,
  AVATAR_BG_COLORS,
  AVATAR_CHARACTER_IDS,
  AVATAR_EXPRESSION_IDS,
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFIT_COLORS,
  AVATAR_SKIN_TONES,
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  PERSONA_IDS,
  PersonaId,
} from '../../users/identity.types';
import { trimValue } from './transforms';

export class AvatarConfigDto {
  @IsIn(AVATAR_CHARACTER_IDS, { message: 'Unsupported avatar character' })
  character: (typeof AVATAR_CHARACTER_IDS)[number];

  @IsIn(AVATAR_BG_COLORS, { message: 'Unsupported avatar background color' })
  bgColor: string;

  @IsIn(AVATAR_SKIN_TONES, { message: 'Unsupported avatar skin tone' })
  skinTone: string;

  @IsIn(AVATAR_HAIR_COLORS, { message: 'Unsupported avatar hair color' })
  hairColor: string;

  @IsIn(AVATAR_OUTFIT_COLORS, { message: 'Unsupported avatar outfit color' })
  outfitColor: string;

  @IsIn(AVATAR_EXPRESSION_IDS, { message: 'Unsupported avatar expression' })
  expression: (typeof AVATAR_EXPRESSION_IDS)[number];

  @IsIn(AVATAR_ACCESSORY_IDS, { message: 'Unsupported avatar accessory' })
  accessory: (typeof AVATAR_ACCESSORY_IDS)[number];
}

export class UpdateProfileDto {
  @IsOptional()
  @Transform(trimValue)
  @IsString({ message: 'Display name must be text' })
  @MinLength(DISPLAY_NAME_MIN_LENGTH, {
    message: `Display name must be at least ${DISPLAY_NAME_MIN_LENGTH} characters long`,
  })
  @MaxLength(DISPLAY_NAME_MAX_LENGTH, {
    message: `Display name cannot exceed ${DISPLAY_NAME_MAX_LENGTH} characters`,
  })
  displayName?: string;

  @IsOptional()
  @IsIn(PERSONA_IDS, { message: 'Please pick a valid financial persona' })
  persona?: PersonaId;

  @IsOptional()
  @ValidateNested()
  @Type(() => AvatarConfigDto)
  avatarConfig?: AvatarConfigDto;
}

export class CheckDisplayNameQueryDto {
  @Transform(trimValue)
  @IsString({ message: 'Display name is required' })
  @IsNotEmpty({ message: 'Display name is required' })
  @MaxLength(40)
  name: string;
}
