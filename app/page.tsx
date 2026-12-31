import AuthenticatedHome from '../components/AuthenticatedHome';
import { auth } from '@/lib/auth/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers()
  });

  if (!session) {
    redirect("/signup")
  }

  return <AuthenticatedHome name={session.user.name} initialNow={Date.now()} />;
}
