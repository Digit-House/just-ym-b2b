import React, { forwardRef, TextareaHTMLAttributes } from "react";
import AutoResizeTextarea from "./AutoResizeTextarea";
import type { VoiceLang } from "@/lib/voice/types";
import { VoiceMic } from "@/components/voice/VoiceMic";
import { VoiceStatus } from "@/components/voice/VoiceStatus";
import { useVoiceTextField } from "@/components/voice/useVoiceTextField";

interface TextareaFieldProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  isRequired?: boolean;
  errMsg?: string;
  minHeight?: number;
  maxHeight?: number | null;
  /** Adds a microphone that dictates into this field in that language. */
  voiceLang?: VoiceLang;
  /** Row of a list with a trash button: the microphone goes left of it. */
  voiceRow?: boolean;
}

const TextareaField = forwardRef<
  HTMLTextAreaElement,
  TextareaFieldProps
>(({ label, isRequired, errMsg, id, minHeight, maxHeight, voiceLang, voiceRow, ...rest }, ref) => {
  const voice = useVoiceTextField();
  const area = (
    <AutoResizeTextarea
      ref={ref}
      id={id}
      // Right padding keeps the text clear of the microphone.
      className={`w-full border rounded-md px-3 py-2 text-sm placeholder:text-gray-500${voiceLang ? (voiceRow ? " pr-24" : " pr-14") : ""}`}
      minHeight={minHeight}
      maxHeight={maxHeight}
      {...rest}
    />
  );
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={id} className="own-label block text-sm font-medium">
          {label} {isRequired && <span className="text-red-600">*</span>}
        </label>
      )}

      {voiceLang ? (
        <div className="relative flex" ref={voice.boxRef}>
          {area}
          {!rest.disabled && !rest.readOnly && (
            <VoiceMic id={voice.id} lang={voiceLang} makeTarget={voice.makeTarget} placement={voiceRow ? "row" : "area"} />
          )}
        </div>
      ) : (
        area
      )}
      {voiceLang && <VoiceStatus id={voice.id} fieldLang={voiceLang} makeTarget={voice.makeTarget} />}

      {errMsg && <p className="text-red-500 text-sm">{errMsg}</p>}
    </div>
  );
});

TextareaField.displayName = "TextareaField";

export default TextareaField;
