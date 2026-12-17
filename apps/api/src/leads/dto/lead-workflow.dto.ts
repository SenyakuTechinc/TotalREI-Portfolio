import { Type } from "class-transformer";
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min
} from "class-validator";
import {
  ActivityType,
  CallDirection,
  CallDisposition,
  CallStatus,
  ContractDraftStatus,
  LeadQualification,
  LeadStatus,
  TaskStatus,
  TaskPriority
} from "@prisma/client";

export class UpdateLeadDto {
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @IsOptional()
  @IsEnum(LeadQualification)
  qualification?: LeadQualification;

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

  @IsOptional()
  @IsString()
  source?: string;
}

export class UpdateLeadStatusDto {
  @IsEnum(LeadStatus)
  status: LeadStatus;

  @IsOptional()
  @IsString()
  followUpTitle?: string;

  @IsOptional()
  @IsDateString()
  followUpDueDate?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  followUpPriority?: TaskPriority;
}

export class CreateActivityDto {
  @IsEnum(ActivityType)
  type: ActivityType;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class CreateScoreDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  motivationScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  equityScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  distressScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  contactabilityScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  dealPotentialScore?: number;
}

export class CreateMaoCalculationDto {
  @Type(() => Number)
  @IsNumber()
  arv: number;

  @Type(() => Number)
  @IsNumber()
  repairEstimate: number;

  @Type(() => Number)
  @IsNumber()
  investorRulePercent: number;

  @Type(() => Number)
  @IsNumber()
  assignmentFee: number;

  @Type(() => Number)
  @IsNumber()
  closingCosts: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateComparablePropertyDto {
  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  zip: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  distanceMiles?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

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
  @IsNumber()
  salePrice?: number;

  @IsOptional()
  @IsDateString()
  saleDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  pricePerSqft?: number;

  @IsOptional()
  @IsString()
  source?: string;
}

export class CreateCallDto {
  @IsOptional()
  @IsString()
  contactId?: string;

  @IsEnum(CallDirection)
  direction: CallDirection;

  @IsOptional()
  @IsEnum(CallStatus)
  status?: CallStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  recordingUrl?: string;

  @IsOptional()
  @IsString()
  transcript?: string;

  @IsOptional()
  @IsString()
  aiSummary?: string;

  @IsOptional()
  @IsEnum(CallDisposition)
  disposition?: CallDisposition;
}

export class StartCallDto {
  @IsOptional()
  @IsString()
  contactId?: string;

  @IsOptional()
  @IsString()
  from?: string;
}

export class SummarizeCallDto {
  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  transcript?: string;
}

export class CreateContractDraftDto {
  @IsOptional()
  @IsString()
  templateId?: string;

  @IsOptional()
  @IsEnum(ContractDraftStatus)
  status?: ContractDraftStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  purchasePrice?: number;

  @IsOptional()
  @IsString()
  buyerName?: string;

  @IsOptional()
  @IsString()
  sellerName?: string;

  @IsOptional()
  @IsString()
  propertyAddress?: string;
}

export class CreateFollowUpTaskDto {
  @IsString()
  title: string;

  @IsDateString()
  dueDate: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;
}

export class UpdateFollowUpTaskDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;
}
