import { warpGql } from "@/util";
import client from "./client";
import { GET_OWNER_STEP_UP, SET_OWNER_STEP_UP } from "./type-query/ownerStepUp";

export const getOwnerStepUp = async () => {
  const res: any = await client.query({
    query: warpGql(GET_OWNER_STEP_UP),
    fetchPolicy: "no-cache",
  });
  return res.data.bookingSecurityStatus.requireOwnerStepUp as boolean;
};

export const setOwnerStepUp = async (enabled: boolean, stepUpCode?: string) => {
  const res: any = await client.mutate({
    mutation: warpGql(SET_OWNER_STEP_UP),
    variables: { enabled, stepUpCode },
    fetchPolicy: "no-cache",
  });
  return res.data.setOwnerStepUpRequired.requireOwnerStepUp as boolean;
};
