import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

let serverClientRO: ReturnType<typeof createServerClient> | null = null;
let serverClientRW: ReturnType<typeof createServerClient> | null = null;

export async function createServerClientRO() {
  if (!serverClientRO) {
    const cookieStore = await cookies();
    serverClientRO = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
  }
  return serverClientRO;
}

export async function createServerClientRW() {
  if (!serverClientRW) {
    const cookieStore = await cookies();
    serverClientRW = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            try {
              cookieStore.set({ name, value, ...options });
            } catch (e) {
              // Server component - ignore
            }
          },
          remove(name: string, options: CookieOptions) {
            try {
              cookieStore.set({ name, value: '', ...options });
            } catch (e) {
              // Server component - ignore
            }
          },
        },
      }
    );
  }
  return serverClientRW;
}