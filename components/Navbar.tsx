'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useRouter } from 'next/navigation';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  const getDashboardLink = () => {
    if (!profile) return '/';
    if (profile.role === 'admin') return '/admin';
    if (profile.role === 'teacher') return '/teacher';
    return '/student';
  };

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link href={getDashboardLink()} className="flex items-center">
              <span className="text-xl font-bold text-blue-600">Classroom Portal</span>
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            {user && profile && (
              <>
                <span className="text-sm text-gray-700">
                  {profile.name}{' '}
                  <span className="text-xs text-gray-500 capitalize">({profile.role})</span>
                </span>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
