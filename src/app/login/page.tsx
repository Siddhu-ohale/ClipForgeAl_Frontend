import { LoginForm } from "@/components/LoginForm";

function getSafeNextPath(raw?: string): string {
  if (!raw) return "/dashboard";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/dashboard";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return <LoginForm nextPath={getSafeNextPath(next)} initialError={error} />;
}
