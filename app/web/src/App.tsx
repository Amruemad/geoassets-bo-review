import { Navigate, Route, Routes } from 'react-router';
import { Forbidden, NotFound } from './components/Forbidden';
import { RequireAuth } from './components/Shell';
import { Categories } from './pages/Categories';
import { Login } from './pages/Login';
import { Placeholder } from './pages/Placeholder';
import { UserFormPage } from './pages/UserForm';
import { Users } from './pages/Users';

// Routes for every screen. The role rules are in permissions.ts and are applied by the shell, so a page
// never has to check its own role. Pages that other tasks build are placeholders for now.
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route index element={<Navigate to="/map" replace />} />
        <Route path="map" element={<Placeholder titleKey="nav.map" />} />
        <Route path="assets" element={<Placeholder titleKey="nav.assets" />} />
        <Route path="assets/new" element={<Placeholder titleKey="action.add_asset" />} />
        <Route path="assets/:id" element={<Placeholder titleKey="nav.assets" />} />
        <Route path="assets/:id/edit" element={<Placeholder titleKey="nav.assets" />} />
        <Route path="assets/:id/history" element={<Placeholder titleKey="nav.assets" />} />
        <Route path="import" element={<Placeholder titleKey="action.import" />} />
        <Route path="categories" element={<Categories />} />
        <Route path="dashboard" element={<Placeholder titleKey="dashboard" />} />
        <Route path="users" element={<Users />} />
        <Route path="users/new" element={<UserFormPage />} />
        <Route path="users/:id" element={<UserFormPage />} />
        <Route path="deleted" element={<Placeholder titleKey="deleted_assets" />} />
        <Route path="forbidden" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
