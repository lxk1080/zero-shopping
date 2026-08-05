import { cookies } from 'next/headers'
import { randomUUID } from 'crypto'
import { getSession } from './auth'

const GUEST_COOKIE = 'guest_cart'

export async function getGuestToken(): Promise<string> {
  const cookieStore = await cookies()
  let token = cookieStore.get(GUEST_COOKIE)?.value
  if (!token) {
    token = randomUUID()
    cookieStore.set(GUEST_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    })
  }
  return token
}

export async function getCartOwner(): Promise<
  { type: 'user'; userId: string } | { type: 'guest'; guestToken: string } | null
> {
  const user = await getSession()
  if (user) return { type: 'user', userId: user.id }
  const token = (await cookies()).get(GUEST_COOKIE)?.value
  if (token) return { type: 'guest', guestToken: token }
  return null
}

export async function removeGuestToken() {
  ;(await cookies()).delete(GUEST_COOKIE)
}
