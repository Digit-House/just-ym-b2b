import { warpGql } from "@/util";
import client from "./client";
import {
  GET_TICKET_ACCESS_LOGS,
  GET_TICKET_LOCK_STATE,
  LOCK_TICKETS,
  MARK_BOOKING_REFUNDED,
  UNLOCK_TICKETS,
} from "./type-query/ticketLock";

export type BookingKindT = "TICKET" | "HOTEL";

export type TicketLockStateT = {
  isLocked: boolean;
  ticketLockedAt: string | null;
  ticketLockReason: string | null;
  refundedAt: string | null;
  refundedAmount: number | null;
};

type Target = { bookingId: string; kind: BookingKindT };

export const getTicketLockState = async (target: Target) => {
  const res: any = await client.query({
    query: warpGql(GET_TICKET_LOCK_STATE),
    variables: target,
    fetchPolicy: "no-cache",
  });
  return res.data.ticketLockState as TicketLockStateT;
};

export type TicketLogRowT = {
  id: string;
  kind: string;
  createdAt: string;
  actorName: string | null;
  guestId: string | null;
  ip: string | null;
  userAgent: string | null;
  targetEmail: string | null;
  reason: string | null;
};

export const getTicketAccessLogs = async (bookingId: string, kind: string | undefined, page: number) => {
  const res: any = await client.query({
    query: warpGql(GET_TICKET_ACCESS_LOGS),
    variables: { bookingId, kind, page },
    fetchPolicy: "no-cache",
  });
  return res.data.ticketAccessLogs as { total: number; pageSize: number; items: TicketLogRowT[] };
};

const mutateLock = async (document: string, field: string, variables: object) => {
  const res: any = await client.mutate({
    mutation: warpGql(document),
    variables: { ...variables },
    fetchPolicy: "no-cache",
  });
  return res.data[field] as TicketLockStateT;
};

export const lockTickets = (target: Target, reason: string) =>
  mutateLock(LOCK_TICKETS, "lockTickets", { ...target, reason });

export const markBookingRefunded = (target: Target, note: string, amount?: number, stepUpCode?: string) =>
  mutateLock(MARK_BOOKING_REFUNDED, "markBookingRefunded", { ...target, note, amount, stepUpCode });

export const unlockTickets = (target: Target, force?: boolean) =>
  mutateLock(UNLOCK_TICKETS, "unlockTickets", { ...target, force });
