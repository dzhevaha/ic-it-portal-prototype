/** Routes. HashRouter keeps deep links working on static hosting (GitHub Pages). */
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PortalProvider } from './store/PortalStore'
import { AppShell, RequireSection } from './components/layout/AppShell'
import { AdminDashboard } from './features/admin/Dashboard'
import { AdminInbox } from './features/admin/Inbox'
import { AdminArchive, AdminEmployees } from './features/admin/Employees'
import { EmployeePage } from './features/admin/EmployeePage'
import { AddEmployee } from './features/admin/AddEmployee'
import { AdminVacation } from './features/admin/Vacation'
import { AdminNews } from './features/admin/News'
import { AdminSettings } from './features/admin/Settings'
import { MeDashboard, MeNews, MePost } from './features/me/Home'
import { MeSettings, MeVacation, MyDocuments, MyProfile } from './features/me/Account'
import { AdminMe, NotificationsPage, SearchPage } from './features/shared/pages'
import { AdminAssets } from './features/admin/Assets'

export default function App() {
  return (
    <PortalProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/admin" element={<AppShell />}>
            <Route index element={<AdminDashboard />} />
            <Route path="inbox" element={<AdminInbox />} />
            <Route element={<RequireSection section="employees" />}>
              <Route path="employees" element={<AdminEmployees />} />
              <Route path="employees/new" element={<AddEmployee />} />
              <Route path="employees/archive" element={<AdminArchive />} />
              <Route path="employees/:id" element={<EmployeePage />} />
              <Route path="employees/:id/:tab" element={<EmployeePage />} />
            </Route>
            <Route element={<RequireSection section="vacation" />}>
              <Route path="vacation" element={<AdminVacation />} />
              <Route path="vacation/:tab" element={<AdminVacation />} />
            </Route>
            <Route element={<RequireSection section="news" />}>
              <Route path="news" element={<AdminNews />} />
            </Route>
            <Route element={<RequireSection section="assets" />}>
              <Route path="assets" element={<AdminAssets />} />
            </Route>
            <Route element={<RequireSection section="settings" />}>
              <Route path="settings" element={<AdminSettings />} />
              <Route path="settings/:tab" element={<AdminSettings />} />
            </Route>
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="me" element={<AdminMe />} />
            <Route path="me/settings" element={<MeSettings />} />
          </Route>
          <Route path="/me" element={<AppShell />}>
            <Route index element={<MeDashboard />} />
            <Route path="news" element={<MeNews />} />
            <Route path="news/:id" element={<MePost />} />
            <Route path="vacation" element={<MeVacation />} />
            <Route path="profile" element={<MyProfile />} />
            <Route path="documents" element={<MyDocuments />} />
            <Route path="settings" element={<MeSettings />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="search" element={<SearchPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </HashRouter>
    </PortalProvider>
  )
}
