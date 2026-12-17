import Link from 'next/link';
import { logoutAction } from '@/actions/auth';
import type { SessionUser } from '@/lib/auth';

export function Navbar({ user }: { user: SessionUser | null }) {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--card)]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold text-blue-600">
          DeskFlow
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/pricing">Pricing</Link>
          {user ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/tickets">Tickets</Link>
              {user.role === 'admin' && <Link href="/admin/users">Users</Link>}
              <span className="rounded bg-blue-100 px-2 py-0.5 text-xs dark:bg-blue-900">
                {user.role}
              </span>
              <form action={logoutAction}>
                <button type="submit" className="text-red-600">
                  Logout
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link
                href="/register"
                className="rounded bg-blue-600 px-3 py-1 text-white"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}