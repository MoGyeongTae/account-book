/** 작은 on/off 스위치(트랙만). 라벨은 감싸는 버튼이나 aria-label로 붙인다. */
export function SwitchTrack({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-[180ms] motion-reduce:transition-none ${
        checked ? "bg-fg" : "bg-line"
      }`}
    >
      <span
        className={`absolute left-0.5 size-3 rounded-full bg-canvas shadow-[0_1px_1px_rgb(0_0_0/0.12)] transition-transform duration-[180ms] ease-out motion-reduce:transition-none ${
          checked ? "translate-x-3" : "translate-x-0"
        }`}
      />
    </span>
  );
}
