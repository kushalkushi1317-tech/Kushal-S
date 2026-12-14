import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { FishDetailPage } from './pages/FishDetailPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { OrdersDashboardPage } from './pages/OrdersDashboardPage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { RiderDashboardPage } from './pages/RiderDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <div className="min-h-screen flex flex-col ocean-field text-slate-100">
          <Navbar />
          <main className="flex-1 flex flex-col">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/fish/:id" element={<FishDetailPage />} />
              <Route path="/cart" element={<CartCheckoutPage />} />
              <Route path="/checkout" element={<CartCheckoutPage />} />
              <Route path="/orders" element={<OrdersDashboardPage />} />
              <Route path="/dashboard" element={<OrdersDashboardPage />} />
              <Route path="/seller" element={<SellerDashboardPage />} />
              <Route path="/fisherman" element={<SellerDashboardPage />} />
              <Route path="/rider" element={<RiderDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AppProvider>
    </BrowserRouter>
  );
}
