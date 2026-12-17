import { UserRole } from "@prisma/client";

export enum Permission {
  DiscoveryRead = "discovery:read",
  DiscoverySave = "discovery:save",
  DiscoveryConvert = "discovery:convert",
  DiscoveryExport = "discovery:export",
  PropertyRead = "property:read",
  PropertyUpdate = "property:update",
  SellerRead = "seller:read",
  SellerViewContact = "seller:view_contact",
  SellerSkipTrace = "seller:skip_trace",
  LeadRead = "lead:read",
  LeadCreate = "lead:create",
  LeadUpdate = "lead:update",
  LeadDelete = "lead:delete",
  LeadImport = "lead:import",
  LeadCall = "lead:call",
  DealRead = "deal:read",
  DealCreate = "deal:create",
  DealUpdate = "deal:update",
  DealCreateOffer = "deal:create_offer",
  DealApproveOffer = "deal:approve_offer",
  MediaRead = "media:read",
  MediaRequest = "media:request",
  MediaUpload = "media:upload",
  MediaAnalyze = "media:analyze",
  BuyerRead = "buyer:read",
  BuyerManage = "buyer:manage",
  DispositionRead = "disposition:read",
  DispositionSend = "disposition:send",
  ContractDraft = "contract:draft",
  AnalyticsRead = "analytics:read",
  AuditRead = "audit:read",
  UserManage = "user:manage",
  SettingsManage = "settings:manage"
}

const rolePermissions: Record<UserRole, Permission[]> = {
  OWNER: Object.values(Permission),
  ADMIN: Object.values(Permission),
  MANAGER: [
    Permission.DiscoveryRead,
    Permission.DiscoverySave,
    Permission.DiscoveryConvert,
    Permission.DiscoveryExport,
    Permission.PropertyRead,
    Permission.PropertyUpdate,
    Permission.SellerRead,
    Permission.SellerViewContact,
    Permission.SellerSkipTrace,
    Permission.LeadRead,
    Permission.LeadCreate,
    Permission.LeadUpdate,
    Permission.LeadImport,
    Permission.LeadCall,
    Permission.DealRead,
    Permission.DealCreate,
    Permission.DealUpdate,
    Permission.DealCreateOffer,
    Permission.MediaRead,
    Permission.MediaRequest,
    Permission.MediaUpload,
    Permission.MediaAnalyze,
    Permission.BuyerRead,
    Permission.BuyerManage,
    Permission.DispositionRead,
    Permission.DispositionSend,
    Permission.ContractDraft,
    Permission.AnalyticsRead,
    Permission.SettingsManage
  ],
  ACQUISITIONS_MANAGER: [
    Permission.DiscoveryRead,
    Permission.DiscoverySave,
    Permission.DiscoveryConvert,
    Permission.DiscoveryExport,
    Permission.PropertyRead,
    Permission.PropertyUpdate,
    Permission.SellerRead,
    Permission.SellerViewContact,
    Permission.SellerSkipTrace,
    Permission.LeadRead,
    Permission.LeadCreate,
    Permission.LeadUpdate,
    Permission.LeadImport,
    Permission.LeadCall,
    Permission.DealRead,
    Permission.DealCreate,
    Permission.DealUpdate,
    Permission.DealCreateOffer,
    Permission.MediaRead,
    Permission.MediaRequest,
    Permission.MediaUpload,
    Permission.MediaAnalyze,
    Permission.ContractDraft,
    Permission.AnalyticsRead
  ],
  ACQUISITION_REP: [
    Permission.DiscoveryRead,
    Permission.DiscoverySave,
    Permission.DiscoveryConvert,
    Permission.PropertyRead,
    Permission.SellerRead,
    Permission.SellerViewContact,
    Permission.LeadRead,
    Permission.LeadCreate,
    Permission.LeadUpdate,
    Permission.LeadCall,
    Permission.DealRead,
    Permission.DealCreate,
    Permission.DealUpdate,
    Permission.DealCreateOffer,
    Permission.MediaRead,
    Permission.MediaRequest,
    Permission.MediaUpload,
    Permission.ContractDraft
  ],
  FIELD_REP: [
    Permission.PropertyRead,
    Permission.LeadRead,
    Permission.MediaRead,
    Permission.MediaUpload
  ],
  DISPOSITION_MANAGER: [
    Permission.PropertyRead,
    Permission.LeadRead,
    Permission.DealRead,
    Permission.MediaRead,
    Permission.BuyerRead,
    Permission.BuyerManage,
    Permission.DispositionRead,
    Permission.DispositionSend,
    Permission.AnalyticsRead
  ],
  VIEWER: [
    Permission.DiscoveryRead,
    Permission.PropertyRead,
    Permission.LeadRead,
    Permission.DealRead,
    Permission.MediaRead,
    Permission.BuyerRead,
    Permission.DispositionRead,
    Permission.AnalyticsRead
  ]
};

export function roleHasPermission(role: UserRole, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function assertAssignedLeadAccess(input: {
  role: UserRole;
  userId: string;
  assignedUserId?: string | null;
}) {
  return (
    (input.role !== UserRole.ACQUISITION_REP && input.role !== UserRole.FIELD_REP) ||
    !input.assignedUserId ||
    input.assignedUserId === input.userId
  );
}
