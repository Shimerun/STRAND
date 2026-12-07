import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import easyweekPrices from './data/easyweek-prices.json';
import { externalBookingUrl } from './lib/booking.js';
import { BookingProvider } from './lib/bookingContext.jsx';
import { applyPrices } from './lib/pricing.js';
import './index.css';

if (externalBookingUrl) applyPrices(easyweekPrices);

const root = document.getElementById('root');
hydrateRoot(root,
  <StrictMode>
    <BookingProvider>
      <App />
    </BookingProvider>
  </StrictMode>,
);
