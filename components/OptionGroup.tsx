type OptionGroupProps<T extends string> = {
  label: string;
  options: T[];
  value: T | T[];
  multiple?: boolean;
  layout?: "pill" | "grid" | "grid3";
  onChange: (value: T | T[]) => void;
};

export default function OptionGroup<T extends string>({
  label,
  options,
  value,
  multiple = false,
  layout = "pill",
  onChange,
}: OptionGroupProps<T>) {
  const selectedValues = Array.isArray(value) ? value : [value];

  function handleClick(option: T) {
    if (!multiple) {
      onChange(option);
      return;
    }

    const nextValue = selectedValues.includes(option)
      ? selectedValues.filter((item) => item !== option)
      : [...selectedValues, option];

    onChange(nextValue as T[]);
  }

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-[13px] font-medium leading-none text-[#1E2329]">{label}</legend>
      <div
        className={
          layout === "grid"
            ? "grid grid-cols-2 gap-2.5"
            : layout === "grid3"
              ? "grid grid-cols-3 gap-2"
              : "flex flex-wrap gap-2"
        }
      >
        {options.map((option) => {
          const selected = selectedValues.includes(option);

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleClick(option)}
              className={[
                "border px-3 text-[13px] leading-5 transition duration-200",
                "focus:outline-none focus:ring-2 focus:ring-[#F6CD63]/35",
                layout === "grid" || layout === "grid3"
                  ? "flex h-11 w-full items-center justify-center rounded-2xl text-center"
                  : "rounded-lg py-1.5",
                selected
                  ? "border-transparent bg-[#FFF4CC] text-[#1E2329] shadow-[0_8px_20px_rgba(246,205,99,0.16)]"
                  : "border-transparent bg-white/70 text-[#6B7280] shadow-[inset_0_0_0_1px_rgba(238,240,244,0.55)] hover:bg-white hover:text-[#1E2329]",
              ].join(" ")}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
