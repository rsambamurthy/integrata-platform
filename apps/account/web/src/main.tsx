import '@integrata/ui/styles.css';
import './app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider, setProduct } from '@integrata/ui';
import { AccountShell } from './pages/Account';
import { ForgotPage, InvitePage, ResetPage, SignUpPage, VerifyPage } from './pages/Public';
import { InteractionPage, SignInPage } from './pages/SignIn';

setProduct('integrata');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/account" replace />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/verify/:token" element={<VerifyPage />} />
          <Route path="/forgot" element={<ForgotPage />} />
          <Route path="/reset/:token" element={<ResetPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/interaction/:uid" element={<InteractionPage />} />
          <Route path="/*" element={<AccountShell />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  </StrictMode>,
);
