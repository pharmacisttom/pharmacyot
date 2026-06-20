import { api, auth } from './apiClient'

export const logActivity = async (action, details = null) => {
  try {
    const session = auth.getSession()
    if (!session?.user) return

    await api.post('/api/logs', {
      action: action,
      details: details
    })
  } catch (err) {
    console.error('Failed to log activity:', err)
  }
}
