import { randomUUID } from "node:crypto";
import { QueueJob, QueueProvider } from "./queue-provider.interface";

export class InMemoryQueueProvider implements QueueProvider {
  private readonly jobs = new Map<string, QueueJob>();

  async enqueue(input: {
    queue: string;
    name: string;
    payload: Record<string, unknown>;
    delayMs?: number;
    maxAttempts?: number;
    backoffMs?: number;
  }): Promise<QueueJob> {
    const now = new Date();
    const job: QueueJob = {
      id: randomUUID(),
      queue: input.queue,
      name: input.name,
      payload: input.payload,
      status: "queued",
      attempts: 0,
      maxAttempts: input.maxAttempts ?? 3,
      delayMs: input.delayMs,
      backoffMs: input.backoffMs ?? 0,
      runAt: new Date(now.getTime() + (input.delayMs ?? 0)),
      createdAt: now,
      updatedAt: now
    };
    this.jobs.set(job.id, job);
    return { ...job };
  }

  async getJob(id: string): Promise<QueueJob | null> {
    const job = this.jobs.get(id);
    return job ? { ...job } : null;
  }

  async processDueJobs(input: {
    queue?: string;
    handlers: Record<string, (job: QueueJob) => Promise<void>>;
    now?: Date;
    limit?: number;
  }): Promise<{ processed: QueueJob[]; dead: QueueJob[] }> {
    const now = input.now ?? new Date();
    const due = [...this.jobs.values()]
      .filter((job) => job.status === "queued" && job.runAt <= now && (!input.queue || job.queue === input.queue))
      .sort((a, b) => a.runAt.getTime() - b.runAt.getTime())
      .slice(0, input.limit ?? 50);

    const processed: QueueJob[] = [];
    const dead: QueueJob[] = [];

    for (const job of due) {
      const handler = input.handlers[job.name];
      if (!handler) continue;

      this.update(job.id, { status: "running", updatedAt: now });
      const running = this.jobs.get(job.id)!;
      try {
        await handler({ ...running });
        const succeeded = this.update(job.id, { status: "succeeded", updatedAt: new Date() });
        processed.push({ ...succeeded });
      } catch (error) {
        const attempts = running.attempts + 1;
        const lastError = error instanceof Error ? error.message : String(error);
        const terminal = attempts >= running.maxAttempts;
        const failed = this.update(job.id, {
          attempts,
          lastError,
          status: terminal ? "dead" : "queued",
          runAt: terminal ? running.runAt : new Date(now.getTime() + (running.backoffMs ?? 0)),
          updatedAt: new Date()
        });
        if (terminal) dead.push({ ...failed });
      }
    }

    return { processed, dead };
  }

  private update(id: string, patch: Partial<QueueJob>) {
    const existing = this.jobs.get(id);
    if (!existing) throw new Error(`Queue job ${id} was not found.`);
    const updated = { ...existing, ...patch };
    this.jobs.set(id, updated);
    return updated;
  }
}
