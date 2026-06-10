import { RouterProvider } from 'react-router'
import { AppProviders } from './providers/AppProviders.jsx'
import { router } from './router/routes.jsx'

export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
