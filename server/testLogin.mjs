// A fixed test/test account for local and test runs. It is off unless TEST_LOGIN=1,
// and stays off in production and on Render even when that is set.
export const TEST_EMAIL = 'test@test.local'

export function testLoginEnabled(env) {
  return env.TEST_LOGIN === '1' && env.NODE_ENV !== 'production' && !env.RENDER
}
