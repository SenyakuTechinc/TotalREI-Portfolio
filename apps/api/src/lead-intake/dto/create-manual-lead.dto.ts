import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested
} from "class-validator";
import { ContactType, TaskPriority } from "@prisma/client";

export class ManualPropertyDto {
  @IsString()
  addressLine1: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  zip: string;

  @IsOptional()
  @IsString()
  county?: string;

  @IsOptional()
  @IsString()
  parcelNumber?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  propertyType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  beds?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  baths?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  squareFeet?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  lotSize?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  yearBuilt?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  estimatedValue?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  lastSalePrice?: number;
}

export class ManualOwnerDto {
  @IsString()
  fullName: string;

  @IsOptional()
  @IsString()
  mailingAddress?: string;

  @IsOptional()
  @IsString()
  mailingCity?: string;

  @IsOptional()
  @IsString()
  mailingState?: string;

  @IsOptional()
  @IsString()
  mailingZip?: string;

  @IsOptional()
  @IsBoolean()
  isAbsenteeOwner?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ownershipLengthYears?: number;
}

export class ManualContactDto {
  @IsEnum(ContactType)
  type: ContactType;

  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  confidenceScore?: number;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsBoolean()
  isDoNotCall?: boolean;

  @IsOptional()
  @IsString()
  source?: string;
}

export class CreateManualLeadDto {
  @ValidateNested()
  @Type(() => ManualPropertyDto)
  property: ManualPropertyDto;

  @ValidateNested()
  @Type(() => ManualOwnerDto)
  owner: ManualOwnerDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManualContactDto)
  contacts?: ManualContactDto[];

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  estimatedValue?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
