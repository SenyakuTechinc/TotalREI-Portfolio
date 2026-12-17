import { Injectable } from "@nestjs/common";
import { LeadStatus } from "@prisma/client";
import { AiCallSummaryInput, AiProvider } from "./ai-provider.interface";

@Injectable()
export class FakeAiProvider implements AiProvider {
  async summarizeCall(input: AiCallSummaryInput) {
    const text = [input.notes, input.transcript].filter(Boolean).join("\n").trim();
    const summary = text
      ? text.replace(/\s+/g, " ").slice(0, 280)
      : "No transcript or notes were available to summarize.";

    return {
      summary,
      motivation: firstMatch(text, /(motivated|quick close|cash|behind|probate|vacant|tired landlord)[^.?!]*/i),
      timeline: firstMatch(text, /(timeline|close|closing|move|sell)[^.?!]*/i),
      askingPrice: firstMatch(text, /(asking|wants|price|offer)[^$0-9]*(\$?\d[\d,]*(?:\.\d{2})?)/i),
      propertyCondition: firstMatch(text, /(condition|repair|roof|foundation|kitchen|bath|vacant)[^.?!]*/i),
      recommendedStatus: /interested|appointment|offer|quick close|cash/i.test(text)
        ? LeadStatus.INTERESTED
        : null,
      confidence: text ? 0.72 : 0.2
    };
  }
}

function firstMatch(text: string, regex: RegExp) {
  const match = text.match(regex);
  return match?.[0]?.trim() ?? null;
}
