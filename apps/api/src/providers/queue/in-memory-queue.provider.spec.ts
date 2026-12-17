import { describe, expect, it } from "vitest";
import { InMemoryQueueProvider } from "./in-memory-queue.provider";

describe("InMemoryQueueProvider", () => {
  it("enqueues and completes due jobs", async () => {
    const queue = new InMemoryQueueProvider();
    const job = await queue.enqueue({
      queue: "media",
      name: "media.analyze",
      payload: { mediaAssetId: "asset-1" }
    });

    expect(job.status).toBe("queued");

    const result = await queue.processDueJobs({
      queue: "media",
      handlers: {
        "media.analyze": async () => undefined
      }
    });

    expect(result.processed).toHaveLength(1);
    expect(result.processed[0].status).toBe("succeeded");
    await expect(queue.getJob(job.id)).resolves.toMatchObject({ status: "succeeded", attempts: 0 });
  });

  it("retries transient failures and then succeeds", async () => {
    const queue = new InMemoryQueueProvider();
    const job = await queue.enqueue({
      queue: "media",
      name: "media.analyze",
      payload: { failureMode: "transient" },
      maxAttempts: 3,
      backoffMs: 0
    });
    let attempts = 0;

    await queue.processDueJobs({
      queue: "media",
      handlers: {
        "media.analyze": async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("temporary provider failure");
        }
      }
    });
    await expect(queue.getJob(job.id)).resolves.toMatchObject({
      status: "queued",
      attempts: 1,
      lastError: "temporary provider failure"
    });

    const result = await queue.processDueJobs({
      queue: "media",
      handlers: {
        "media.analyze": async () => {
          attempts += 1;
        }
      }
    });

    expect(result.processed).toHaveLength(1);
    await expect(queue.getJob(job.id)).resolves.toMatchObject({ status: "succeeded", attempts: 1 });
  });

  it("moves permanent failures to dead letter after max attempts", async () => {
    const queue = new InMemoryQueueProvider();
    const job = await queue.enqueue({
      queue: "media",
      name: "media.analyze",
      payload: { failureMode: "permanent" },
      maxAttempts: 2,
      backoffMs: 0
    });

    await queue.processDueJobs({
      queue: "media",
      handlers: {
        "media.analyze": async () => {
          throw new Error("provider unavailable");
        }
      }
    });
    const result = await queue.processDueJobs({
      queue: "media",
      handlers: {
        "media.analyze": async () => {
          throw new Error("provider unavailable");
        }
      }
    });

    expect(result.dead).toHaveLength(1);
    await expect(queue.getJob(job.id)).resolves.toMatchObject({
      status: "dead",
      attempts: 2,
      lastError: "provider unavailable"
    });
  });
});
