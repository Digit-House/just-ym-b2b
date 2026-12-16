import { cn } from "@/lib/utils";
import { forwardRef, InputHTMLAttributes, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import type { VoiceLang } from "@/lib/voice/types";
import { VoiceMic } from "@/components/voice/VoiceMic";
import { VoiceStatus } from "@/components/voice/VoiceStatus";
import { useVoiceTextField } from "@/components/voice/useVoiceTextField";

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  isRequired?: boolean;
  errMsg?: string;
  className?: string;
  /** Adds a microphone that dictates into this field in that language. */
  voiceLang?: VoiceLang;
}

const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  (
    { label, isRequired, errMsg, className, id, type, disabled, voiceLang, ...rest },
    ref
  ) => {
    const voice = useVoiceTextField();
    const isPassword = type === "password";
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className={cn("flex w-full flex-col gap-2", className)}>
        {label && (
          <label
            htmlFor={id}
            className="own-label flex items-center gap-1 text-sm font-medium"
          >
            {label}

            {isRequired &&
              (disabled ? (
                <LockKeyhole
                  size={12}
                  className="mb-[1px]"
                />
              ) : (
                <span className="text-red-600">*</span>
              ))}
          </label>
        )}

        <div className="relative" ref={voice.boxRef}>
          <input
            ref={ref}
            id={id}
            type={isPassword && showPassword ? "text" : type}
            disabled={disabled}
            className={cn(
              "w-full border rounded-md px-3 py-2 text-sm pr-10 placeholder:text-gray-500",
              disabled
                ? "bg-gray-100 text-gray-500 cursor-not-allowed"
                : "border-gray-300",
              errMsg && !disabled && "border-red-500"
            )}
            {...rest}
          />

          {isPassword && !disabled && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}

          {voiceLang && !disabled && !rest.readOnly && (
            <VoiceMic id={voice.id} lang={voiceLang} makeTarget={voice.makeTarget} placement="input" />
          )}
        </div>

        {voiceLang && <VoiceStatus id={voice.id} fieldLang={voiceLang} makeTarget={voice.makeTarget} />}

        {errMsg && !disabled && (
          <p className="text-red-500 text-sm">{errMsg}</p>
        )}
      </div>
    );
  }
);

InputField.displayName = "InputField";

export default InputField;
