// Hay navegadores que bloquean el almacenamiento (modo privado, o los que se abren
// dentro de otras apps). Ahí lo guardado dura lo que dure la pestaña.
export function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Se sigue sin guardar
  }
}
