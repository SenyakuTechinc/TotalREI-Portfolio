import { Body, Controller, Param, Post, UseGuards } from "@nestjs/common";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AnalyzeMediaDto, CompleteUploadSessionDto, CreateUploadSessionDto } from "./dto/media.dto";
import { MediaService } from "./media.service";

@Controller("media")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post("upload-session")
  @Permissions(Permission.MediaRequest)
  createUploadSession(@Body() dto: CreateUploadSessionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.mediaService.createUploadSession(dto, user);
  }

  @Post("upload-session/:id/complete")
  @Permissions(Permission.MediaUpload)
  completeUploadSession(
    @Param("id") id: string,
    @Body() dto: CompleteUploadSessionDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.mediaService.completeUploadSession(id, dto, user);
  }

  @Post(":id/analyze")
  @Permissions(Permission.MediaAnalyze)
  analyze(@Param("id") id: string, @Body() dto: AnalyzeMediaDto, @CurrentUser() user: AuthenticatedUser) {
    return this.mediaService.analyze(id, dto, user);
  }
}
