import { Type } from "class-transformer";
import { IsEnum, IsInt, IsObject, IsOptional, IsString, Max, Min } from "class-validator";
import { MediaAssetKind } from "@prisma/client";

export class CreateUploadSessionDto {
  @IsString()
  fileName: string;

  @IsOptional()
  @IsString()
  contentType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(250_000_000)
  fileSize?: number;

  @IsOptional()
  @IsEnum(MediaAssetKind)
  kind?: MediaAssetKind;

  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsOptional()
  @IsString()
  leadId?: string;

  @IsOptional()
  @IsString()
  dealId?: string;

  @IsOptional()
  @IsString()
  caption?: string;
}

export class AnalyzeMediaDto {
  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  conditionScore?: number;

  @IsOptional()
  @Type(() => Number)
  repairEstimate?: number;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsObject()
  labels?: Record<string, unknown>;
}

export class CompleteUploadSessionDto {
  @IsOptional()
  @IsString()
  checksum?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
