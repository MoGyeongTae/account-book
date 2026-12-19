import { useEffect, useState } from "react";

/** 값이 delay(ms) 동안 그대로일 때만 따라온다. 비우면(빈 문자열) 기다리지 않는다. */
export function useDebouncedValue(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(
      () => setDebounced(value),
      value === "" ? 0 : delay,
    );
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
