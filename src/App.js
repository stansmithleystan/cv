import { useState, useEffect, useRef } from 'react';
import './CV.css'; // ton fichier CSS existant
import './CV-mobile.css'; // mise en page mobile first, mode édition et impression PDF (remplace CV-print.css)

/* ------------------------------------------------------------------
   Contenu par défaut du CV (utilisé au premier chargement
   ou quand on clique sur « Réinitialiser »)
------------------------------------------------------------------ */
const CV_PAR_DEFAUT = {
  nom: 'NAKAVUA',
  prenom: 'STANISLAS',
  titre: 'Chargé de clientèle',
  competences: ['Visual Studio Code', 'Microsoft Excel', 'Microsoft Word', 'EBP Compta'],
  savoirEtre: ['Autonomie', 'Gestion du stress', "Sens de l'organisation", 'Adaptation facile'],
  contact: ['Portable : 07 69 11 83 15', 'Email : stanislas.nakavua@gmail.com', '59170 Croix'],
  experiences: [
    {
      poste: 'Conseiller clientèle',
      entreprise: 'Oney Bank (2025-2026)',
      missions: [
        'Réception des appels et mails des clients',
        "Traitement des demandes de contrat d'augmentation",
        'Traitement des demandes de réserve digitale',
        'Changement des dates de prélèvement',
      ],
    },
    {
      poste: 'Customer coach',
      entreprise: 'Boulanger Villeneuve-d’Ascq (2023-2025)',
      missions: [
        'Gestion de la relation client et assistance technique à distance',
        'Diagnostic et résolution de pannes d’appareils électroménagers',
        'Suivi personnalisé des dossiers clients',
        'Validation et transmission des dossiers d’assurance',
      ],
    },
    {
      poste: 'Téléconseiller',
      entreprise: 'Complus (2019-2022)',
      missions: [
        'Réception et traitement des appels clients Damart : prise de commandes, encaissement et information sur les délais de livraison',
        'Proposition de ventes additionnelles',
        'Gestion de la relation client et accompagnement personnalisé',
        'Réception et prise en charge des demandes clients liées aux indemnités',
        'Vérification et mise à jour des informations nécessaires aux dossiers',
        'Information des clients concernant les délais d’indemnisation',
      ],
    },
  ],
  formations: [
    {
      diplome: 'Licence DEG – Économie et gestion',
      detail: 'parcours Management des entreprises (Université de Lille - Obtenue en 2019)',
    },
    { diplome: 'Baccalauréat professionnel Comptabilité (2014)', detail: '' },
  ],
  interets: ['Lecture (Romans policiers, Thrillers, Mangas)'],
};

const CLE_STOCKAGE = 'cv-donnees';

/* ------------------------------------------------------------------
   Correcteur : LanguageTool (service gratuit, sans compte)
   Limite gratuite : ~20 vérifications par minute, largement suffisant.
------------------------------------------------------------------ */
const API_CORRECTEUR = 'https://api.languagetool.org/v2/check';

// Lire / écrire une valeur dans le CV à partir d'un chemin, ex : ['experiences', 0, 'poste']
const lire = (obj, chemin) => chemin.reduce((o, k) => (o == null ? o : o[k]), obj);
const ecrire = (obj, chemin, valeur) => {
  lire(obj, chemin.slice(0, -1))[chemin[chemin.length - 1]] = valeur;
};

// Liste de tous les textes à corriger
// (le nom, le prénom et le contact sont exclus : ils seraient signalés comme fautes)
function listerChamps(cv) {
  const champs = [['titre']];
  ['competences', 'savoirEtre', 'interets'].forEach((cle) =>
    cv[cle].forEach((_, i) => champs.push([cle, i]))
  );
  cv.experiences.forEach((exp, i) => {
    champs.push(['experiences', i, 'poste'], ['experiences', i, 'entreprise']);
    exp.missions.forEach((_, j) => champs.push(['experiences', i, 'missions', j]));
  });
  cv.formations.forEach((_, i) =>
    champs.push(['formations', i, 'diplome'], ['formations', i, 'detail'])
  );
  return champs.filter((chemin) => (lire(cv, chemin) || '').trim() !== '');
}

/* ------------------------------------------------------------------
   Petits composants réutilisables
------------------------------------------------------------------ */

// Texte simple en lecture, champ de saisie en mode édition
// Correcteur du navigateur / du téléphone : fautes soulignées en rouge, correction auto sur mobile
const CORRECTION_NATIVE = {
  spellCheck: true,
  lang: 'fr',
  autoCorrect: 'on',
  autoCapitalize: 'sentences',
};

function Champ({ edition, valeur, onChange, multiligne = false, placeholder = '' }) {
  if (!edition) return <>{valeur}</>;
  return multiligne ? (
    <textarea
      className='champ'
      rows={2}
      value={valeur}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      {...CORRECTION_NATIVE}
    />
  ) : (
    <input
      className='champ'
      type='text'
      value={valeur}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      {...CORRECTION_NATIVE}
    />
  );
}

// Affiche une faute dans son contexte : « …avant [faute] après… »
function Extrait({ texte, offset, longueur }) {
  const debut = Math.max(0, offset - 25);
  const fin = Math.min(texte.length, offset + longueur + 25);
  return (
    <span className='extrait'>
      {debut > 0 && '…'}
      {texte.slice(debut, offset)}
      <mark>{texte.slice(offset, offset + longueur) || ' '}</mark>
      {texte.slice(offset + longueur, fin)}
      {fin < texte.length && '…'}
    </span>
  );
}

// Bouton de suppression (n'apparaît qu'en mode édition, jamais dans le PDF)
function BoutonSuppr({ edition, onClick, titre = 'Supprimer' }) {
  if (!edition) return null;
  return (
    <button className='btn-suppr no-print' title={titre} onClick={onClick}>
      ✕
    </button>
  );
}

// Bouton d'ajout (n'apparaît qu'en mode édition, jamais dans le PDF)
function BoutonAjout({ edition, onClick, children }) {
  if (!edition) return null;
  return (
    <button className='btn-ajout no-print' onClick={onClick}>
      + {children}
    </button>
  );
}

/* ------------------------------------------------------------------
   Composant principal
------------------------------------------------------------------ */
export default function CV() {
  const [cv, setCv] = useState(() => {
    try {
      const sauvegarde = localStorage.getItem(CLE_STOCKAGE);
      return sauvegarde ? JSON.parse(sauvegarde) : CV_PAR_DEFAUT;
    } catch {
      return CV_PAR_DEFAUT;
    }
  });
  const [edition, setEdition] = useState(false);

  // Résultat du correcteur : etat = 'inactif' | 'chargement' | 'ok' | 'erreur'
  const [verif, setVerif] = useState({ etat: 'inactif', fautes: [] });

  // Indique au navigateur que la page est en français (meilleur correcteur natif)
  useEffect(() => {
    document.documentElement.lang = 'fr';
  }, []);

  // Sécurité : s'assure que la page est bien à l'échelle sur mobile
  useEffect(() => {
    if (!document.querySelector('meta[name="viewport"]')) {
      const meta = document.createElement('meta');
      meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1';
      document.head.appendChild(meta);
    }
  }, []);

  // Sauvegarde automatique dans le navigateur à chaque modification
  useEffect(() => {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify(cv));
    } catch {
      /* stockage indisponible : on ignore */
    }
  }, [cv]);

  // Met à jour une copie du CV, puis la remplace dans le state
  const maj = (modif) =>
    setCv((ancien) => {
      const copie = structuredClone(ancien);
      modif(copie);
      return copie;
    });

  const refCv = useRef(null);

  // Mesure la hauteur du CV au format A4 et calcule le zoom nécessaire
  // pour que TOUT le contenu (jusqu'aux centres d'intérêt) tienne sur une page
  const ajusterPourA4 = () => {
    const el = refCv.current;
    if (!el) return;
    el.style.setProperty('--echelle', 1);
    el.classList.add('mesure-a4');
    const hauteurContenu = el.scrollHeight;
    el.classList.remove('mesure-a4');
    const hauteurA4 = (297 * 96) / 25.4; // ≈ 1123 px
    // 0.98 = petite marge de sécurité pour éviter une 2e page vide
    const echelle = Math.min(1, (hauteurA4 / hauteurContenu) * 0.98);
    el.style.setProperty('--echelle', echelle.toFixed(3));
  };

  // Recalcule aussi si on imprime via le menu du navigateur (Ctrl+P)
  useEffect(() => {
    window.addEventListener('beforeprint', ajusterPourA4);
    return () => window.removeEventListener('beforeprint', ajusterPourA4);
  }, []);

  const enregistrerPDF = () => {
    setEdition(false);
    // On attend que React réaffiche le CV sans les champs avant d'imprimer
    setTimeout(() => {
      ajusterPourA4();
      const ancienTitre = document.title;
      document.title = `CV - ${cv.prenom} ${cv.nom} - ${cv.titre}`;
      window.print();
      document.title = ancienTitre;
    }, 100);
  };

  // Envoie tout le texte du CV au correcteur en UNE seule requête,
  // puis retrouve à quel champ appartient chaque faute
  const verifierOrthographe = async () => {
    setVerif({ etat: 'chargement', fautes: [] });

    const segments = [];
    let texteComplet = '';
    listerChamps(cv).forEach((chemin) => {
      const texte = lire(cv, chemin);
      segments.push({ chemin, texte, debut: texteComplet.length, fin: texteComplet.length + texte.length });
      texteComplet += texte + '\n\n';
    });

    try {
      const reponse = await fetch(API_CORRECTEUR, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ text: texteComplet, language: 'fr' }),
      });
      if (!reponse.ok) throw new Error(`Erreur ${reponse.status}`);
      const donnees = await reponse.json();

      const fautes = donnees.matches
        .map((m, n) => {
          const seg = segments.find((s) => m.offset >= s.debut && m.offset < s.fin);
          if (!seg) return null;
          return {
            id: n,
            chemin: seg.chemin,
            texte: seg.texte, // texte du champ au moment de la vérification
            offset: m.offset - seg.debut,
            longueur: m.length,
            message: m.message,
            suggestions: m.replacements.slice(0, 3).map((r) => r.value),
          };
        })
        .filter(Boolean);

      setVerif({ etat: 'ok', fautes });
    } catch {
      setVerif({ etat: 'erreur', fautes: [] });
    }
  };

  const memeChamp = (a, b) => a.chemin.join('.') === b.chemin.join('.');

  // Remplace la faute par la suggestion choisie
  const appliquerCorrection = (faute, remplacement) => {
    const texteActuel = lire(cv, faute.chemin);
    if (texteActuel !== faute.texte) {
      window.alert('Ce texte a été modifié depuis la vérification. Relance « Vérifier l’orthographe ».');
      return;
    }
    const nouveau =
      texteActuel.slice(0, faute.offset) + remplacement + texteActuel.slice(faute.offset + faute.longueur);
    maj((c) => ecrire(c, faute.chemin, nouveau));

    // Décale les autres fautes du même champ situées après celle-ci
    const decalage = remplacement.length - faute.longueur;
    setVerif((v) => ({
      ...v,
      fautes: v.fautes
        .filter((f) => f.id !== faute.id)
        .map((f) =>
          memeChamp(f, faute)
            ? { ...f, texte: nouveau, offset: f.offset > faute.offset ? f.offset + decalage : f.offset }
            : f
        ),
    }));
  };

  const ignorerFaute = (faute) =>
    setVerif((v) => ({ ...v, fautes: v.fautes.filter((f) => f.id !== faute.id) }));

  const reinitialiser = () => {
    if (window.confirm('Revenir au CV de départ ? Toutes les modifications seront perdues.')) {
      setCv(CV_PAR_DEFAUT);
    }
  };

  // Affiche une liste simple (compétences, savoir-être, contact, intérêts)
  const listeSimple = (cle, className, prefixe = '', libelleAjout = 'Ajouter') => (
    <>
      {cv[cle].map((texte, i) => (
        <div className={`${className} ligne`} key={i}>
          {prefixe}
          <Champ
            edition={edition}
            valeur={texte}
            onChange={(v) => maj((c) => (c[cle][i] = v))}
          />
          <BoutonSuppr edition={edition} onClick={() => maj((c) => c[cle].splice(i, 1))} />
        </div>
      ))}
      <BoutonAjout edition={edition} onClick={() => maj((c) => c[cle].push(''))}>
        {libelleAjout}
      </BoutonAjout>
    </>
  );

  return (
    <>
      {/* ---------- Barre d'outils (cachée dans le PDF) ---------- */}
      <div className='toolbar no-print'>
        <button onClick={() => setEdition(!edition)}>
          {edition ? '✔ Terminer la modification' : '✎ Modifier le CV'}
        </button>
        <button onClick={verifierOrthographe} disabled={verif.etat === 'chargement'}>
          {verif.etat === 'chargement' ? 'Vérification…' : 'Vérifier l’orthographe'}
        </button>
        <button onClick={enregistrerPDF}>Enregistrer en PDF</button>
        <button className='secondaire' onClick={reinitialiser}>
          Réinitialiser
        </button>
      </div>

      {/* ---------- Résultats du correcteur (cachés dans le PDF) ---------- */}
      {(verif.etat === 'ok' || verif.etat === 'erreur') && (
        <div className='panneau-verif no-print'>
          <div className='panneau-entete'>
            <strong>
              {verif.etat === 'erreur'
                ? 'Le correcteur est injoignable. Vérifie ta connexion et réessaie dans une minute.'
                : verif.fautes.length === 0
                ? '✔ Aucune faute trouvée'
                : `${verif.fautes.length} correction${verif.fautes.length > 1 ? 's' : ''} proposée${verif.fautes.length > 1 ? 's' : ''}`}
            </strong>
            <button className='btn-fermer' onClick={() => setVerif({ etat: 'inactif', fautes: [] })}>
              Fermer
            </button>
          </div>

          {verif.fautes.map((f) => (
            <div className='faute' key={f.id}>
              <Extrait texte={f.texte} offset={f.offset} longueur={f.longueur} />
              <div className='faute-message'>{f.message}</div>
              <div className='faute-actions'>
                {f.suggestions.map((s) => (
                  <button key={s} className='btn-suggestion' onClick={() => appliquerCorrection(f, s)}>
                    {s || '(supprimer)'}
                  </button>
                ))}
                <button className='btn-ignorer' onClick={() => ignorerFaute(f)}>
                  Ignorer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div ref={refCv} className={`main ${edition ? 'mode-edition' : ''}`}>
        <div className='home'>
          {/* ---------- Colonne de gauche ---------- */}
          <div className='test1'>
            <div className='mainName'>
              <div className='name'>
                <Champ edition={edition} valeur={cv.nom} onChange={(v) => maj((c) => (c.nom = v))} placeholder='NOM' />
              </div>
              <div className='name'>
                <Champ edition={edition} valeur={cv.prenom} onChange={(v) => maj((c) => (c.prenom = v))} placeholder='PRÉNOM' />
              </div>
            </div>

            <div className='jobName'>
              <Champ edition={edition} valeur={cv.titre} onChange={(v) => maj((c) => (c.titre = v))} placeholder='Titre du CV' />
            </div>

            <div className='bar'></div>

            <div className='test3'>COMPÉTENCES</div>
            {listeSimple('competences', 'item', '', 'Compétence')}

            <div className='test3'>SAVOIR-ÊTRE</div>
            {listeSimple('savoirEtre', 'item', '', 'Savoir-être')}

            <div className='test3'>CONTACT</div>
            {listeSimple('contact', 'item', '', 'Contact')}
          </div>

          {/* ---------- Colonne de droite ---------- */}
          <div className='test2'>
            <div className='title2'>EXPÉRIENCES PROFESSIONNELLES</div>
            <div className='justify'>
              {cv.experiences.map((exp, i) => (
                <div key={i} className='bloc'>
                  <div className='title4 ligne'>
                    <Champ
                      edition={edition}
                      valeur={exp.poste}
                      placeholder='Poste'
                      onChange={(v) => maj((c) => (c.experiences[i].poste = v))}
                    />
                    <BoutonSuppr
                      edition={edition}
                      titre="Supprimer l'expérience"
                      onClick={() => maj((c) => c.experiences.splice(i, 1))}
                    />
                  </div>
                  <div>
                    <Champ
                      edition={edition}
                      valeur={exp.entreprise}
                      placeholder='Entreprise (années)'
                      onChange={(v) => maj((c) => (c.experiences[i].entreprise = v))}
                    />
                  </div>
                  <br />
                  {exp.missions.map((m, j) => (
                    <div className='ligne' key={j}>
                      -&nbsp;
                      <Champ
                        edition={edition}
                        multiligne
                        valeur={m}
                        placeholder='Mission'
                        onChange={(v) => maj((c) => (c.experiences[i].missions[j] = v))}
                      />
                      <BoutonSuppr
                        edition={edition}
                        onClick={() => maj((c) => c.experiences[i].missions.splice(j, 1))}
                      />
                    </div>
                  ))}
                  <BoutonAjout edition={edition} onClick={() => maj((c) => c.experiences[i].missions.push(''))}>
                    Mission
                  </BoutonAjout>
                  <br />
                </div>
              ))}
              <BoutonAjout
                edition={edition}
                onClick={() => maj((c) => c.experiences.push({ poste: '', entreprise: '', missions: [''] }))}
              >
                Expérience
              </BoutonAjout>
            </div>

            <div className='title3'>FORMATIONS</div>
            <div className='justify'>
              {cv.formations.map((f, i) => (
                <div key={i} className='bloc'>
                  <div className='title4 ligne'>
                    -&nbsp;
                    <Champ
                      edition={edition}
                      valeur={f.diplome}
                      placeholder='Diplôme (année)'
                      onChange={(v) => maj((c) => (c.formations[i].diplome = v))}
                    />
                    <BoutonSuppr
                      edition={edition}
                      titre='Supprimer la formation'
                      onClick={() => maj((c) => c.formations.splice(i, 1))}
                    />
                  </div>
                  {(edition || f.detail) && (
                    <div className='justify2'>
                      <Champ
                        edition={edition}
                        valeur={f.detail}
                        placeholder='Détail (facultatif)'
                        onChange={(v) => maj((c) => (c.formations[i].detail = v))}
                      />
                    </div>
                  )}
                  <br />
                </div>
              ))}
              <BoutonAjout
                edition={edition}
                onClick={() => maj((c) => c.formations.push({ diplome: '', detail: '' }))}
              >
                Formation
              </BoutonAjout>
            </div>

            <div className='title2'>CENTRES D'INTÉRÊT</div>
            {listeSimple('interets', '', '- ', "Centre d'intérêt")}
          </div>
        </div>
      </div>
    </>
  );
}
