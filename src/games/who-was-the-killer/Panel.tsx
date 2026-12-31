import { type ReactNode, useEffect, useRef } from "react";

/** Something to read or answer over the game. It takes the focus when it opens. */
export function Panel({
  label,
  wide = false,
  closeKey,
  onClose,
  children,
}: {
  label: string;
  wide?: boolean;
  /** This key closes it too, because it also opened it. */
  closeKey?: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={`absolute inset-0 flex justify-center p-3 sm:p-5 ${wide ? "items-center bg-night-1/55" : "items-end"}`}>
      <div
        ref={box}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        data-theme="light"
        onKeyDown={(event) => {
          if (!event.repeat && closeKey && event.key.toLowerCase() === closeKey) onClose?.();
        }}
        className={`field flex max-h-full w-full flex-col overflow-y-auto overscroll-contain rounded-2xl bg-bg p-5 outline-none sm:p-6 ${
          wide ? "h-full max-w-4xl" : "max-w-2xl"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
