import AuthShell from '@/components/AuthShell';
import { LoginForm } from '@/components/forms';
import { localDemoEnabled } from '@/lib/server-auth';

export const metadata = { title: 'Log in' };
export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <AuthShell>
      <LoginForm showDemoLogins={localDemoEnabled()} />
    </AuthShell>
  );
}
