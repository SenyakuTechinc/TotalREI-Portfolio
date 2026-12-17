import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsInt, IsObject, IsOptional, IsString, Max, Min, ValidateNested } from "class-validator";

export class DiscoveryPointDto {
  @Type(() => Number)
  latitude: number;

  @Type(() => Number)
  longitude: number;
}

export class DiscoverySearchDto {
  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsObject()
  viewport?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiscoveryPointDto)
  polygon?: DiscoveryPointDto[];

  @IsOptional()
  @IsObject()
  filters?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  sort?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 25;
}

export class SaveDiscoverySearchDto extends DiscoverySearchDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isShared?: boolean;
}

export class DiscoveryBulkDto {
  @IsString()
  action: "convert" | "export";

  @IsArray()
  @IsString({ each: true })
  propertyIds: string[];
}
