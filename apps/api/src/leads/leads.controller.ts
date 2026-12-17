import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { UserRole } from "@prisma/client";
import { Permission } from "../business/permissions";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { Permissions } from "../common/guards/permissions.decorator";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Roles } from "../common/guards/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { CreateManualLeadDto } from "../lead-intake/dto/create-manual-lead.dto";
import { LeadIntakeService } from "../lead-intake/lead-intake.service";
import { LeadQueryDto } from "./dto/lead-query.dto";
import {
  CreateActivityDto,
  CreateCallDto,
  CreateComparablePropertyDto,
  CreateContractDraftDto,
  CreateFollowUpTaskDto,
  CreateMaoCalculationDto,
  CreateScoreDto,
  StartCallDto,
  SummarizeCallDto,
  UpdateFollowUpTaskDto,
  UpdateLeadDto,
  UpdateLeadStatusDto
} from "./dto/lead-workflow.dto";
import { LeadsService } from "./leads.service";

@Controller("leads")
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class LeadsController {
  constructor(
    private readonly leadsService: LeadsService,
    private readonly leadIntakeService: LeadIntakeService
  ) {}

  @Post("manual")
  @Permissions(Permission.LeadCreate)
  createManual(@Body() dto: CreateManualLeadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leadIntakeService.createManual(dto, user);
  }

  @Post("import/manual")
  @Permissions(Permission.LeadCreate)
  createManualAlias(@Body() dto: CreateManualLeadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leadIntakeService.createManual(dto, user);
  }

  @Post("import/csv")
  @Permissions(Permission.LeadImport)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: Number(process.env.CSV_UPLOAD_MAX_BYTES ?? 5_000_000) } }))
  importCsv(
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadIntakeService.importCsv(file, user);
  }

  @Get()
  @Permissions(Permission.LeadRead)
  findAll(@Query() query: LeadQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.findAll(query, user);
  }

  @Get(":id/activities")
  @Permissions(Permission.LeadRead)
  listActivities(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listActivities(id, user);
  }

  @Post(":id/activities")
  @Permissions(Permission.LeadUpdate)
  createActivity(
    @Param("id") id: string,
    @Body() dto: CreateActivityDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createActivity(id, dto, user);
  }

  @Post(":id/score")
  @Permissions(Permission.LeadUpdate)
  recalculateScore(
    @Param("id") id: string,
    @Body() dto: CreateScoreDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.recalculateScore(id, dto, user);
  }

  @Get(":id/mao")
  @Permissions(Permission.LeadRead)
  listMao(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listMao(id, user);
  }

  @Post(":id/mao")
  @Permissions(Permission.LeadUpdate)
  createMao(
    @Param("id") id: string,
    @Body() dto: CreateMaoCalculationDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createMao(id, dto, user);
  }

  @Get(":id/comps")
  @Permissions(Permission.LeadRead)
  listComps(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listComps(id, user);
  }

  @Post(":id/comps")
  @Permissions(Permission.LeadUpdate)
  createComp(
    @Param("id") id: string,
    @Body() dto: CreateComparablePropertyDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createComp(id, dto, user);
  }

  @Get(":id/calls")
  @Permissions(Permission.LeadRead)
  listCalls(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listCalls(id, user);
  }

  @Post(":id/calls")
  @Permissions(Permission.LeadCall)
  createCall(
    @Param("id") id: string,
    @Body() dto: CreateCallDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createCall(id, dto, user);
  }

  @Post(":id/calls/start")
  @Permissions(Permission.LeadCall)
  startCall(
    @Param("id") id: string,
    @Body() dto: StartCallDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.startCall(id, dto, user);
  }

  @Post(":id/calls/:callId/summary")
  @Permissions(Permission.LeadUpdate)
  summarizeCall(
    @Param("id") id: string,
    @Param("callId") callId: string,
    @Body() dto: SummarizeCallDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.summarizeCall(id, callId, dto, user);
  }

  @Get(":id/contracts")
  @Permissions(Permission.ContractDraft)
  listContracts(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listContracts(id, user);
  }

  @Post(":id/contracts/draft")
  @Permissions(Permission.ContractDraft)
  createContractDraft(
    @Param("id") id: string,
    @Body() dto: CreateContractDraftDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createContractDraft(id, dto, user);
  }

  @Get(":id")
  @Permissions(Permission.LeadRead)
  findOne(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.findOne(id, user);
  }

  @Get(":id/tasks")
  @Permissions(Permission.LeadRead)
  listTasks(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.listTasks(id, user);
  }

  @Post(":id/tasks")
  @Permissions(Permission.LeadUpdate)
  createTask(
    @Param("id") id: string,
    @Body() dto: CreateFollowUpTaskDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.createTask(id, dto, user);
  }

  @Patch(":id/tasks/:taskId")
  @Permissions(Permission.LeadUpdate)
  updateTask(
    @Param("id") id: string,
    @Param("taskId") taskId: string,
    @Body() dto: UpdateFollowUpTaskDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.updateTask(id, taskId, dto, user);
  }

  @Patch(":id/status")
  @Permissions(Permission.LeadUpdate)
  updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateLeadStatusDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.leadsService.updateStatus(id, dto, user);
  }

  @Patch(":id")
  @Permissions(Permission.LeadUpdate)
  update(@Param("id") id: string, @Body() dto: UpdateLeadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.update(id, dto, user);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @Permissions(Permission.LeadDelete)
  remove(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leadsService.remove(id, user);
  }
}
