import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/seal.png" alt="" className="mx-auto mb-5 h-20 w-20" />
      <h1 className="font-display text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-brown-soft">This page doesn&apos;t exist. Let&apos;s get you back to Mohar.</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-red px-5 font-semibold text-white">Go home</Link>
    </div>
  );
}
