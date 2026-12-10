import { ApiError } from './api'

export function authErrorMessage(errorLike: unknown, invalidMessage: string, unavailableMessage: string, networkMessage: string): string {
  if (errorLike instanceof ApiError && errorLike.status === 400) return invalidMessage
  if (errorLike instanceof ApiError && errorLike.status === 503) return unavailableMessage
  return networkMessage
}
