import Link from "next/link";

export function PageHeader({
  title,
  subtitle,
  actionLabel,
  actionHref,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
      <div>
        <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-[15px] text-[#52525b]">{subtitle}</p>
        )}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="cf-btn-primary w-full sm:w-auto min-h-[44px]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
