import { CallStatus, ContactType } from "@prisma/client";

export type QuoWebhookPayload = {
  type?: string;
  data?: {
    resource?: Record<string, unknown>;
    context?: Record<string, unknown>;
    links?: { quo?: string | null };
  };
};

export type QuoStructuredFields = {
  sellerName?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone?: string;
  email?: string;
  motivation?: string;
  timeline?: string;
  askingPrice?: string;
  propertyCondition?: string;
  bestCallbackTime?: string;
};

export type NormalizedQuoEvent = {
  eventType: string;
  callId?: string;
  phoneNumberId?: string;
  conversationId?: string;
  callerPhone?: string;
  businessPhone?: string;
  quoLink?: string;
  direction?: string;
  callStatus: CallStatus;
  durationSeconds?: number;
  processingStatus?: string;
  handledByAiAgent: boolean;
  isIncoming: boolean;
  summary?: string;
  transcript?: string;
  recordingUrl?: string;
  structuredFields: QuoStructuredFields;
  leadReady: boolean;
  reviewReason?: string;
};

export const QUO_INTAKE_EVENTS = new Set([
  "call.ringing",
  "call.answered",
  "call.completed",
  "call.forwarded",
  "call.missed",
  "call.recording.completed",
  "call.summary.completed",
  "call.transcript.completed",
  "call.voicemail.completed",
  "message.received",
  "message.delivered",
  "message.failed"
]);

export function normalizeQuoEvent(payload: QuoWebhookPayload): NormalizedQuoEvent {
  const eventType = payload.type ?? "unknown";
  const resource = payload.data?.resource ?? {};
  const context = payload.data?.context ?? {};
  const links = payload.data?.links;
  const eventFields = flattenSonaJobFields(resource);
  const structuredFields = normalizeStructuredFields(eventFields);
  applyAddressFallback(structuredFields);

  const callId = stringValue(resource.callId) ?? stringValue(resource.id);
  const contextPhoneNumberId = stringValue(context.phoneNumberId);
  const participants = objectValue(context.participants);
  const externalParticipants = stringArray(participants?.external);
  const workspaceParticipants = stringArray(participants?.workspace);
  const recipientIdentifiers = stringArray(context.recipientIdentifiers);

  const callerPhone =
    structuredFields.phone ??
    stringValue(resource.fromPhoneNumber) ??
    stringValue(resource.from) ??
    (stringValue(resource.direction) === "incoming" ? externalParticipants[0] : undefined) ??
    stringValue(context.senderIdentifier);
  const businessPhone =
    workspaceParticipants[0] ??
    recipientIdentifiers[0] ??
    stringValue(resource.to) ??
    (stringValue(resource.direction) === "outgoing" ? stringValue(context.senderIdentifier) : undefined);

  if (!structuredFields.phone && callerPhone) structuredFields.phone = callerPhone;

  const summary = joinTextArray(resource.summary) ?? joinSummaryParts(resource);
  const transcript = transcriptText(resource);
  const recordingUrl = firstRecordingUrl(resource);
  const direction = stringValue(resource.direction);
  const statusValue = stringValue(resource.status);
  const handledByAiAgent = booleanValue(resource.handledByAiAgent) || statusValue === "ai-handled";
  const callStatus = mapQuoCallStatus(statusValue, eventType);
  const durationSeconds = numberValue(resource.duration);
  const reviewReason = leadReviewReason(structuredFields, eventType);

  return {
    eventType,
    callId,
    phoneNumberId: contextPhoneNumberId,
    conversationId: stringValue(context.conversationId),
    callerPhone,
    businessPhone,
    quoLink: links?.quo ?? undefined,
    direction,
    callStatus,
    durationSeconds,
    processingStatus: stringValue(resource.processingStatus),
    handledByAiAgent,
    isIncoming: direction === "incoming" || eventType === "message.received",
    summary,
    transcript,
    recordingUrl,
    structuredFields,
    leadReady: !reviewReason,
    reviewReason
  };
}

export function mapStructuredContacts(fields: QuoStructuredFields) {
  const contacts = [];
  if (fields.phone) {
    contacts.push({ type: ContactType.PHONE, value: fields.phone, label: "Quo caller", isPrimary: true, source: "quo_ai_intake" });
  }
  if (fields.email) {
    contacts.push({ type: ContactType.EMAIL, value: fields.email, label: "Quo email", source: "quo_ai_intake" });
  }
  return contacts;
}

export function mapQuoCallStatus(status: string | undefined, eventType = "") {
  switch ((status ?? "").toLowerCase()) {
    case "answered":
    case "ai-handled":
      return CallStatus.COMPLETED;
    case "unanswered":
      return CallStatus.NO_ANSWER;
    case "failed":
      return CallStatus.FAILED;
    case "abandoned":
      return CallStatus.CANCELED;
    default:
      if (eventType === "call.missed") return CallStatus.NO_ANSWER;
      if (eventType === "call.ringing") return CallStatus.RINGING;
      if (eventType === "call.answered") return CallStatus.IN_PROGRESS;
      return CallStatus.COMPLETED;
  }
}

function flattenSonaJobFields(resource: Record<string, unknown>) {
  const fields = new Map<string, unknown>();
  for (const job of arrayValue(resource.jobs)) {
    const result = objectValue(job)?.result;
    for (const item of arrayValue(objectValue(result)?.data)) {
      const object = objectValue(item);
      const name = stringValue(object?.name);
      if (!name) continue;
      fields.set(name, object?.value);
    }
  }
  return fields;
}

function normalizeStructuredFields(fields: Map<string, unknown>): QuoStructuredFields {
  return {
    sellerName: firstMapped(fields, ["seller name", "seller", "owner name", "owner", "full name", "name"]),
    addressLine1: firstMapped(fields, ["property street", "street", "street address", "address line 1", "address", "property address"]),
    city: firstMapped(fields, ["city", "property city"]),
    state: firstMapped(fields, ["state", "property state"]),
    zip: firstMapped(fields, ["zip", "zipcode", "zip code", "postal code", "property zip"]),
    phone: firstMapped(fields, ["phone", "phone number", "seller phone", "caller phone"]),
    email: firstMapped(fields, ["email", "email address", "seller email"]),
    motivation: firstMapped(fields, ["motivation", "seller motivation", "reason for selling"]),
    timeline: firstMapped(fields, ["timeline", "selling timeline", "timeframe"]),
    askingPrice: firstMapped(fields, ["asking price", "price", "seller asking price"]),
    propertyCondition: firstMapped(fields, ["property condition", "condition", "repairs needed"]),
    bestCallbackTime: firstMapped(fields, ["best callback time", "callback time", "best time to call"])
  };
}

function applyAddressFallback(fields: QuoStructuredFields) {
  if (!fields.addressLine1) return;
  if (fields.city && fields.state && fields.zip) return;
  const match = fields.addressLine1.match(/^(.+?),\s*([^,]+),\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  if (!match) return;
  fields.addressLine1 = match[1].trim();
  fields.city ??= match[2].trim();
  fields.state ??= match[3].trim().toUpperCase();
  fields.zip ??= match[4].trim();
}

function leadReviewReason(fields: QuoStructuredFields, eventType: string) {
  const missing = [
    ["property street", fields.addressLine1],
    ["city", fields.city],
    ["state", fields.state],
    ["zip", fields.zip]
  ]
    .filter(([, value]) => !value)
    .map(([label]) => label);
  if (missing.length) return `Missing ${missing.join(", ")} from ${eventType}.`;
  return undefined;
}

function firstMapped(fields: Map<string, unknown>, keys: string[]) {
  const normalized = new Map([...fields.entries()].map(([key, value]) => [normalizeKey(key), value]));
  for (const key of keys) {
    const value = normalized.get(normalizeKey(key));
    const string = valueToString(value);
    if (string) return string;
  }
  return undefined;
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function valueToString(value: unknown) {
  if (value === null || value === undefined) return undefined;
  const string = String(value).trim();
  return string || undefined;
}

function joinSummaryParts(resource: Record<string, unknown>) {
  const summary = joinTextArray(resource.summary);
  const nextSteps = joinTextArray(resource.nextSteps);
  if (summary && nextSteps) return `${summary}\nNext steps: ${nextSteps}`;
  return summary ?? nextSteps;
}

function joinTextArray(value: unknown) {
  const values = stringArray(value);
  return values.length ? values.join("\n") : undefined;
}

function transcriptText(resource: Record<string, unknown>) {
  const direct = stringValue(resource.transcript);
  if (direct) return direct;
  const dialogue = arrayValue(resource.dialogue)
    .map((entry) => {
      const object = objectValue(entry);
      if (!object) return "";
      const speaker = stringValue(object.identifier) ?? stringValue(object.userId) ?? "speaker";
      const content = stringValue(object.content);
      return content ? `${speaker}: ${content}` : "";
    })
    .filter(Boolean);
  return dialogue.length ? dialogue.join("\n") : undefined;
}

function firstRecordingUrl(resource: Record<string, unknown>) {
  const direct = stringValue(resource.recordingUrl);
  if (direct) return direct;
  for (const recording of arrayValue(resource.recordings)) {
    const url = stringValue(objectValue(recording)?.url);
    if (url) return url;
  }
  return undefined;
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function booleanValue(value: unknown) {
  return value === true;
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function arrayValue(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}
