import { describe, expect, it } from "vitest";
import { NotificationService } from "./notification.service";

describe("NotificationService", () => {
  it("builds concise SMS/email alert content with lead and call context", () => {
    const service = new NotificationService({} as never, null);

    const body = service.buildAlertBody({
      organizationId: "org-1",
      voiceIntakeId: "intake-1",
      leadId: "lead-1",
      callerPhone: "+12165550123",
      sellerName: "Maria Santos",
      propertyAddress: "11805 Buckeye Rd, Cleveland, OH, 44120",
      motivation: "Inherited property",
      timeline: "30 days",
      askingPrice: "$85,000",
      assignedRepName: "Jordan Lee",
      leadUrl: "https://staging.totalrei.example/leads/lead-1",
      quoLink: "https://my.quo.com/inbox/CN123",
      eventType: "call.summary.completed"
    });

    expect(body).toContain("New TotalREI AI intake lead");
    expect(body).toContain("Caller: +12165550123");
    expect(body).toContain("Property: 11805 Buckeye Rd, Cleveland, OH, 44120");
    expect(body).toContain("Assigned rep: Jordan Lee");
    expect(body).toContain("CRM: https://staging.totalrei.example/leads/lead-1");
    expect(body).toContain("Quo: https://my.quo.com/inbox/CN123");
  });
});
