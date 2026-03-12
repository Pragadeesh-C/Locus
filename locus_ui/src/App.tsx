import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './theme';
import { ToastProvider } from './components/Toast';
import { DeviceProvider } from './DeviceContext';
import { Layout } from './components/Layout';
import { DevicesPage } from './pages/DevicesPage';
import { ClipboardPage } from './pages/ClipboardPage';
import { FileTransfersPage } from './pages/FileTransfersPage';
import { DropZonePage } from './pages/DropZonePage';
import { PublicSharesPage } from './pages/PublicSharesPage';
import { MediaPage } from './pages/MediaPage';
import { ActivityPage } from './pages/ActivityPage';

import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <DeviceProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<DevicesPage />} />
                <Route path="/clipboard" element={<ClipboardPage />} />
                <Route path="/transfers" element={<FileTransfersPage />} />
                <Route path="/dropzone" element={<DropZonePage />} />
                <Route path="/public" element={<PublicSharesPage />} />
                <Route path="/media" element={<MediaPage />} />
                <Route path="/activity" element={<ActivityPage />} />

                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </DeviceProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

