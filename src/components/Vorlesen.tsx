// Vorlese-Knopf über die Web Speech API des Browsers (auf dem iPad ohne Zusatzkosten).
import { Icon } from './Icon';
import { useEffect, useState } from 'react';
import { Knopf } from './Knopf';

const kannSprechen = typeof window !== 'undefined' && 'speechSynthesis' in window;

function stimmeFuer(sprache: string): SpeechSynthesisVoice | undefined {
  const stimmen = speechSynthesis.getVoices();
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  return (
    stimmen.find((v) => norm(v.lang) === sprache.toLowerCase()) ??
    stimmen.find((v) => norm(v.lang).startsWith(sprache.slice(0, 2).toLowerCase()))
  );
}

/** Macht aus Merkzettel-Markdown vorlesbaren Text. */
export function markdownZuText(md: string): string {
  return md
    .split('\n')
    .map((z) => z.trim())
    .filter(Boolean)
    .map((z) => {
      const ohne = z.replace(/^#+\s*/, '').replace(/^[-*]\s+/, '').replace(/\*\*/g, '').replace(/→/g, ', ');
      return /[.!?:]$/.test(ohne) ? ohne : ohne + '.';
    })
    .join('\n');
}

type Props = { text: string; sprache?: string; klein?: boolean };

export function VorleseKnopf({ text, sprache = 'de-DE', klein = false }: Props) {
  const [spricht, setSpricht] = useState(false);

  // Beim Verlassen der Seite aufhören zu sprechen
  useEffect(() => () => {
    if (kannSprechen) speechSynthesis.cancel();
  }, []);

  if (!kannSprechen) return null;

  const umschalten = () => {
    speechSynthesis.cancel();
    if (spricht) {
      setSpricht(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = sprache;
    const stimme = stimmeFuer(sprache);
    if (stimme) u.voice = stimme;
    u.rate = 0.95;
    u.onend = () => setSpricht(false);
    u.onerror = () => setSpricht(false);
    speechSynthesis.speak(u);
    setSpricht(true);
  };

  return (
    <Knopf
      k={'nc' + (klein ? ' sm iconly' : '') + (spricht ? ' sel' : '')}
      className="vorlesen"
      onClick={umschalten}
      aria-label={spricht ? 'Vorlesen stoppen' : 'Vorlesen'}
    >
      <Icon name={spricht ? 'stopp' : 'lautsprecher'} groesse={20} />
      {!klein && <span>{spricht ? 'Stopp' : 'Vorlesen'}</span>}
    </Knopf>
  );
}
