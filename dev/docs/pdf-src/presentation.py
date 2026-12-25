"""mORTEX, document « Présentation » (FR | EN)."""
from socle_pdf import *

S = ("Présentation", "Overview")
d = Doc("presentation", ("Présentation", "Overview"), "cover-presentation.jpg")
d.cover(("Le gestionnaire de mods pour Skyrim Special Edition sur un Mac Apple Silicon, dans une bouteille CrossOver.",
         "The mod manager for Skyrim Special Edition on an Apple Silicon Mac, inside a CrossOver bottle."))
d.toc()

d.opener("1", ("Pourquoi mORTEX", "Why mORTEX"),
         ("Vortex, le gestionnaire de mods de Nexus Mods, est conçu pour Windows. mORTEX en est un portage macOS non officiel, qui travaille directement avec la bouteille de votre jeu.",
          "Vortex, the Nexus Mods mod manager, is built for Windows. mORTEX is an unofficial macOS port of it that works directly with the bottle your game runs in."),
         "why.jpg", S)

d.add(title(S, ("Tout part de l'Accueil", "Everything starts at Home")) +
      shot("accueil", ("L'Accueil : ce qui reste à faire, les vérifications avant de jouer, la bouteille, la Time Machine.",
                       "Home: what is left to do, the checks before you play, the bottle, the Time Machine.")), S)

d.add(title(S, ("Ce que fait mORTEX", "What mORTEX does")) +
      cards([("Installer", "Liens nxm:// (« Mod Manager Download »), archives .zip, .7z et .rar, installateurs FOMOD XML, collections Nexus Mods.",
              "Install", "nxm:// links (“Mod Manager Download”), .zip, .7z and .rar archives, XML FOMOD installers, Nexus Mods collections."),
             ("Ordonner", "Tri des plugins par LOOT, assistant « Résoudre les conflits », nettoyeur de plugins intégré avec retour par ⌘Z.",
              "Order", "Plugin sorting with LOOT, a “Resolve conflicts” assistant, a built-in plugin cleaner that ⌘Z undoes."),
             ("Vérifier avant de jouer", "Déploiement, ordre de chargement, SKSE64 et Address Library, plugins SKSE, scripts Papyrus, état de la bouteille.",
              "Check before you play", "Deployment, load order, SKSE64 and Address Library, SKSE plugins, Papyrus scripts, state of the bottle."),
             ("Revenir en arrière", "Un point Time Machine avant chaque déploiement, des copies de la version du jeu, des sauvegardes de parties surveillées.",
              "Go back", "A Time Machine point before each deployment, kept copies of the game version, savegames that are watched over.")]), S)

d.opener("2", ("Au quotidien", "Day to day"),
         ("Des mods à la partie lancée, en quelques écrans.", "From mods to a running game in a few screens."),
         "order.jpg", ("Usage", "Use"), right=True)

d.add(title(("Usage", "Use"), ("Vos mods", "Your mods")) +
      shot("mods", ("La liste des mods et le détail du mod choisi.", "The mod list and the details of the selected mod.")), ("Usage", "Use"))

d.add(title(("Usage", "Use"), ("Plugins et conflits", "Plugins and conflicts")) +
      shot("conflits", ("Chaque problème avec ses choix. Rien ne change avant « Appliquer ».",
                        "Every problem with its choices. Nothing changes before “Apply”.")), ("Usage", "Use"))

d.opener("3", ("Propre au Mac", "Made for the Mac"),
         ("Ce que le portage ajoute : la bouteille, le système de fichiers APFS, et un accès pour vos agents IA.",
          "What the port adds: the bottle, the APFS file system, and a way in for your AI agents."),
         "mac.jpg", ("Mac", "Mac"))

d.add(title(("Mac", "Mac"), ("La Time Machine", "The Time Machine")) +
      shot("timemachine", ("Un point de restauration et sa comparaison avec aujourd'hui.",
                           "A restore point compared with today.")), ("Mac", "Mac"))

d.add(title(("Mac", "Mac"), ("Bouteille et agents", "Bottle and agents")) +
      cards([("Atelier DXMT", "Il vérifie la bouteille et montre le trajet d'une image, de Skyrim à la puce graphique du Mac.",
              "DXMT workshop", "It checks the bottle and shows how a frame travels from Skyrim to the Mac graphics chip."),
             ("Éditeur de réglages", "Les fichiers INI de Skyrim et les touches du clavier, sans ouvrir de fichier.",
              "Settings editor", "Skyrim INI files and keyboard controls, without opening a file."),
             ("Clones APFS", "Les fichiers en double de la bouteille peuvent devenir des clones qui ne prennent pas de place en plus.",
              "APFS clones", "Duplicate files in the bottle can become clones that take no extra space."),
             ("Commande mortex et MCP", "68 outils pour un script ou un agent IA. L'agent demande votre accord avant chaque changement.",
              "mortex command and MCP", "68 tools for a script or an AI agent. The agent asks for your approval before every change.")]) +
      note(("Aucune télémétrie. Le serveur MCP n'écoute que sur ce Mac (127.0.0.1).",
            "No telemetry. The MCP server only listens on this Mac (127.0.0.1).")), ("Mac", "Mac"))

d.opener("4", ("En bref", "At a glance"), ("La fiche technique et les limites connues.", "Technical facts and known limits."),
         "brief.jpg", ("En bref", "At a glance"), right=True)

d.add(title(("En bref", "At a glance"), ("Fiche technique", "Facts and limits")) +
      table((["Sujet", "Détail"], ["Topic", "Detail"]),
            [(["Version", "3.1.8 · licence GPL-3.0, comme Vortex"], ["Version", "3.1.8 · GPL-3.0 license, like Vortex"]),
             (["Système", "macOS 14 ou plus · Apple Silicon"], ["System", "macOS 14 or later · Apple Silicon"]),
             (["Nécessaire", "CrossOver et Skyrim Special Edition"], ["Required", "CrossOver and Skyrim Special Edition"]),
             (["Langues", "français, anglais, espagnol, italien"], ["Languages", "French, English, Spanish, Italian"])]) +
      h3(("Limites connues", "Known limits")) +
      bullets([("Les scripts FOMOD en C# ne sont pas pris en charge.", "C# FOMOD scripts are not supported."),
               ("Skyrim Special Edition seulement pour l'instant (le nettoyeur gère aussi Skyrim VR).", "Skyrim Special Edition only for now (the cleaner also handles Skyrim VR)."),
               ("mORTEX n'est ni affilié à Nexus Mods ni approuvé par elle.", "mORTEX is neither affiliated with nor endorsed by Nexus Mods.")]),
      ("En bref", "At a glance"))

d.chapter("5", ("Licence et soutien", "License and support"))
d.add(title(("Licence et soutien", "License and support"), ("Libre et gratuit", "Free and open source")) +
      identity("mORTEX fait partie du Skyrim Mac Toolkit.", "mORTEX is part of the Skyrim Mac Toolkit.") +
      text(["mORTEX est publié sous <b>licence GPL-3.0</b>. Le code source est sur <b>github.com/starbudweiser/mORTEX</b>, les composants tiers sont listés dans NOTICE-mORTEX.md."],
           ["mORTEX is released under the <b>GPL-3.0 license</b>. Source code is at <b>github.com/starbudweiser/mORTEX</b>, and third-party components are listed in NOTICE-mORTEX.md."], tags=True) +
      note(("<b>Aide et communauté</b> : discord.gg/jRS4rvynx6. Les bogues vont dans les GitHub Issues.",
            "<b>Support and community</b>: discord.gg/jRS4rvynx6. Bugs go to GitHub Issues.")) +
      stats([("68", ("outils pour les agents", "tools for agents")), ("4", ("langues", "languages")), ("3.1.8", ("version décrite ici", "version described here"))]),
      ("Licence", "License"))
