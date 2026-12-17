import { Type } from "class-transformer";
import { IsInt, IsObject, IsOptional, IsString, Max, Min } from "class-validator";
import { DealStatus, OfferStatus } from "@prisma/client";

export class CreateDealDto {
  @IsString()
  propertyId: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  exitStrategy?: string;

  @IsOptional()
  @IsString()
  status?: DealStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertDealAnalysisDto {
  @IsOptional()
  @Type(() => Number)
  arv?: number;

  @IsOptional()
  @Type(() => Number)
  mao?: number;

  @IsOptional()
  @Type(() => Number)
  repairEstimate?: number;

  @IsOptional()
  @Type(() => Number)
  equity?: number;

  @IsOptional()
  @Type(() => Number)
  mortgageBalance?: number;

  @IsOptional()
  @Type(() => Number)
  offerLow?: number;

  @IsOptional()
  @Type(() => Number)
  offerHigh?: number;

  @IsOptional()
  @IsString()
  exitStrategy?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  confidenceScore?: number;

  @IsOptional()
  @IsObject()
  inputs?: Record<string, unknown>;
}

export class CreateOfferDto {
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsString()
  status?: OfferStatus;

  @IsOptional()
  @IsString()
  sellerName?: string;

  @IsOptional()
  @IsString()
  buyerName?: string;

  @IsOptional()
  @IsObject()
  terms?: Record<string, unknown>;
}
