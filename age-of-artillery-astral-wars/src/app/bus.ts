// Pequeño bus de mensajes entre la escena de combate y la interfaz React.
type Listener = (text: string) => void;
const listeners = new Set<Listener>();

export function onBattleMessage(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pushBattleMessage(text: string): void {
  listeners.forEach((l) => l(text));
}
