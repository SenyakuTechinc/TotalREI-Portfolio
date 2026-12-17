import { ServiceUnavailableException } from "@nestjs/common";
import { LeadStatus } from "@prisma/client";
import { AiCallSummary, AiCallSummaryInput, AiProvider } from "./ai-provider.interface";

type OpenAiResponse = {
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
  error?: { message?: string };
};

const summarySchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    motivation: { type: ["string", "null"] },
    timeline: { type: ["string", "null"] },
    askingPrice: { type: ["string", "null"] },
    propertyCondition: { type: ["string", "null"] },
    recommendedStatus: {
      type: ["string", "null"],
      enum: [...Object.values(LeadStatus), null]
    },
    confidence: { type: "number", minimum: 0, maximum: 1 }
  },
  required: [
    "summary",
    "motivation",
    "timeline",
    "askingPrice",
    "propertyCondition",
    "recommendedStatus",
    "confidence"
  ],
  additionalProperties: false
};

export class OpenAiProvider implements AiProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string
  ) {}

  async summarizeCall(input: AiCallSummaryInput): Promise<AiCallSummary> {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: this.model,
        input: [
          {
            role: "developer",
            content:
              "Extract wholesale real estate acquisition call facts. Do not recommend automatic status changes; return a recommendedStatus only for human review."
          },
          {
            role: "user",
            content: JSON.stringify({
              currentLeadStatus: input.currentLeadStatus,
              notes: input.notes,
              transcript: input.transcript
            })
          }
        ],
        text: {
          format: {
            type: "json_schema",
            name: "totalrei_call_summary",
            schema: summarySchema,
            strict: true
          }
        }
      })
    });

    const body = (await response.json().catch(() => ({}))) as OpenAiResponse;
    if (!response.ok) {
      throw new ServiceUnavailableException(body.error?.message ?? `OpenAI request failed with ${response.status}.`);
    }

    const outputText = extractOutputText(body);
    if (!outputText) throw new ServiceUnavailableException("OpenAI response did not include text output.");

    return JSON.parse(outputText) as AiCallSummary;
  }
}

function extractOutputText(response: OpenAiResponse) {
  return response.output
    ?.flatMap((item) => item.content ?? [])
    .find((content) => content.type === "output_text" && content.text)
    ?.text;
}
