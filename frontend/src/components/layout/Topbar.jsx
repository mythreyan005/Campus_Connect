import { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bell, CheckCheck, MessageSquare, User, LogOut, Settings, Camera, Trash2 } from 'lucide-react'
import { routePaths } from '../../app/router/routePaths.js'
import { NotificationContext } from '../../contexts/notificationContext.js'
import { ChatContext } from '../../contexts/chatContext.js'
import { useAuth } from '../../hooks/useAuth.js'
import { roleLabels } from '../../lib/roles.js'
import { cn } from '../../lib/utils.js'
import { Button } from '../common/Button.jsx'
import { AvatarImage } from '../images/AvatarImage.jsx'
import { useUniversity } from '../../contexts/UniversityContext.jsx'

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMin = Math.floor((now - d) / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24) return `${diffH}h ago`
  
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function Badge({ count }) {
  if (!count || count === 0) return null
  return (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white shadow">
      {count > 9 ? '9+' : count}
    </span>
  )
}

export function Topbar() {
  const { logout, role, user, updateProfile } = useAuth()
  const { updateProfile: updateCentralProfile, db } = useUniversity()
  const navigate = useNavigate()

  const { notifications, unreadCount, markAllRead } = useContext(NotificationContext)
  const { totalUnread: chatUnread } = useContext(ChatContext)

  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const dropRef = useRef(null)
  const profileRef = useRef(null)

  // Photo upload and preview states
  const fileInputRef = useRef(null)
  const [previewPhoto, setPreviewPhoto] = useState(null)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [dropdownImgError, setDropdownImgError] = useState(false)

  useEffect(() => {
    setDropdownImgError(false)
  }, [user?.profile?.photo])

  const compressAndSetPhoto = (dataUrl) => {
    const img = new Image()
    img.src = dataUrl
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const MAX_WIDTH = 256
      const MAX_HEIGHT = 256
      let width = img.width
      let height = img.height

      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width
          width = MAX_WIDTH
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height
          height = MAX_HEIGHT
        }
      }

      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)

      try {
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7)
        setPreviewPhoto(compressedDataUrl)
        setShowPreviewModal(true)
      } catch (err) {
        console.error('Failed to compress image:', err)
        setPreviewPhoto(dataUrl)
        setShowPreviewModal(true)
      }
    }
    img.onerror = () => {
      alert('Failed to load image preview.')
    }
  }

  const triggerChangePhoto = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (.jpg, .jpeg, .png, or .webp).')
        e.target.value = ''
        return
      }

      if (file.size > 2 * 1024 * 1024) {
        alert('File size exceeds 2 MB. Please choose a smaller image.')
        e.target.value = ''
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        compressAndSetPhoto(event.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSavePhoto = async () => {
    try {
      if (typeof updateProfile !== 'function') {
        throw new Error('updateProfile function is not available in Auth context.')
      }
      updateProfile({
        profile: {
          photo: previewPhoto
        }
      })
      if (role === 'student') {
        const student = db.students.find(
          s => s.email?.toLowerCase() === user?.email?.toLowerCase()
        )
        if (student) {
          await updateCentralProfile(student.regNo, {
            phone: student.phone,
            address: student.address,
            profilePhoto: previewPhoto
          })
        }
      }
    } catch (err) {
      console.error('Failed to save profile photo:', err)
      alert('Failed to save profile photo: ' + err.message)
    } finally {
      setShowPreviewModal(false)
      setPreviewPhoto(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleCancelPhoto = () => {
    setShowPreviewModal(false)
    setPreviewPhoto(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDeletePhoto = async () => {
    if (confirm('Are you sure you want to delete your profile photo?')) {
      try {
        if (typeof updateProfile !== 'function') {
          throw new Error('updateProfile function is not available in Auth context.')
        }
        updateProfile({
          profile: {
            photo: null
          }
        })
        if (role === 'student') {
          const student = db.students.find(
            s => s.email?.toLowerCase() === user?.email?.toLowerCase()
          )
          if (student) {
            await updateCentralProfile(student.regNo, {
              phone: student.phone,
              address: student.address,
              profilePhoto: ''
            })
          }
        }
      } catch (err) {
        console.error('Failed to delete profile photo:', err)
        alert('Failed to delete profile photo: ' + err.message)
      }
    }
  }

  // Close dropdowns on outside click
  useEffect(() => {
    function onOutside(e) {
      if (notifOpen && dropRef.current && !dropRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileOpen && profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [notifOpen, profileOpen])

  function toggleNotif() {
    setNotifOpen((o) => !o)
    setProfileOpen(false)
  }

  function toggleProfile() {
    setProfileOpen((o) => !o)
    setNotifOpen(false)
  }

  function handleLogout() {
    setProfileOpen(false)
    setNotifOpen(false)
    logout()
    navigate(routePaths.login, { replace: true, state: null })
  }

  // Navigate to role-prefixed messages path
  const messagesPath = `/${role}/messages`
  const notificationsPath = `/${role}/notifications`

  const recentNotifs = notifications.slice(0, 5)

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-border bg-[#f5f1e8] px-8 py-4 backdrop-blur">
      <div className="flex w-full items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted">
            {roleLabels[role]} ERP
          </p>
          <p className="text-sm font-semibold text-brand">Welcome, {user?.name}</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Messages icon */}
          <button
            type="button"
            onClick={() => navigate(messagesPath)}
            className="relative rounded-lg border border-border bg-white p-3 text-brand transition hover:bg-surface-muted"
            aria-label="Messages"
          >
            <MessageSquare className="h-4 w-4" />
            <Badge count={chatUnread} />
          </button>

          {/* Notification bell + dropdown */}
          {role !== 'student' && (
            <div className="relative" ref={dropRef}>
              <button
                type="button"
                id="notification-bell"
                onClick={toggleNotif}
                className="relative rounded-lg border border-border bg-white p-3 text-brand transition hover:bg-surface-muted"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                <Badge count={unreadCount} />
              </button>

              {/* Dropdown */}
              {notifOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-[360px] overflow-hidden rounded-xl border border-border bg-white shadow-2xl">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <p className="font-semibold text-brand">Notifications</p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => { markAllRead(); setNotifOpen(false) }}
                        className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Items */}
                  <ul className="max-h-[320px] overflow-y-auto divide-y divide-border">
                    {recentNotifs.length === 0 && (
                      <li className="px-4 py-6 text-center text-sm text-text-muted">
                        No notifications yet.
                      </li>
                    )}
                    {recentNotifs.map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false)
                            if (n.type === 'chat') {
                              navigate(messagesPath, { state: { selectEmail: n.senderEmail } })
                            } else {
                              navigate(notificationsPath)
                            }
                          }}
                          className={cn(
                            'flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-light',
                            n.unread && 'bg-[#fdfaf4]',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 h-2 w-2 shrink-0 rounded-full',
                              n.unread ? 'bg-accent' : 'bg-transparent',
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className={cn('truncate text-sm font-semibold', n.unread ? 'text-text-heading' : 'text-text-muted')}>
                              {n.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-text-muted">
                              {n.description}
                            </p>
                            <p className="mt-1 text-[10px] text-text-muted">{formatTime(n.timestamp)}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>

                  {/* Footer */}
                  <div className="border-t border-border px-4 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); navigate(notificationsPath) }}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="relative flex items-center" ref={profileRef}>
            <button
              type="button"
              id="profile-avatar-button"
              onClick={toggleProfile}
              className="flex items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-accent/40"
              aria-label="Profile Menu"
              aria-expanded={profileOpen}
            >
              <AvatarImage name={user?.name} photo={user?.profile?.photo} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full z-50 mt-3 w-[280px] overflow-hidden rounded-xl border border-border bg-white shadow-2xl">
                {/* User Info Header */}
                <div className="flex flex-col items-center border-b border-border px-5 py-6 text-center bg-[#faf8f5]">
                  <div className="grid size-14 place-items-center rounded-full border-2 border-accent/40 bg-surface-muted text-lg font-bold text-brand mb-3 overflow-hidden">
                    {user?.profile?.photo && !dropdownImgError ? (
                      <img
                        src={user.profile.photo}
                        alt="Avatar"
                        className="size-full object-cover"
                        onError={() => setDropdownImgError(true)}
                      />
                    ) : (
                      user?.name
                        ?.split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'CU'
                    )}
                  </div>
                  <h4 className="font-semibold text-brand text-base truncate w-full">{user?.name}</h4>
                  <p className="text-xs text-text-muted truncate w-full mb-2">{user?.email}</p>
                  <span className="inline-block rounded-full bg-brand-light px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand border border-brand/10">
                    {roleLabels[role]}
                  </span>
                </div>

                {/* Dropdown Options */}
                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      navigate(`/${role}/profile`)
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-brand hover:bg-brand-light hover:text-accent transition duration-150"
                  >
                    <User className="h-4 w-4 shrink-0 text-text-muted" />
                    <span>View Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      triggerChangePhoto()
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-brand hover:bg-brand-light hover:text-accent transition duration-150"
                  >
                    <Camera className="h-4 w-4 shrink-0 text-text-muted" />
                    <span>Change Profile Photo</span>
                  </button>

                  {user?.profile?.photo && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        handleDeletePhoto()
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 transition duration-150"
                    >
                      <Trash2 className="h-4 w-4 shrink-0 text-red-500" />
                      <span>Delete Profile Photo</span>
                    </button>
                  )}

                  {role !== 'student' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        navigate(`/${role}/profile/edit`)
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-brand hover:bg-brand-light hover:text-accent transition duration-150"
                    >
                      <Settings className="h-4 w-4 shrink-0 text-text-muted" />
                      <span>Update Profile</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 transition duration-150"
                  >
                    <LogOut className="h-4 w-4 shrink-0 text-red-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <Button onClick={handleLogout} type="button" variant="secondary">
            Logout
          </Button>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
      />

      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
            <div className="border-b border-border px-6 py-4">
              <h3 className="font-serif text-lg font-bold text-brand">Preview Profile Photo</h3>
            </div>
            <div className="flex flex-col items-center p-6">
              <div className="relative size-40 overflow-hidden rounded-full border-4 border-accent/20 bg-surface-muted shadow-inner">
                <img src={previewPhoto} alt="Preview" className="size-full object-cover" />
              </div>
              <p className="mt-4 text-xs text-text-muted">This is how your avatar will look across the platform.</p>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-border bg-[#faf8f5] px-6 py-4">
              <Button
                type="button"
                variant="secondary"
                onClick={handleCancelPhoto}
              >
                Cancel
              </Button>
              <Button type="button" variant="primary" onClick={handleSavePhoto}>
                Save Photo
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
