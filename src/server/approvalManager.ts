import { randomUUID } from "node:crypto";

export interface ApprovalFile {
  path: string;
  before: string;
  after: string;
}

export interface ApprovalProposal {
  title: string;
  description: string;
  files: ApprovalFile[];
}

interface PendingApproval {
  id: string;
  userId: string;
  proposal: ApprovalProposal;
  expiresAt: number;
  resolve: (approved: boolean) => void;
  timer: ReturnType<typeof setTimeout>;
}

const APPROVAL_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_PENDING_PER_USER = 3;
const pending = new Map<string, PendingApproval>();

function removeApproval(id: string): PendingApproval | undefined {
  const item = pending.get(id);
  if (!item) return undefined;

  clearTimeout(item.timer);
  pending.delete(id);
  return item;
}

export function requestApproval(
  userId: string,
  proposal: ApprovalProposal
): Promise<boolean> {
  if (!userId) {
    return Promise.resolve(false);
  }

  const userPending = [...pending.values()].filter(
    item => item.userId === userId
  );

  if (userPending.length >= MAX_PENDING_PER_USER) {
    return Promise.resolve(false);
  }

  if (
    !proposal ||
    !Array.isArray(proposal.files) ||
    proposal.files.length === 0 ||
    proposal.files.length > 20 ||
    proposal.files.some(file =>
      !file ||
      typeof file.path !== "string" ||
      typeof file.before !== "string" ||
      typeof file.after !== "string"
    )
  ) {
    return Promise.resolve(false);
  }

  const id = randomUUID();
  const expiresAt = Date.now() + APPROVAL_TIMEOUT_MS;

  return new Promise<boolean>(resolve => {
    const timer = setTimeout(() => {
      const item = removeApproval(id);
      item?.resolve(false);
    }, APPROVAL_TIMEOUT_MS);

    pending.set(id, {
      id,
      userId,
      proposal,
      expiresAt,
      resolve,
      timer
    });
  });
}

export function listPendingApprovals(userId: string) {
  if (!userId) return [];

  const now = Date.now();

  for (const [id, item] of pending) {
    if (item.expiresAt <= now) {
      const expired = removeApproval(id);
      expired?.resolve(false);
    }
  }

  return [...pending.values()]
    .filter(item => item.userId === userId)
    .map(({ id, proposal, expiresAt }) => ({
      id,
      proposal,
      expiresAt
    }));
}

export function decideApproval(
  userId: string,
  id: string,
  approved: boolean
): boolean {
  if (!userId || !id || typeof approved !== "boolean") {
    return false;
  }

  const item = pending.get(id);

  if (!item || item.userId !== userId || item.expiresAt <= Date.now()) {
    const expired = removeApproval(id);
    expired?.resolve(false);
    return false;
  }

  const resolved = removeApproval(id);
  if (!resolved) return false;

  resolved.resolve(approved);
  return true;
}
