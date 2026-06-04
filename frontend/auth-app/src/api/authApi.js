import httpClient, { refreshAccessToken, saveAccessToken } from './httpClient'
import { unwrapApiResponse } from './apiResponse'

export async function login(credentials) {
  const response = await httpClient.post('/auth/login', credentials)
  const data = unwrapApiResponse(response)

  if (data?.accessToken) {
    saveAccessToken(data.accessToken)
  }

  return data
}

export async function register(payload) {
  const response = await httpClient.post('/auth/register', payload)
  return unwrapApiResponse(response)
}

export async function refreshToken() {
  const accessToken = await refreshAccessToken()
  return { accessToken }
}

export async function logout() {
  const response = await httpClient.post('/auth/logout')
  return unwrapApiResponse(response)
}
