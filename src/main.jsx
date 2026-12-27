import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ReadingListProvider } from './context/ReadingListContext';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ReadingListProvider>
          <App />
        </ReadingListProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
