import Image from "next/image";
import clsx from "clsx";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/icon-192.png"
      alt=""
      width={192}
      height={192}
      className={clsx("shrink-0 rounded-lg", className)}
    />
  );
}
