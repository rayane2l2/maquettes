// Demande de devis guidée : le message se compose à partir des choix,
// puis part depuis la messagerie du visiteur (e-mail ou SMS). Rien n'est envoyé à un serveur.
(() => {
  const form = document.getElementById('formulaire-devis');
  if (!form) return;

  const bulle = document.getElementById('bulle');
  const erreur = document.getElementById('erreur');
  const { email, mobile, nom: nomPro } = form.dataset;
  const TEXTE_VIDE = bulle.textContent;
  const LONGUEUR_MAX = { commune: 60, nom: 60, precision: 400 };

  // Nettoie une saisie : retire les caractères de contrôle et coupe à la longueur prévue
  const nettoyer = (valeur, max) => String(valeur || '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

  // Lit le formulaire et renvoie un état figé (aucune mutation ensuite)
  const lireEtat = () => {
    const donnees = new FormData(form);
    return Object.freeze({
      travaux: Object.freeze(donnees.getAll('travaux').map((t) => nettoyer(t, 60))),
      surface: nettoyer(donnees.get('surface'), 60),
      delai: nettoyer(donnees.get('delai'), 60),
      commune: nettoyer(donnees.get('commune'), LONGUEUR_MAX.commune),
      nom: nettoyer(donnees.get('nom'), LONGUEUR_MAX.nom),
      precision: nettoyer(donnees.get('precision'), LONGUEUR_MAX.precision),
    });
  };

  const listeFrancaise = (elements) => {
    if (elements.length <= 1) return elements.join('');
    const dernier = elements[elements.length - 1];
    return `${elements.slice(0, -1).join(', ')}${elements.length > 2 ? ',' : ''} ainsi que ${dernier}`;
  };

  const composer = (etat) => {
    if (etat.travaux.length === 0) return '';
    const lieu = etat.commune ? ` à ${etat.commune}` : '';
    const lignes = [
      'Bonjour,',
      '',
      `Je souhaiterais un devis pour ${listeFrancaise(etat.travaux)}${lieu}.`,
      etat.surface ? `Il s’agit d’un ${etat.surface}.` : null,
      etat.delai ? `Délai souhaité : ${etat.delai}.` : null,
      etat.precision ? `Précision : ${etat.precision}` : null,
      '',
      'Pouvez-vous me recontacter pour convenir d’une visite ?',
      '',
      etat.nom ? `Merci et à bientôt,\n${etat.nom}` : 'Merci et à bientôt.',
    ];
    return lignes.filter((ligne) => ligne !== null).join('\n');
  };

  const afficher = () => {
    const message = composer(lireEtat());
    bulle.textContent = message || TEXTE_VIDE;
    bulle.classList.toggle('vide', !message);
    if (message) erreur.textContent = '';
  };

  const lienEmail = (etat, message) => {
    const sujet = `Demande de devis jardin${etat.commune ? ` à ${etat.commune}` : ''}`;
    return `mailto:${email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(message)}`;
  };
  const lienSms = (message) => `sms:${mobile}?&body=${encodeURIComponent(message)}`;

  form.addEventListener('input', afficher);
  form.addEventListener('change', afficher);

  form.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const etat = lireEtat();
    const message = composer(etat);
    if (!message) {
      erreur.textContent = 'Choisissez au moins un type de travaux pour composer la demande.';
      form.querySelector('input[name="travaux"]')?.focus();
      return;
    }
    const canal = evenement.submitter?.dataset.canal || 'email';
    if (canal === 'sms' && mobile) {
      window.location.href = lienSms(message);
      return;
    }
    if (!email) {
      erreur.textContent = `Appelez directement ${nomPro} : l’adresse e-mail n’est pas disponible.`;
      return;
    }
    window.location.href = lienEmail(etat, message);
  });

  afficher();
})();
