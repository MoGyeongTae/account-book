type SegmentedOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  name: string;
  legend: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
};

/** 라디오 그룹 기반 세그먼트 토글. 화살표 키 이동은 브라우저 기본 동작을 따른다. */
export default function SegmentedControl<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  disabled,
}: SegmentedControlProps<T>) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div
        className="grid gap-1 rounded-lg bg-surface p-1 ring-1 ring-line ring-inset"
        style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex h-10 cursor-pointer items-center justify-center rounded-md text-[14px] font-medium text-fg-muted transition-[background-color,color,box-shadow] duration-[180ms] select-none hover:text-fg-secondary has-checked:bg-canvas has-checked:text-fg has-checked:shadow-[0_1px_2px_rgb(0_0_0/0.08)] has-focus-visible:outline-2 has-focus-visible:outline-fg motion-reduce:transition-none dark:has-checked:bg-surface-hover dark:has-checked:shadow-none md:h-8"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
