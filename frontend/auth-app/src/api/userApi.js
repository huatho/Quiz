import httpClient from './httpClient'
import { unwrapApiResponse } from './apiResponse'

export async function getCurrentUser() {
  const response = await httpClient.get('/users/me')
  return unwrapApiResponse(response)
}

export async function changePassword(payload) {
  const response = await httpClient.put('/users/me/password', payload)
  return unwrapApiResponse(response)
}
