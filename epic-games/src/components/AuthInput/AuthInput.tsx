import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useLanguage } from "../../i18n/language";

interface AuthInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  error?: string;
  autoComplete?: string;
  disabled?: boolean;
}

function AuthInput({ label, value, onChange, type = "text", error, autoComplete, disabled = false }: AuthInputProps) {
  const { t } = useLanguage();
  const id = useId();

  const [visible, setVisible] = useState(false);

  const isPassword = type === "password";

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm text-white/70">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          value={value}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`h-14 w-full rounded-lg
                        border bg-[#18181c] px-4
                        text-sm outline-none
                        transition-colors
                        disabled:opacity-50
                        ${isPassword ? "pr-12" : ""}
                        ${error ? "border-red-400" : "border-white/25 focus:border-epic-blue"}`}
        />
        {isPassword && (
          <button type="button" aria-label={visible ? t("Hide password") : t("Show password")} onClick={() => setVisible((previous) => !previous)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {error && (
        <span id={`${id}-error`} className="text-xs leading-5 text-red-400">
          {t(error)}
        </span>
      )}
    </div>
  );
}

export default AuthInput;
