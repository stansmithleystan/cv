import { useState, useEffect } from 'react';
import '../App.css'; // ton fichier CSS existant
import './CV-print.css'; // styles pour la barre d'outils + l'impression PDF

export default function CV() {
  // Titre du CV (modifiable), sauvegardé dans le navigateur pour ne pas le perdre au rechargement
  const [titre, setTitre] = useState(
    () => localStorage.getItem('cv-titre') || 'Chargé de cliene'
  );

  useEffect(() => {
    localStorage.setItem('cv-titre', titre);
  }, [titre]);

  const enregistrerPDF = () => {
    // Le titre de l'onglet devient le nom proposé pour le fichier PDF
    const ancienTitre = document.title;
    document.title = `CV - Nakavua Stanislas - ${titre}`;
    window.print();
    document.title = ancienTitre;
  };

  return (
    <>
      {/* Barre d'outils : visible à l'écran, cachée dans le PDF */}
      <div className='toolbar no-print'>
        <label htmlFor='titre-cv'>Titre du CV :</label>
        <input
          id='titre-cv'
          type='text'
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder='Ex : Conseiller clientèle'
        />
        <button onClick={enregistrerPDF}>Enregistrer en PDF</button>
      </div>

      <div className='main'>
        <div className='home'>
          <div className='test1'>
            {/* <div className='photo'>
              <img className='photo1' src={photo}/>
            </div> */}
            <div className='mainName'>
              <div className='name'>NAKAVUA</div>
              <div className='name'>STANISLAS</div>
            </div>

            {/* Le titre affiché vient maintenant du state */}
            <div className='jobName'>{titre}</div>

            <div className='bar'></div>
            <div className='test3'>COMPÉTENCES</div>
            <div className='item'>Visual Studio Code</div>
            <div className='item'>Microsoft Excel</div>
            <div className='item'>Microsoft Word</div>
            <div className='item'>EBP Compta</div>

            <div className='test3'>SAVOIR-ÊTRE</div>
            <div className='item'>Autonomie</div>
            <div className='item'>Gestion du stress</div>
            <div className='item'>Sens de l'organisation</div>
            <div className='item'>Adaptation facile</div>

            <div className='test3'>CONTACT</div>
            <div className='item'>Portable : 07 69 11 83 15</div>
            <div className='item'>Email : stanislas.nakavua@gmail.com</div>
            <div className='item'>59170 Croix</div>
          </div>

          <div className='test2'>
            <div className='title2'>EXPÉRIENCES PROFESSIONNELLES</div>
            <div className='justify'>
              <div className='title4'>Conseiller clientèle</div>
              <div>Oney Bank (2025-2026)</div>
              <br />
              <div>- Réception des appels et mails des clients</div>
              <div>- Traitement des demandes de contrat d'augmentation</div>
              <div>- Traitement des demandes de réserve digitale</div>
              <div>- Changement des dates de prélèvement</div>
              <br />

              <div className='title4'>Customer coach</div>
              <div>Boulanger Villeneuve-d’Ascq (2023-2025)</div>
              <br />
              <div>- Gestion de la relation client et assistance technique à distance</div>
              <div>- Diagnostic et résolution de pannes d’appareils électroménagers</div>
              <div>- Suivi personnalisé des dossiers clients</div>
              <div>- Validation et transmission des dossiers d’assurance</div>
              <br />

              <div className='title4'>Téléconseiller</div>
              <div>Complus (2019-2022)</div>
              <br />
              <div>- Réception et traitement des appels clients Damart : prise de commandes, encaissement et information sur les délais de livraison</div>
              <div>- Proposition de ventes additionnelles</div>
              <div>- Gestion de la relation client et accompagnement personnalisé</div>
              <div>- Réception et prise en charge des demandes clients liées aux indemnités</div>
              <div>- Vérification et mise à jour des informations nécessaires aux dossiers</div>
              <div>- Information des clients concernant les délais d’indemnisation</div>
              <br />
            </div>

            <div className='title3'>FORMATIONS</div>
            <div className='justify'>
              <div className='title4'>- Licence DEG – Économie et gestion</div>
              <div className='justify2'>
                parcours Management des entreprises (Université de Lille - Obtenue en 2019)
              </div>
              <br />
              <div className='title4'>- Baccalauréat professionnel Comptabilité (2014)</div>
            </div>

            <div className='title2'>CENTRES D'INTÉRÊT</div>
            <div>- Lecture (Romans policiers, Thrillers, Mangas)</div>
          </div>
        </div>
      </div>
    </>
  );
}
