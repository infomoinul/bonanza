import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink-50 px-4">
      <div className="text-center">
        <p className="text-5xl font-black text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink-900">
          We could not find that page
        </h1>
        <p className="mt-1 text-ink-600">
          The link may be old, or the order may belong to a different account.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Back to the menu
        </Link>
      </div>
    </div>
  );
}
