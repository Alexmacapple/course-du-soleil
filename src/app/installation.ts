// Bouton « Installer l'application » : une seule commande dont l'effet dépend
// de l'appareil. Android et les navigateurs Chromium offrent une fenêtre
// d'installation (événement beforeinstallprompt) ; Safari sur iPhone et iPad
// n'en offre aucune, on y montre donc les deux gestes à faire.

export type ModeInstallation = 'masque' | 'invite' | 'gestes';

export type ContexteInstallation = {
  /** L'application tourne déjà en mode installé (écran d'accueil). */
  installee: boolean;
  /** Le navigateur a fourni sa fenêtre d'installation. */
  invitePrete: boolean;
  /** iPhone ou iPad. */
  apple: boolean;
};

export const AIDE_IOS = 'Dans Safari, touchez le bouton Partager (le carré avec une flèche vers le haut), puis « Sur l’écran d’accueil ».';

export function modeInstallation({ installee, invitePrete, apple }: ContexteInstallation): ModeInstallation {
  if (installee) return 'masque';
  if (invitePrete) return 'invite';
  if (apple) return 'gestes';
  return 'masque';
}

/** iPadOS se présente comme un Mac : on le reconnaît à son écran tactile. */
export function estAppareilApple(agent: string, plateforme: string, pointsTactiles: number): boolean {
  if (/iPhone|iPad|iPod/.test(agent)) return true;
  return plateforme === 'MacIntel' && pointsTactiles > 1;
}

/** Fenêtre d'installation fournie par Chrome, Edge ou Samsung Internet. */
type InviteInstallation = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function estInstallee(): boolean {
  const ancienSafari = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ancienSafari || window.matchMedia('(display-mode: standalone)').matches;
}

/**
 * Relie le bouton du pied de page. Le bloc reste masqué tant qu'aucune
 * installation n'est possible : jamais de bouton qui ne fait rien.
 */
export function activerInstallation(bloc: HTMLElement, annoncer: (message: string) => void): void {
  const bouton = bloc.querySelector<HTMLButtonElement>('#bouton-installer');
  const aide = bloc.querySelector<HTMLElement>('#aide-installation');
  if (!bouton || !aide) return;
  const apple = estAppareilApple(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  let invite: InviteInstallation | null = null;
  aide.textContent = AIDE_IOS;

  const actualiser = (): void => {
    const mode = modeInstallation({ installee: estInstallee(), invitePrete: invite !== null, apple });
    bloc.hidden = mode === 'masque';
    if (mode === 'gestes') {
      bouton.setAttribute('aria-expanded', String(!aide.hidden));
    } else {
      bouton.removeAttribute('aria-expanded');
      aide.hidden = true;
    }
  };

  window.addEventListener('beforeinstallprompt', (evenement) => {
    // Le bouton remplace la petite barre du navigateur.
    evenement.preventDefault();
    invite = evenement as InviteInstallation;
    actualiser();
  });
  window.addEventListener('appinstalled', () => {
    invite = null;
    actualiser();
    bloc.hidden = true;
    annoncer('Application installée.');
  });

  bouton.addEventListener('click', async () => {
    if (invite) {
      // Une fenêtre d'installation ne sert qu'une fois.
      const fenetre = invite;
      invite = null;
      try {
        await fenetre.prompt();
        await fenetre.userChoice;
      } catch {
        // Fenêtre refusée par le navigateur : le bouton se masque, rien d'autre à faire.
      }
      actualiser();
      return;
    }
    aide.hidden = !aide.hidden;
    actualiser();
  });

  actualiser();
}
