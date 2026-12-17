import { Lead, Overview } from "./types";

const now = new Date().toISOString();
const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

export const sampleOverview: Overview = {
  totalLeads: 4,
  hotLeads: 3,
  followUpsDue: 1,
  callsThisWeek: 4,
  offersPending: 1,
  pipelineValue: 1023000
};

export const sampleLeads: Lead[] = [
  {
    id: "demo-lead-1",
    source: "manual",
    status: "INTERESTED",
    qualification: "HOT",
    priority: "URGENT",
    estimatedValue: 315000,
    notes: "Seller needs a quick close and has visible repair concerns.",
    createdAt: now,
    updatedAt: now,
    property: {
      id: "property-1",
      addressLine1: "11805 Buckeye Rd",
      city: "Cleveland",
      state: "OH",
      zip: "44120",
      beds: 3,
      baths: 2,
      squareFeet: 1680,
      estimatedValue: 315000,
      yearBuilt: 1978
    },
    owner: {
      id: "owner-1",
      fullName: "Maria Santos",
      isAbsenteeOwner: false,
      contacts: [
      { id: "contact-1", type: "PHONE", value: "+12165550110", label: "Mobile", isPrimary: true },
        { id: "contact-2", type: "EMAIL", value: "maria.santos@example.com", label: "Personal" }
      ]
    },
    assignedUser: { id: "user-1", name: "Avery Morgan", email: "avery@totalrei.local", role: "ADMIN" },
    scores: [{ id: "score-1", totalScore: 86, classification: "HOT" }],
    followUpTasks: [
      { id: "task-1", title: "Confirm repair scope", dueDate: tomorrow, status: "OPEN", priority: "URGENT" }
    ],
    maoCalculations: [
      { id: "mao-1", arv: 355000, repairEstimate: 42000, maxAllowableOffer: 188000, spread: 125000, createdAt: now }
    ],
    activities: [
      { id: "activity-1", title: "Lead imported", type: "NOTE", createdAt: now },
      { id: "activity-2", title: "Initial score generated", type: "SCORE_UPDATED", createdAt: now }
    ],
    calls: [
      { id: "call-1", status: "COMPLETED", direction: "OUTBOUND", disposition: "INTERESTED", durationSeconds: 410, createdAt: now }
    ],
    contractDrafts: [
      { id: "contract-1", status: "DRAFT", purchasePrice: 188000, sellerName: "Maria Santos", propertyAddress: "11805 Buckeye Rd", createdAt: now, template: { name: "Ohio Purchase Agreement - Draft", type: "PURCHASE_AGREEMENT" } }
    ],
    comparableProperties: [
      { id: "comp-1", address: "Comparable Sale 1", city: "Cleveland", state: "OH", zip: "44120", salePrice: 340800, pricePerSqft: 203, distanceMiles: 0.4 }
    ],
    _count: { activities: 2, calls: 1, followUpTasks: 1 }
  },
  {
    id: "demo-lead-2",
    source: "csv_import",
    status: "APPOINTMENT_SET",
    qualification: "WARM",
    priority: "HIGH",
    estimatedValue: 284000,
    createdAt: now,
    updatedAt: now,
    property: {
      id: "property-2",
      addressLine1: "3278 W 44th St",
      city: "Cleveland",
      state: "OH",
      zip: "44109",
      beds: 4,
      baths: 2.5,
      squareFeet: 2105,
      estimatedValue: 284000,
      yearBuilt: 1986
    },
    owner: { id: "owner-2", fullName: "Thomas Nguyen", isAbsenteeOwner: true, contacts: [{ id: "contact-3", type: "PHONE", value: "+12165550133" }] },
    assignedUser: { id: "user-2", name: "Jordan Lee", email: "jordan@totalrei.local", role: "ACQUISITION_REP" },
    scores: [{ id: "score-2", totalScore: 72, classification: "WARM" }],
    followUpTasks: [{ id: "task-2", title: "Appointment prep", dueDate: tomorrow, status: "OPEN", priority: "HIGH" }],
    maoCalculations: [{ id: "mao-2", arv: 330000, repairEstimate: 38000, maxAllowableOffer: 177000, spread: 115000, createdAt: now }],
    activities: [{ id: "activity-3", title: "Appointment set", type: "STATUS_CHANGE", createdAt: now }],
    calls: [],
    contractDrafts: [],
    comparableProperties: [],
    _count: { activities: 1, calls: 0, followUpTasks: 1 }
  },
  {
    id: "demo-lead-3",
    source: "property_api",
    status: "NEW",
    qualification: "HIGH_POTENTIAL",
    priority: "HIGH",
    estimatedValue: 236000,
    createdAt: now,
    updatedAt: now,
    property: {
      id: "property-3",
      addressLine1: "14502 Kinsman Rd",
      city: "Cleveland",
      state: "OH",
      zip: "44120",
      beds: 3,
      baths: 1.5,
      squareFeet: 1420,
      estimatedValue: 236000,
      yearBuilt: 1969
    },
    owner: { id: "owner-3", fullName: "Ellen Brooks", isAbsenteeOwner: true, contacts: [{ id: "contact-4", type: "PHONE", value: "+12165550189" }] },
    assignedUser: { id: "user-2", name: "Jordan Lee", email: "jordan@totalrei.local", role: "ACQUISITION_REP" },
    scores: [{ id: "score-3", totalScore: 78, classification: "HIGH_POTENTIAL" }],
    followUpTasks: [{ id: "task-3", title: "First contact attempt", dueDate: now, status: "OPEN", priority: "HIGH" }],
    maoCalculations: [],
    activities: [],
    calls: [],
    contractDrafts: [],
    comparableProperties: [],
    _count: { activities: 0, calls: 0, followUpTasks: 1 }
  },
  {
    id: "demo-lead-4",
    source: "driving_for_dollars",
    status: "CONTACTED",
    qualification: "COLD",
    priority: "MEDIUM",
    estimatedValue: 188000,
    createdAt: now,
    updatedAt: now,
    property: {
      id: "property-4",
      addressLine1: "7206 Colgate Ave",
      city: "Cleveland",
      state: "OH",
      zip: "44102",
      beds: 2,
      baths: 1,
      squareFeet: 1120,
      estimatedValue: 188000,
      yearBuilt: 1958
    },
    owner: { id: "owner-4", fullName: "Robert King", isAbsenteeOwner: true, contacts: [{ id: "contact-5", type: "PHONE", value: "+12165550142" }] },
    assignedUser: { id: "user-2", name: "Jordan Lee", email: "jordan@totalrei.local", role: "ACQUISITION_REP" },
    scores: [{ id: "score-4", totalScore: 44, classification: "COLD" }],
    followUpTasks: [],
    maoCalculations: [],
    activities: [],
    calls: [],
    contractDrafts: [],
    comparableProperties: [],
    _count: { activities: 0, calls: 0, followUpTasks: 0 }
  }
];
