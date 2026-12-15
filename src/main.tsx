import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { starteThema } from './lib/thema';
import './styles.css';

starteThema();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
