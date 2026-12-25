"""mORTEX, document « Guide » (FR | EN)."""
from socle_pdf import *

d = Doc("guide", ("Guide de l'utilisateur", "User guide"), "cover-guide.jpg")
d.cover(("Installer mORTEX, gérer les mods de Skyrim SE et revenir en arrière quand il le faut.",
         "Install mORTEX, manage Skyrim SE mods and go back when you need to."))
d.toc()

# 1
S = ("Démarrer", "Getting started")
d.opener("1", ("Prise en main", "Getting started"), ("Installer l'application et la relier à votre jeu.", "Install the app and connect it to your game."), "install.jpg", S)
d.add(title(S, ("Installer", "Install")) +
      steps([("<b>Vérifier le Mac.</b> Il faut un Mac Apple Silicon sous macOS 14 Sonoma ou plus récent, CrossOver et Skyrim Special Edition installé dans une bouteille.",
              "<b>Check your Mac.</b> You need an Apple Silicon Mac with macOS 14 Sonoma or later, CrossOver, and Skyrim Special Edition installed in a bottle."),
             ("<b>Télécharger.</b> Prenez la dernière version notarisée sur github.com/starbudweiser/mORTEX, rubrique Releases, décompressez-la et déplacez <b>mORTEX.app</b> dans Applications.",
              "<b>Download.</b> Get the latest notarized release from github.com/starbudweiser/mORTEX, under Releases, unzip it and move <b>mORTEX.app</b> to Applications."),
             ("<b>Choisir le jeu.</b> mORTEX détecte Skyrim SE dans les bouteilles CrossOver. Gérez-le depuis la page Jeux.",
              "<b>Choose the game.</b> mORTEX detects Skyrim SE in your CrossOver bottles. Manage it from the Games page."),
             ("<b>Se connecter à Nexus Mods (facultatif).</b> Menu du compte, puis collez la clé API personnelle prise sur la page des clés API du site. Elle sert aux téléchargements et aux collections.",
              "<b>Sign in to Nexus Mods (optional).</b> Open the account menu and paste the personal API key from the site's API keys page. Downloads and collections need it.")]) +
      note(("Le dossier des mods doit être sur le même disque que le jeu pour le déploiement par liens physiques.",
            "For hardlink deployment, the mods folder has to be on the same disk as the game.")), S)
d.add(title(S, ("L'Accueil", "The Home page")) +
      shot_marked("accueil", [(20, 20), (20, 33), (20, 63), (67, 20), (67, 61), (84, 3)],
                  [("À faire : mises à jour, conflits, changements à déployer.", "To do: updates, conflicts, changes to deploy."),
                   ("Avant de jouer : les vérifications.", "Before you play: the checks."),
                   ("Activité récente, avec annulation.", "Recent activity, with undo."),
                   ("La bouteille et la recherche de doublons.", "The bottle and the duplicate search."),
                   ("Le dernier point Time Machine.", "The latest Time Machine point."),
                   ("« Aller à… » (⌘K) et, à droite, JOUER.", "“Go to…” (⌘K) and, on the right, PLAY.")]), S)

# 2
S = ("Mods", "Mods")
d.opener("2", ("Les mods", "Mods"), ("Ajouter, activer, déployer.", "Add, enable, deploy."), "order.jpg", S, right=True)
d.add(title(S, ("La page Mods", "The Mods page")) +
      shot("mods", ("La liste, ses filtres et le détail du mod choisi.", "The list, its filters and the details of the selected mod.")), S)
d.add(title(S, ("Ajouter et déployer", "Add and deploy")) +
      bullets([("« Ajouter un mod » accepte un fichier, un lien, Nexus Mods, ou plusieurs archives déposées ensemble.", "“Add a mod” takes a file, a link, Nexus Mods, or several archives dropped together."),
               ("Sur nexusmods.com, « Mod Manager Download » envoie le fichier à mORTEX.", "On nexusmods.com, “Mod Manager Download” sends the file to mORTEX."),
               ("Le bouton Déployer apparaît quand des changements attendent.", "The Deploy button appears when changes are waiting."),
               ("La purge retire les fichiers déployés du dossier du jeu.", "Purging removes the deployed files from the game folder."),
               ("Réglages › Déploiement choisit la méthode : liens physiques, ou clones APFS.", "Settings › Deployment picks the method: hardlinks, or APFS clones."),
               ("Un installateur FOMOD prévient avant la copie si une DLL SKSE choisie ne se chargera pas sur votre jeu.", "A FOMOD installer warns before copying if a chosen SKSE DLL will not load on your game.")]) +
      h3(("Téléchargements, collections, profils", "Downloads, collections, profiles")) +
      bullets([("Téléchargements : coller un lien nxm://, déposer une archive, mettre en pause, effacer les terminés.", "Downloads: paste an nxm:// link, drop an archive, pause, clear the finished ones."),
               ("Collections : collez le lien d'une collection ou parcourez Nexus Mods (compte connecté).", "Collections: paste a collection link or browse Nexus Mods (signed in)."),
               ("Profils : chaque profil a sa liste de mods et son ordre de chargement ; il peut partir de zéro ou copier un autre.", "Profiles: each has its own mod list and load order; it can start empty or copy another one.")]), S)

# 3
S = ("Plugins", "Plugins")
d.opener("3", ("Plugins et conflits", "Plugins and conflicts"), ("L'ordre de chargement, les maîtres manquants et le nettoyage.", "Load order, missing masters and cleaning."), "why.jpg", S)
d.add(title(S, ("Trier et résoudre", "Sort and resolve")) +
      shot("conflits", ("« Résoudre les conflits » : maîtres manquants ou désactivés, incompatibilités et erreurs LOOT. ⌘Z annule tout.",
                        "“Resolve conflicts”: missing or disabled masters, incompatibilities and LOOT errors. ⌘Z undoes it all.")), S)
d.add(title(S, ("Nettoyer un plugin", "Clean a plugin")) +
      shot("nettoyeur", ("Le nettoyeur retire les enregistrements identiques au maître et rétablit les références supprimées. L'original est sauvegardé.",
                         "The cleaner removes records identical to the master and restores deleted references. The original is backed up.")) +
      note(("Les navmesh supprimés sont signalés et restent à corriger à la main.", "Deleted navmeshes are reported and have to be fixed by hand.")), S)

# 4
S = ("Vérifier", "Checks")
d.opener("4", ("Avant de jouer", "Before you play"), ("Ce que mORTEX contrôle, et les sauvegardes qu'il protège.", "What mORTEX checks, and the savegames it protects."), "brief.jpg", S, right=True)
d.add(title(S, ("Les vérifications", "The checks")) +
      table((["Vérification", "Ce qu'elle dit"], ["Check", "What it tells you"]),
            [(["Déploiement", "Les mods activés sont bien dans le jeu."], ["Deployment", "Enabled mods are in the game."]),
             (["Ordre de chargement", "Il est trié par LOOT."], ["Load order", "It is sorted by LOOT."]),
             (["SKSE64 et Address Library", "Ils sont présents."], ["SKSE64 and Address Library", "Both are present."]),
             (["Plugins SKSE", "Lesquels ne se chargeront pas, et pourquoi."], ["SKSE plugins", "Which ones will not load, and why."]),
             (["Scripts Papyrus", "Erreurs et avertissements des scripts de vos mods."], ["Papyrus scripts", "Errors and warnings in your mods' scripts."]),
             (["Bouteille", "CrossOver est prête."], ["Bottle", "CrossOver is ready."])]) +
      note(("Les scripts sont lus avec pex, de cecell (GPL-3.0). mORTEX le télécharge à votre clic seulement, vérifie son empreinte et le lance en lecture seule.",
            "Scripts are read with pex, by cecell (GPL-3.0). mORTEX downloads it only when you click, checks its fingerprint and runs it read-only.")), S)
d.add(title(S, ("Sauvegardes de parties", "Savegames")) +
      text(["mORTEX lit les plugins et les scripts de chaque sauvegarde de Skyrim SE, sans écrire dans le fichier. La colonne État indique « Prête », des plugins manquants ou des scripts orphelins."],
           ["mORTEX reads the plugins and scripts of each Skyrim SE savegame without writing to the file. The State column says “Ready”, missing plugins or orphan scripts."], tags=True) +
      bullets([("Le détail nomme le mod d'un script disparu, quand mORTEX le connaît, et propose de le remettre.", "The details name the mod of a vanished script, when mORTEX knows it, and offer to bring it back."),
               ("Avant de désinstaller un mod utilisé par la partie en cours, une feuille le signale et un point Time Machine est pris.", "Before uninstalling a mod your current game uses, a sheet says so and a Time Machine point is taken."),
               ("Les co-sauvegardes SKSE restées seules peuvent partir à la Corbeille.", "Lone SKSE co-saves can be moved to the Trash."),
               ("Les sauvegardes d'un autre profil s'importent.", "Savegames can be imported from another profile.")]), S)

# 5
S = ("Revenir", "Go back")
d.opener("5", ("Revenir en arrière", "Going back"), ("La Time Machine pour vos mods et pour la version du jeu.", "The Time Machine for your mods and for the game version."), "safety.jpg", S)
d.add(title(S, ("Points de restauration", "Restore points")) +
      shot("timemachine", ("Un point avant chaque déploiement. Tous ceux des dernières 24 h sont gardés, puis un par jour jusqu'à 14 jours.",
                           "One point before each deployment. All those of the last 24 hours are kept, then one per day up to 14 days.")) +
      note(("Le jeu, le dossier des mods et la bouteille doivent être sur le même disque APFS.", "The game, its mods folder and the bottle must be on the same APFS disk.")), S)
d.add(title(S, ("La version du jeu", "The game version")) +
      text(["Après une partie de plus de 5 minutes sans plantage, mORTEX garde une copie des fichiers de Skyrim SE (exe, DLL de Steam et de Bink, maîtres et BSA d'origine). Ce sont des clones APFS. Vos mods n'en font pas partie."],
           ["After a game of more than 5 minutes without a crash, mORTEX keeps a copy of Skyrim SE's own files (exe, Steam and Bink DLLs, original masters and BSAs). These are APFS clones. Your mods are not part of it."], tags=True) +
      bullets([("Time Machine › Versions du jeu montre chaque copie et le nombre de vos DLL SKSE qui se chargeraient avec elle.", "Time Machine › Game versions shows each copy and how many of your SKSE DLLs would load with it."),
               ("Si SkyrimSE.exe a changé, une feuille le dit à l'ouverture et avant JOUER.", "If SkyrimSE.exe changed, a sheet says so at launch and before PLAY."),
               ("Remettre une version ne copie que les fichiers différents, après avoir gardé celle en place.", "Putting a version back copies only the files that differ, after keeping the one in place."),
               ("Si Steam a installé le jeu, un réglage limite ses mises à jour au lancement. mORTEX ne télécharge rien chez Steam.", "If Steam installed the game, a setting limits its updates to launch time. mORTEX downloads nothing from Steam.")]), S)

# 6
S = ("Mac", "Mac")
d.opener("6", ("Propre au Mac", "Made for the Mac"), ("Bouteille, fichiers INI et recherche de fichiers.", "Bottle, INI files and file search."), "mac.jpg", S, right=True)
d.add(title(S, ("Atelier DXMT", "DXMT workshop")) +
      full_fig('<div class="shot"><img src="../img/dxmt-en.png" alt=""></div>',
               ("L'Atelier DXMT vérifie la bouteille (capture de l'interface anglaise).", "The DXMT workshop checks the bottle."), width="66%") +
      text(["Il contrôle le moteur graphique et les composants utiles (mDLSS bridge, SSE Display Tweaks, Community Shaders). « Vérifier l'installation » ne déplace et ne modifie rien."],
           ["It checks the graphics backend and the related components (mDLSS bridge, SSE Display Tweaks, Community Shaders). “Check the installation” moves and changes nothing."], tags=True), S)
d.add(title(S, ("Réglages du jeu et fichiers", "Game settings and files")) +
      h3(("Éditeur de réglages", "Settings editor")) +
      bullets([("Modifie les réglages des fichiers INI de Skyrim SE. Rien n'est écrit sans confirmation, et une copie permet d'annuler.", "Edits the settings in Skyrim SE's INI files. Nothing is written without confirmation, and a backup lets you undo."),
               ("Change les touches du clavier du jeu.", "Remaps the game's keyboard controls."),
               ("Enregistrer est refusé tant que le jeu tourne.", "Saving is refused while the game is running.")]) +
      h3(("Page Fichiers", "Files page")) +
      bullets([("Cherche un fichier parmi ceux que voit le jeu, archives comprises, et dit quel mod le fournit.", "Searches the files the game sees, archives included, and tells which mod provides each one."),
               ("Extrait un fichier vers un dossier du Mac ou vers un nouveau mod.", "Extracts a file to a folder on the Mac or into a new mod.")]), S)

# 7
S = ("Réglages", "Settings")
d.opener("7", ("Réglages et agents", "Settings and agents"), ("L'apparence, les raccourcis et le pilotage par un agent IA.", "Appearance, shortcuts and control by an AI agent."), "why.jpg", S)
d.add(title(S, ("Apparence", "Appearance")) +
      shot("reglages", ("Thème sombre ou sable, couleur d'accent, taille de l'interface et du texte.", "Dark or sand theme, accent colour, interface and text size.")), S)
d.add(title(S, ("Aller à et raccourcis", "Go to and shortcuts")) +
      shot("palette", ("⌘K trouve les pages, les mods installés et les actions.", "⌘K finds pages, installed mods and actions.")) +
      table((["Touches", "Effet"], ["Keys", "Effect"]),
            [(["<kbd>⌘K</kbd>", "Aller à…"], ["<kbd>⌘K</kbd>", "Go to…"]),
             (["<kbd>⌘Z</kbd>", "Annuler (nettoyage, conflits résolus)"], ["<kbd>⌘Z</kbd>", "Undo (cleaning, resolved conflicts)"]),
             (["<kbd>⌘⇧B</kbd>", "Envoyer un retour, après avoir vu ce qui part"], ["<kbd>⌘⇧B</kbd>", "Send feedback, after seeing what will be sent"]),
             (["<kbd>⌘+</kbd> <kbd>⌘−</kbd> <kbd>⌘0</kbd>", "Taille de l'interface"], ["<kbd>⌘+</kbd> <kbd>⌘−</kbd> <kbd>⌘0</kbd>", "Interface size"])]), S)
d.add(title(S, ("Connecter un agent IA", "Connect an AI agent")) +
      shot("agents", ("Menu du compte ou ⌘K, « Connecter un agent IA… ».", "Account menu or ⌘K, “Connect an AI agent…”.")) +
      text(["L'agent lit librement. Avec « Demander mon accord avant chaque changement », activé par défaut, il attend « Appliquer » et un point Time Machine est pris avant. La commande <code>mortex help</code> liste les commandes."],
           ["The agent reads freely. With “Ask for my approval before every change”, on by default, it waits for “Apply” and a Time Machine point is taken first. <code>mortex help</code> lists the commands."], tags=True), S)

d.chapter("8", ("Dépannage et licence", "Troubleshooting and license"))
S = ("Aide", "Help")
d.add(title(S, ("Dépannage", "Troubleshooting")) +
      table((["Problème", "À faire"], ["Problem", "What to do"]),
            [(["Le déploiement est impossible", "Mettre le dossier des mods sur le disque du jeu, ou choisir les clones APFS (même disque APFS)."], ["Deployment is not possible", "Put the mods folder on the game's disk, or choose APFS clones (same APFS disk)."]),
             (["La Time Machine reste vide", "Vérifier que jeu, mods et bouteille sont sur le même disque APFS, puis déployer."], ["The Time Machine stays empty", "Check that game, mods and bottle are on the same APFS disk, then deploy."]),
             (["Les liens de Chrome n'ouvrent pas mORTEX", "Réglages › Téléchargements, liens dans Chrome, « Réparer », Chrome fermé."], ["Chrome links do not open mORTEX", "Settings › Downloads, links in Chrome, “Repair”, with Chrome closed."]),
             (["Un installateur FOMOD en C#", "Non pris en charge."], ["A C# FOMOD installer", "Not supported."]),
             (["Mettre à jour mORTEX", "Réglages › Général. Rien ne s'installe sans votre clic."], ["Updating mORTEX", "Settings › General. Nothing installs without your click."])]), S)
d.add(title(("Licence et soutien", "License and support"), ("Libre et gratuit", "Free and open source")) +
      identity("mORTEX fait partie du Skyrim Mac Toolkit.", "mORTEX is part of the Skyrim Mac Toolkit.") +
      text(["Licence <b>GPL-3.0</b>, comme Vortex. Portage non officiel, sans lien avec Nexus Mods. Code : <b>github.com/starbudweiser/mORTEX</b>."],
           ["<b>GPL-3.0</b> license, like Vortex. Unofficial port, not linked to Nexus Mods. Code: <b>github.com/starbudweiser/mORTEX</b>."], tags=True) +
      note(("<b>Aide et communauté</b> : discord.gg/jRS4rvynx6.", "<b>Support and community</b>: discord.gg/jRS4rvynx6.")), ("Licence", "License"))
