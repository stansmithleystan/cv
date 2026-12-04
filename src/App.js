import { useState, useEffect, useRef } from 'react';
import './App.css'; // ton fichier CSS existant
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
   Petits composants réutilisables
------------------------------------------------------------------ */

// Texte simple en lecture, champ de saisie en mode édition
function Champ({ edition, valeur, onChange, multiligne = false, placeholder = '' }) {
  if (!edition) return <>{valeur}</>;
  return multiligne ? (
    <textarea
      className='champ'
      rows={2}
      value={valeur}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  ) : (
    <input
      className='champ'
      type='text'
      value={valeur}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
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
        <button onClick={enregistrerPDF}>Enregistrer en PDF</button>
        <button className='secondaire' onClick={reinitialiser}>
          Réinitialiser
        </button>
      </div>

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
