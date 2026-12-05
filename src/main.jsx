import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import { BookingProvider } from './lib/bookingContext.jsx';
import './index.css';

const root = document.getElementById('root');
hydrateRoot(root,
  <StrictMode>
    <BookingProvider>
      <App />
    </BookingProvider>
  </StrictMode>,
);
