import { Navigate, Route, Routes } from 'react-router';
import { Forbidden, NotFound } from './components/Forbidden';
import { RequireAuth } from './components/Shell';
import { Categories } from './pages/Categories';
import { Login } from './pages/Login';
import { AssetDetails } from './pages/assets/AssetDetails';
import { AssetList } from './pages/assets/AssetList';
import { AssetFormPage } from './pages/asset-form/AssetFormPage';
import { Dashboard } from './pages/dashboard/Dashboard';
import { ImportPage } from './pages/import/ImportPage';
import { MapPage } from './pages/map/MapPage';
import { DeletedAssets } from './pages/deleted/DeletedAssets';
import { ChangeHistory } from './pages/history/ChangeHistory';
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
        <Route path="map" element={<MapPage />} />
        <Route path="assets" element={<AssetList />} />
        <Route path="assets/new" element={<AssetFormPage />} />
        <Route path="assets/:id" element={<AssetDetails />} />
        <Route path="assets/:id/edit" element={<AssetFormPage />} />
        <Route path="assets/:id/history" element={<ChangeHistory />} />
        <Route path="import" element={<ImportPage />} />
        <Route path="categories" element={<Categories />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="users/new" element={<UserFormPage />} />
        <Route path="users/:id" element={<UserFormPage />} />
        <Route path="deleted" element={<DeletedAssets />} />
        <Route path="forbidden" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
