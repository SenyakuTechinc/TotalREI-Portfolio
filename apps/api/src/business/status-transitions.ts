import { LeadStatus } from "@prisma/client";

const allowedTransitions: Record<LeadStatus, LeadStatus[]> = {
  NEW: [LeadStatus.SKIP_TRACED, LeadStatus.CONTACTED, LeadStatus.DEAD],
  SKIP_TRACED: [LeadStatus.CONTACTED, LeadStatus.DEAD],
  CONTACTED: [LeadStatus.INTERESTED, LeadStatus.APPOINTMENT_SET, LeadStatus.DEAD],
  INTERESTED: [LeadStatus.APPOINTMENT_SET, LeadStatus.OFFER_MADE, LeadStatus.DEAD],
  APPOINTMENT_SET: [LeadStatus.OFFER_MADE, LeadStatus.DEAD],
  OFFER_MADE: [LeadStatus.CONTRACT_SENT, LeadStatus.DEAD],
  CONTRACT_SENT: [LeadStatus.UNDER_CONTRACT, LeadStatus.DEAD],
  UNDER_CONTRACT: [LeadStatus.CLOSED, LeadStatus.DEAD],
  CLOSED: [],
  DEAD: [LeadStatus.NEW]
};

export function canTransitionLeadStatus(from: LeadStatus, to: LeadStatus) {
  return from === to || allowedTransitions[from].includes(to);
}

export function transitionErrorMessage(from: LeadStatus, to: LeadStatus) {
  return `Lead status cannot transition from ${from} to ${to}.`;
}
