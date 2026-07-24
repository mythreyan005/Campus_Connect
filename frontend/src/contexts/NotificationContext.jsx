import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { NotificationContext } from './notificationContext.js'

const OPERATIONS_API = 'http://localhost:8082/api/operations'

function iconFor(type) {
  if (type === 'assignment') return 'BookOpen'
  if (type === 'grade') return 'Star'
  if (type === 'chat') return 'MessageSquare'
  if (type === 'access_request') return 'ClipboardList'
  return 'Bell'
}

export function NotificationProvider({ children }) {
  const { role, user, token } = useAuth()
  const [notifications, setNotifications] = useState([])
  const lastFetchedKey = useRef(null)

  const api = useCallback(async (path, options = {}) => {
    if (!token || !role) throw new Error('Not signed in.')
    const response = await fetch(`${OPERATIONS_API}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    })
    if (!response.ok) {
      const message = await response.json().then((data) => data.message).catch(() => 'Notification API request failed.')
      throw new Error(message)
    }
    return response.json()
  }, [role, token])

  const syncNotifications = useCallback(async () => {
    if (!role || !user?.email || !token || !['student', 'faculty', 'admin'].includes(role)) {
      setNotifications([])
      return
    }
    const data = await api(`/${role}/notifications`)
    setNotifications(data.map((item) => ({
      id: String(item.id),
      type: item.type || 'announcement',
      title: item.title,
      description: item.description,
      timestamp: item.timestamp,
      unread: !(item.read ?? item.isRead),
      icon: iconFor(item.type),
      senderName: item.senderName,
      senderEmail: item.senderEmail,
    })))
  }, [api, role, token, user?.email])

  // Fetch notifications list once on initialization
  useEffect(() => {
    if (!token || !role || !user?.email) {
      setNotifications([])
      lastFetchedKey.current = null
      return
    }
    const fetchKey = `${token}-${role}-${user.email}`
    if (lastFetchedKey.current !== fetchKey) {
      lastFetchedKey.current = fetchKey
      syncNotifications().catch(() => {
        setNotifications([])
      })
    }
  }, [syncNotifications, role, token, user?.email])

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications],
  )

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((item) => (
      item.id === id ? { ...item, unread: false } : item
    )))
    if (role === 'student' || role === 'faculty' || role === 'admin') {
      await api(`/${role}/notifications/read`, {
        method: 'POST',
        body: JSON.stringify({ notificationId: Number(id) }),
      })
    }
  }, [api, role])

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
    if (role === 'student' || role === 'faculty' || role === 'admin') {
      await api(`/${role}/notifications/read`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
    }
  }, [api, role])

  const addNotification = useCallback(async (notification) => {
    if (role !== 'faculty') return
    await api('/faculty/notifications/send', {
      method: 'POST',
      body: JSON.stringify({
        recipientEmail: notification.recipientEmail,
        courseCode: notification.courseCode,
        sectionName: notification.sectionName,
        title: notification.title,
        description: notification.description,
        type: notification.type,
      }),
    })
    await syncNotifications()
  }, [api, role, syncNotifications])

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    markAsRead,
    markAllRead,
    addNotification,
  }), [addNotification, markAllRead, markAsRead, notifications, unreadCount])

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}
