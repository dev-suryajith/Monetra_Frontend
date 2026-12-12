// The app version, taken from "version" in package.json (see next.config.ts)
export default function Version({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-muted ${className}`}>
      Monetra v{process.env.NEXT_PUBLIC_APP_VERSION}
    </p>
  );
}
