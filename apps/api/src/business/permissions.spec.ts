import { describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import { Permission, assertAssignedLeadAccess, roleHasPermission } from "./permissions";

describe("permissions", () => {
  it("allows admins to import and delete leads", () => {
    expect(roleHasPermission(UserRole.ADMIN, Permission.LeadImport)).toBe(true);
    expect(roleHasPermission(UserRole.ADMIN, Permission.LeadDelete)).toBe(true);
  });

  it("keeps viewers read-only", () => {
    expect(roleHasPermission(UserRole.VIEWER, Permission.LeadRead)).toBe(true);
    expect(roleHasPermission(UserRole.VIEWER, Permission.LeadUpdate)).toBe(false);
    expect(roleHasPermission(UserRole.VIEWER, Permission.SellerViewContact)).toBe(false);
    expect(roleHasPermission(UserRole.VIEWER, Permission.DispositionSend)).toBe(false);
  });

  it("maps platform permissions to specialized roles", () => {
    expect(roleHasPermission(UserRole.ACQUISITIONS_MANAGER, Permission.DiscoveryConvert)).toBe(true);
    expect(roleHasPermission(UserRole.ACQUISITIONS_MANAGER, Permission.DealCreateOffer)).toBe(true);
    expect(roleHasPermission(UserRole.DISPOSITION_MANAGER, Permission.BuyerManage)).toBe(true);
    expect(roleHasPermission(UserRole.DISPOSITION_MANAGER, Permission.DispositionSend)).toBe(true);
    expect(roleHasPermission(UserRole.FIELD_REP, Permission.MediaUpload)).toBe(true);
    expect(roleHasPermission(UserRole.FIELD_REP, Permission.DiscoveryExport)).toBe(false);
  });

  it("restricts acquisition reps to their assigned leads", () => {
    expect(assertAssignedLeadAccess({ role: UserRole.ACQUISITION_REP, userId: "rep-1", assignedUserId: "rep-1" })).toBe(true);
    expect(assertAssignedLeadAccess({ role: UserRole.ACQUISITION_REP, userId: "rep-1", assignedUserId: "rep-2" })).toBe(false);
    expect(assertAssignedLeadAccess({ role: UserRole.FIELD_REP, userId: "field-1", assignedUserId: "field-2" })).toBe(false);
    expect(assertAssignedLeadAccess({ role: UserRole.MANAGER, userId: "mgr", assignedUserId: "rep-2" })).toBe(true);
  });
});
