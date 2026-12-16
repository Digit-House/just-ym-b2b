import { useCallback, useId, useRef } from "react";
import { fieldTarget } from "./targets";

/** Voice wiring of an input or textarea: finds the element inside `boxRef`'s element, so the field's own ref stays untouched. */
export function useVoiceTextField() {
  const id = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const makeTarget = useCallback(() => {
    const el = boxRef.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    return el ? fieldTarget(id, el) : null;
  }, [id]);
  return { id, boxRef, makeTarget };
}
