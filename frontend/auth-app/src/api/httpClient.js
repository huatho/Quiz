import axios from 'axios'

const ACCESS_TOKEN_KEY = 'accessToken'
const LEGACY_REFRESH_TOKEN_KEY = 'refreshToken'
const SESSION_EXPIRED_EVENT = 'auth:session-expired'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

let refreshPromise = null

localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY)

function getRequestPath(url) {
  try {
    return new URL(url, API_BASE_URL).pathname
  } catch {
    return url?.split('?')[0] || ''
  }
}

function isAuthEndpoint(url) {
  return getRequestPath(url).startsWith('/auth/')
}

const httpClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

httpClient.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)

  if (accessToken && !isAuthEndpoint(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry ||
      isAuthEndpoint(originalRequest?.url)
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const accessToken = await refreshAccessToken()
      originalRequest.headers = originalRequest.headers || {}
      originalRequest.headers.Authorization = `Bearer ${accessToken}`

      return httpClient(originalRequest)
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
  },
)

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh-token')
      .then((response) => {
        const accessToken = response.data?.data?.accessToken

        if (!accessToken) {
          throw new Error('Refresh response did not include an access token.')
        }

        saveAccessToken(accessToken)
        return accessToken
      })
      .catch((error) => {
        clearAuthTokens()
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
        throw error
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export function getApiMessage(error, fallbackMessage = 'Something went wrong') {
  return error?.response?.data?.message || fallbackMessage
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function saveAccessToken(accessToken) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
}

export function clearAuthTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY)
}

export { SESSION_EXPIRED_EVENT }

export default httpClient
