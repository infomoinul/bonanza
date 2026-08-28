import { logoutAction } from '@/app/actions/auth';

export function LogoutButton({ className = 'btn-secondary' }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button type="submit" className={className}>
        Sign out
      </button>
    </form>
  );
}
