import { redirect } from 'next/navigation';

// Only the sign-in page exists so far; Task 12/13 turn this into the auth-aware redirect.
export default function Home() {
  redirect('/login');
}
