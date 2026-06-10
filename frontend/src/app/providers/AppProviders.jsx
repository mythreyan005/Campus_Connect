import { AuthProvider } from '../../contexts/AuthContext.jsx'
import { ChatProvider } from '../../contexts/ChatContext.jsx'
import { NotificationProvider } from '../../contexts/NotificationContext.jsx'
import { UniversityProvider } from '../../contexts/UniversityContext.jsx'

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <UniversityProvider>
        <NotificationProvider>
          <ChatProvider>{children}</ChatProvider>
        </NotificationProvider>
      </UniversityProvider>
    </AuthProvider>
  )
}
