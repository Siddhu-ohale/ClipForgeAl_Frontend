import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href: string;
  size?: "sm" | "md";
  iconOnly?: boolean;
  className?: string;
}

export function BrandLogo({
  href,
  size = "md",
  iconOnly = false,
  className,
}: BrandLogoProps) {
  const iconPx = size === "sm" ? 24 : 28;
  return (
    <Link
      href={href}
      title="ClipForge AI"
      aria-label="ClipForge AI"
      className={cn(
        "inline-flex items-center whitespace-nowrap font-extrabold tracking-tight text-[#111111]",
        iconOnly
          ? "justify-center"
          : size === "sm"
          ? "gap-2 text-[18px]"
          : "gap-2.5 text-[20px]",
        className
      )}
    >
      <Image
        src="/logo-mark.svg"
        alt=""
        aria-hidden="true"
        width={iconPx}
        height={iconPx}
        unoptimized
        className={cn("shrink-0", size === "sm" ? "w-6 h-6" : "w-7 h-7")}
      />
      {!iconOnly && (
        <span>
          ClipForge <span className="text-[#6D4AFF]">AI</span>
        </span>
      )}
    </Link>
  );
}
