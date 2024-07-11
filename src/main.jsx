import { RouterManager } from './routes/RouterManager';
import React from 'react';
import ReactDOM from 'react-dom/client';

import './assets/global/global.css';
import { AuthProvider } from './context/authContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterManager />
    </AuthProvider>
  </React.StrictMode>
);
