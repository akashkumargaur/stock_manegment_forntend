import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/app/api/LoginApi'; // Adjust the import path as needed

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (user) {
      return NextResponse.json({ isLoggedIn: true, user });
    } else {
      return NextResponse.json({ isLoggedIn: false, user: null }, { status: 401 });
    }
  } catch (error) {
    console.error('Auth API error:', error);
    return NextResponse.json({ isLoggedIn: false, user: null, error: 'Internal Server Error' }, { status: 500 });
  }
}