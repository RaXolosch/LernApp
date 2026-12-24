import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Startbildschirm } from './components/Startbildschirm';
import { aktivesProfilId } from './lib/db';
import { starteThema } from './lib/thema';
// Schriften lokal (offline): Oxanium für Titel, Zahlen, Buttons – Inter für Text. Nur lateinische Zeichen.
import '@fontsource/oxanium/latin-500.css';
import '@fontsource/oxanium/latin-600.css';
import '@fontsource/oxanium/latin-700.css';
import '@fontsource/oxanium/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './styles/tokens.css';
import './styles.css';
import './styles/hud.css';
import './styles/seiten.css';
import './styles/abzeichen.css';
import './styles/startbildschirm.css';
import './styles/tagesziel.css';
import './styles/tafel.css';
import './styles/ticket.css';
import './styles/kurs.css';
import './styles/wissen.css';

starteThema(aktivesProfilId());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Startbildschirm />
  </StrictMode>,
);
