export type QueueJob = {
  id: string;
  queue: string;
  name: string;
  payload: Record<string, unknown>;
  status: "queued" | "running" | "succeeded" | "failed" | "dead";
  attempts: number;
  maxAttempts: number;
  delayMs?: number;
  backoffMs?: number;
  runAt: Date;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
};

export interface QueueProvider {
  enqueue(input: {
    queue: string;
    name: string;
    payload: Record<string, unknown>;
    delayMs?: number;
    maxAttempts?: number;
    backoffMs?: number;
  }): Promise<QueueJob>;

  getJob(id: string): Promise<QueueJob | null>;

  processDueJobs(input: {
    queue?: string;
    handlers: Record<string, (job: QueueJob) => Promise<void>>;
    now?: Date;
    limit?: number;
  }): Promise<{ processed: QueueJob[]; dead: QueueJob[] }>;
}
