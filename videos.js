/* ============================================================
   CONFIGURATION DU CALENDRIER — c'est le seul fichier à modifier
   ============================================================ */

// Année du calendrier (décembre de cette année)
const ANNEE = 2026;

// Pour tester sans attendre décembre : mets une date, ex. "2026-12-05".
// Remets null avant de mettre le site en ligne !
const DATE_TEST = null;

// Musique de fond. Laisse "" pour les chants de Noël en boîte à musique intégrés.
// Pour mettre ta propre musique : dépose un mp3 dans le dossier et écris son chemin, ex. "musique/noel.mp3"
const MUSIQUE = "";

// Une vidéo par jour. Deux formats possibles :
//   - un lien YouTube  : "https://www.youtube.com/watch?v=XXXXXXXXXXX" ou "https://youtu.be/XXXXXXXXXXX"
//   - un fichier local : "videos/jour01.mp4"  (à déposer dans le dossier videos/)
// "titre" est optionnel. Laisse url vide ("") si la vidéo n'est pas encore prête.
const VIDEOS = {
  1:  { titre: "Épisode 1", url: "videos/jour01.mp4" },
  2:  { titre: "Épisode 2", url: "videos/jour02.mp4" },
  3:  { titre: "Épisode 3", url: "videos/jour03.mp4" },
  4:  { titre: "Épisode 4", url: "videos/jour04.mp4" },
  5:  { titre: "Épisode 5", url: "videos/jour05.mp4" },
  6:  { titre: "Épisode 6", url: "videos/jour06.mp4" },
  7:  { titre: "Épisode 7", url: "videos/jour07.mp4" },
  8:  { titre: "Épisode 8", url: "videos/jour08.mp4" },
  9:  { titre: "Épisode 9", url: "videos/jour09.mp4" },
  10: { titre: "Épisode 10", url: "videos/jour10.mp4" },
  11: { titre: "Épisode 11", url: "videos/jour11.mp4" },
  12: { titre: "Épisode 12", url: "videos/jour12.mp4" },
  13: { titre: "Épisode 13", url: "videos/jour13.mp4" },
  14: { titre: "Épisode 14", url: "videos/jour14.mp4" },
  15: { titre: "Épisode 15", url: "videos/jour15.mp4" },
  16: { titre: "Épisode 16", url: "videos/jour16.mp4" },
  17: { titre: "Épisode 17", url: "videos/jour17.mp4" },
  18: { titre: "Épisode 18", url: "videos/jour18.mp4" },
  19: { titre: "Épisode 19", url: "videos/jour19.mp4" },
  20: { titre: "Épisode 20", url: "videos/jour20.mp4" },
  21: { titre: "Épisode 21", url: "videos/jour21.mp4" },
  22: { titre: "Épisode 22", url: "videos/jour22.mp4" },
  23: { titre: "Épisode 23", url: "videos/jour23.mp4" },
  24: { titre: "Épisode 24", url: "videos/jour24.mp4" },
};
