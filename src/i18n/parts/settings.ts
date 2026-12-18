/**
 * Translations for the "settings" area.
 *
 * One file per area so several people (or agents) can add strings at once
 * without ever touching the same file. `parts/index.ts` merges them all.
 *
 * Rules:
 *  - the key set of `fr` and `en` must match exactly — a test enforces it;
 *  - keys are `settings.something`, so an area can never collide with another;
 *  - placeholders are `{name}`.
 */
export const settings = {
  fr: {
    // ---- personal settings, chrome ----
    'settings.heading': 'Votre compte et votre modèle',
    'settings.saved': 'Enregistré',
    'settings.savedLower': 'enregistré',
    'settings.saving': 'Enregistrement…',

    'settings.pwChangeRequested': 'Changement de mot de passe demandé',
    'settings.pwChangeRequestedHelp':
      'Votre administrateur a créé ou réinitialisé ce compte et demande que vous choisissiez votre propre mot de passe ci-dessous.',

    'settings.managedBlurb':
      'L’administrateur a choisi ce modèle pour tout le monde. Vous n’avez rien à renseigner ici : ni fournisseur, ni adresse, ni clé.',
    'settings.museDossierWith': 'Muse écrit son Design Dossier avec',

    // ---- provider form ----
    'settings.providerConnection': 'Connexion au fournisseur',
    'settings.baseUrlHint': 'Par défaut : {url}',
    'settings.apiKeyHint':
      'Envoyée en jeton Bearer. Conservée uniquement dans le stockage local de ce navigateur.',
    'settings.show': 'Afficher',
    'settings.hide': 'Masquer',
    'settings.modelHint': 'par ex. {model}',
    'settings.modelsLoading': 'Chargement des modèles…',
    'settings.modelsChoose': 'Choisissez un modèle…',
    'settings.modelsNone': 'Aucun modèle chargé — rechargez la liste',
    'settings.modelsReload': 'Recharger la liste des modèles du fournisseur',
    'settings.modelsLoadFailed': 'Impossible de charger la liste des modèles.',
    'settings.modelsNoListing':
      'Aucune liste de modèles à cette adresse : vérifiez l’URL de base, ou saisissez l’identifiant du modèle dans le champ ci-dessous.',
    'settings.apiKeyWhere': 'Créer une clé :',
    'settings.providerGroup.vendor': 'Éditeurs de modèles',
    'settings.providerGroup.host': 'Hébergeurs et passerelles',
    'settings.providerGroup.custom': 'Adresse personnalisée',
    'settings.modelsCount_one': 'modèle disponible chez ce fournisseur.',
    'settings.modelsCount_other': 'modèles disponibles chez ce fournisseur.',
    'settings.modelCustom': 'Modèle personnalisé',
    'settings.modelCustomPlaceholder': 'ou saisissez un modèle, par ex. {model}',

    'settings.generation': 'Génération',
    'settings.reasoning': 'Niveau de réflexion',
    'settings.reasoning.auto': 'Auto (réglage par défaut de Mocky)',
    'settings.reasoning.off': 'Désactivé (le minimum accepté)',
    'settings.reasoning.low': 'Faible',
    'settings.reasoning.medium': 'Moyen',
    'settings.reasoning.high': 'Élevé',
    'settings.reasoningHint': 'Plus de réflexion : souvent de meilleurs écrans, mais plus lent et plus cher. Pris en compte par Ollama, OpenRouter, OpenAI (gpt-5, o3…), Gemini, Kimi K3 et Groq (gpt-oss) ; sans effet ailleurs, Anthropic compris pour l’instant.',
    'settings.patience': 'Délais d’attente',
    'settings.patience.option': '×{n}',
    'settings.patience.optionDefault': '×1 (normal)',
    'settings.patienceHint': 'Combien de fois plus longtemps Mocky attend ce modèle avant d’abandonner une étape (Muse, planificateur, storyboard, choix des photos). À monter pour un modèle lent, gratuit ou sur votre propre machine.',
    'settings.usePlanner': 'Utiliser le planificateur (plus lent, meilleure structure)',
    'settings.usePlannerHelp':
      'Une passe rapide qui planifie la mise en page, les sections et le contenu de l’écran avant l’écriture du code. Ajoute quelques secondes ; abandonnée automatiquement en cas d’échec ou de délai dépassé.',

    'settings.availableModels': 'Modèles disponibles',
    'settings.useThisModel': 'Utiliser ce modèle',

    'settings.langHelp': 'La langue de l’interface. Le choix est conservé dans ce navigateur.',
    'settings.footerNote':
      'Les réglages du modèle sont conservés dans ce navigateur. Rendez-vous dans un projet pour générer un écran.',

    // ---- your own password ----
    'settings.signInToChangePassword': 'Connectez-vous pour changer votre mot de passe.',
    'settings.accountIs': 'Compte',
    'settings.passwordChangeSignsOut':
      'Changer le mot de passe déconnecte vos autres appareils ; cette session reste ouverte.',
    'settings.currentPassword': 'Mot de passe actuel',
    'settings.newPassword': 'Nouveau mot de passe',
    'settings.confirmPassword': 'Confirmer le nouveau mot de passe',
    'settings.minChars': 'Au moins {n} caractères.',
    'settings.minCharsPlaceholder': 'au moins {n} caractères',
    'settings.passwordMismatch': 'Les deux saisies ne correspondent pas.',
    'settings.changePassword': 'Changer le mot de passe',
    'settings.changingPassword': 'Changement…',
    'settings.passwordNotChanged': 'Mot de passe non changé',
    'settings.passwordChanged': 'Mot de passe changé',
    'settings.otherDevicesSignedOut': 'Vos autres appareils ont été déconnectés.',

    // ---- admin: accounts ----
    'settings.allowSignupsHelp':
      'Désactivé, vous seul créez les comptes, dans « Utilisateurs ». Les visiteurs peuvent toujours se connecter.',
    'settings.role': 'Rôle',
    'settings.roleUser': 'utilisateur',
    'settings.roleAdmin': 'administrateur',
    'settings.roleAdminShort': 'admin',
    'settings.mustChangeFirstLogin': 'Demander un nouveau mot de passe à la première connexion',
    'settings.mustChangeFirstLoginHelp':
      'Le compte est signalé jusqu’à ce que la personne choisisse elle-même son mot de passe dans ses réglages.',
    'settings.creating': 'Création…',
    'settings.createAccount': 'Créer le compte',
    'settings.accountCreated': 'Compte « {name} » créé.',
    'settings.accountDeleted': 'Compte « {name} » supprimé.',
    'settings.deleteAccountConfirm':
      'Supprimer le compte « {name} » et tous ses projets ? C’est définitif.',
    'settings.mustChangeBadge': 'mot de passe à changer',
    'settings.mustChangeBadgeTitle':
      'Un nouveau mot de passe sera demandé à la prochaine connexion',
    'settings.disabledBadge': 'désactivé',
    'settings.disabledBadgeTitle': 'Accès retiré dans Kosmy Board : ce compte ne peut plus se connecter. Le Board le lui rend.',
    'settings.you': 'vous',

    // ---- admin: password reset ----
    'settings.passwordResetNotice':
      'Mot de passe de « {name} » réinitialisé. Ses sessions ont été fermées.',
    'settings.resetPasswordTitle': 'Réinitialiser le mot de passe — {name}',
    'settings.resetting': 'Réinitialisation…',
    'settings.reset': 'Réinitialiser',
    'settings.resetSelfBlurb':
      'Vous réinitialisez votre propre mot de passe. Vos autres appareils seront déconnectés ; cette session reste ouverte.',
    'settings.resetOtherBlurb':
      'Toutes les sessions de « {name} » seront fermées. Transmettez-lui ce mot de passe par un canal sûr.',
    'settings.dashyAccount': 'Compte Dashy',
    'settings.dashyAccountHelp':
      'Ce compte se connecte via Dashy. Définir un mot de passe ici lui ajoute une connexion locale, en plus du SSO.',
    'settings.mustChangeShort': 'Demander le changement à la première connexion',
    'settings.mustChangeShortHelp':
      'Recommandé : vous connaissez ce mot de passe, la personne concernée devrait être la seule à connaître le suivant.',
    'settings.resetFailed': 'Réinitialisation impossible',

    // ---- admin: text providers ----
    'settings.textModelsBlurb1': 'Trois modèles',
    'settings.textModelsBlurbStrong1': 'qui écrivent du texte',
    'settings.textModelsBlurb2': '. Défini ici, un modèle s’applique à',
    'settings.textModelsBlurbStrong2': 'toute l’instance',
    'settings.textModelsBlurb3': 'et les utilisateurs n’ont plus rien à configurer.',


    'settings.keyOnServer1': 'La clé est stockée',
    'settings.keyOnServerStrong': 'sur ce serveur',
    'settings.keyOnServer2':
      'et utilisable par tous les comptes de l’instance. Laissez « Aucun » pour conserver le mode historique où chaque clé reste dans le navigateur de son utilisateur.',

    'settings.textProfileGeneration': '① Génération des écrans',
    'settings.textProfileGenerationBlurb':
      'Le modèle qui écrit le code des écrans et fait tourner le planner. C’est le modèle principal.',
    'settings.textEmptyGeneration': 'Aucun — chaque utilisateur configure le sien',
    'settings.textProfileInspiration': '② Inspiration (Muse)',
    'settings.textInsp1': 'Le modèle qui',
    'settings.textInspWrites': 'rédige',
    'settings.textInsp2': 'le Design Dossier (concept, palette, vrais textes) et qui',
    'settings.textInspLooks': 'regarde',
    'settings.textInsp3':
      'l’image d’inspiration une fois qu’elle existe. Il n’écrit pas de code : un modèle moins cher suffit — mais le mode',
    'settings.textInsp4': 'exige la',
    'settings.textInspVision': 'vision',
    'settings.textInspFaint':
      'Ce n’est pas lui qui fabrique l’image. Laissez « Aucun » pour réutiliser le modèle de génération.',
    'settings.textEmptyInspiration': 'Aucun — réutilise le modèle de génération',

    'settings.textHintNone':
      'Aucun fournisseur défini pour l’instance : chaque utilisateur configure le sien dans Réglages (la clé reste dans son navigateur).',
    'settings.textHintOllamaCloud':
      'Ollama Cloud (ou une instance Ollama locale — indiquez son URL). Dialecte natif.',
    'settings.textHintOpenai': 'API OpenAI officielle. Modèles : gpt-4o-mini, gpt-4o, o4-mini…',
    'settings.textHintAnthropic':
      'API Claude officielle, via sa couche compatible OpenAI. Modèles : claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5, claude-sonnet-4-5… Utilisez « Lister les modèles » pour voir ce que votre clé ouvre. Depuis Claude 4.7, les modèles fixent leur température : Mocky ne leur en envoie pas.',
    'settings.textHintOpenrouter':
      'Une clé, des centaines de modèles. Le modèle s’écrit « éditeur/modèle », ex. openai/gpt-4o-mini.',
    'settings.textHintFal':
      'Votre clé fal.ai (la même que pour les images) donne aussi accès aux LLM. Ce champ n’est PAS pour un modèle d’images : fal expose ses LLM via OpenRouter, donc le modèle s’écrit « éditeur/modèle » — openai/gpt-4o-mini, google/gemini-2.5-flash, qwen/qwen3.5-flash-02-23… (un id du type fal-ai/…/text-to-image sera refusé). Pour le mode Inspiration, prenez un modèle qui voit les images.',
    'settings.textHintGemini':
      'API Gemini de Google, via sa couche compatible OpenAI (…/v1beta/openai). Clé sur aistudio.google.com/apikey. Modèles : gemini-3.8-flash, gemini-3.1-pro-preview…',
    'settings.textHintMistral':
      'API officielle de Mistral AI. Clé sur console.mistral.ai. Modèles : mistral-medium-latest, mistral-large-latest, codestral-latest…',
    'settings.textHintDeepseek':
      'API officielle de DeepSeek. Clé sur platform.deepseek.com. Modèles : deepseek-flash, deepseek-v4-pro. Pas de sortie structurée par schéma : Mocky passe en mode JSON simple.',
    'settings.textHintXai':
      'API de xAI (Grok), par son interface Chat Completions. Clé sur console.x.ai. Modèles : grok-4.7, grok-4.3…',
    'settings.textHintMoonshot':
      'API Kimi de Moonshot AI. Clé sur platform.kimi.ai. Modèles : kimi-k3, kimi-k2.7-code… La température est fixée par Kimi : Mocky ne l’envoie pas.',
    'settings.textHintGroq':
      'Inférence très rapide de modèles ouverts. Clé sur console.groq.com/keys. Modèles : openai/gpt-oss-120b, llama-3.3-70b-versatile…',
    'settings.textHintTogether':
      'Des centaines de modèles ouverts. Clé sur api.together.ai. Le modèle s’écrit « éditeur/modèle », ex. openai/gpt-oss-120b.',
    'settings.textHintFireworks':
      'Modèles ouverts hébergés par Fireworks. Clé sur fireworks.ai. Le modèle s’écrit en entier : accounts/fireworks/models/…',
    'settings.textHintCerebras':
      'Inférence très rapide sur puces Cerebras. Clé sur cloud.cerebras.ai. Modèles : gpt-oss-120b, qwen-3.8-27b…',
    'settings.textHintHuggingface':
      'Un jeton Hugging Face (droit « Inference Providers ») ouvre les modèles de plusieurs hébergeurs. Jeton sur huggingface.co/settings/tokens. Modèles : openai/gpt-oss-120b, avec « :cheapest » ou « :groq » en suffixe pour choisir l’hébergeur.',
    'settings.textHintOpenaiCompatible':
      'Tout autre endpoint au format OpenAI : Qwen (DashScope), Cohere, LM Studio, vLLM… Collez l’URL de base que donne sa documentation, version comprise (ex. …/compatible-mode/v1).',

    'settings.baseUrlRule':
      'Collez l’URL de base telle que la donne la documentation : Mocky ajoute /v1 seulement si elle ne se termine pas déjà par une version (…/v1, …/v1beta/openai).',
    // ---- vidéo au défilement ----
    'settings.videoTitle': 'Vidéo au défilement',
    'settings.videoBlurb':
      'Muse peut générer un plan vidéo pour le héro d’un écran. Le clip est découpé en images côté serveur, et l’écran les fait défiler à la vitesse de la molette. Deux conditions : un fournisseur ci-dessous, et ffmpeg dans le conteneur.',
    'settings.videoProvider': 'Fournisseur vidéo',
    'settings.videoProviderOff': 'Désactivé',
    'settings.videoModel': 'Modèle',
    'settings.videoModelHint': 'Identifiant fal, par exemple fal-ai/ltx-video. Les modèles lents rendent de plus beaux plans.',
    'settings.videoKey': 'Clé API',
    'settings.videoTimeout': 'Délai (secondes)',
    'settings.videoTimeoutHint': 'Une vidéo prend souvent 1 à 3 minutes. 600 s laisse de la marge.',
    'settings.framesTitle': 'Découpage des séquences',
    'settings.framesBlurb':
      'Une vidéo est stockée en images numérotées. Ces réglages valent aussi pour les clips que vous importez, et ne changent rien aux séquences déjà découpées — le bouton « Redécouper » du lecteur s’en charge, clip par clip.',
    'settings.framesFps': 'Images par seconde',
    'settings.framesFpsHint': 'De 4 à 30. Plus haut = plus fluide à la lecture, et plus de disque.',
    'settings.framesWidth': 'Largeur d’une image',
    'settings.framesWidthHint': 'De 320 à 1920 px sur le bord long.',
    'settings.framesMax': 'Images au maximum',
    'settings.framesMaxHint': 'De 10 à 600. C’est ce qui borne la durée, voir ci-dessous.',
    'settings.videoAccessTitle': 'Accès aux vidéos',
    'settings.videoAccessBlurb':
      'Qui peut utiliser une vidéo dans un écran, et laquelle. Une vidéo générée coûte à chaque clip ; une vidéo libre de droits est gratuite. Un compte qui n’a ni l’une ni l’autre ne voit aucune option vidéo.',
    'settings.videoAccessGenerated': 'Vidéos générées par IA',
    'settings.videoAccessGeneratedHelp': 'Payantes, créées par le fournisseur vidéo configuré ci-dessus.',
    'settings.videoAccessGeneratedList': 'Comptes autorisés à générer',
    'settings.videoAccessStock': 'Vidéos gratuites',
    'settings.videoAccessStockHelp': 'Pexels et Pixabay, plus les clips que le compte importe lui-même.',
    'settings.videoAccessStockList': 'Comptes autorisés aux vidéos gratuites',
    'settings.videoAccessEmpty': 'Aucun compte coché : personne n’y a accès.',
    'settings.videoAccessAllNote': 'Les {total} comptes de l’instance y ont accès.',
    'settings.videoAccessNote':
      'Un administrateur n’a pas accès d’office : cochez aussi votre propre compte si la liste est restreinte. Un compte qui a au moins un des deux accès peut importer ses propres clips.',
    'settings.stockTitle': 'Clés Pexels et Pixabay',
    'settings.stockBlurb':
      'Pexels et Pixabay offrent des vidéos et des photos gratuites, utilisables librement. Collez la clé API gratuite de l’une ou des deux : la recherche apparaît alors dans Média (onglets Vidéos et Images), et le composeur peut remplacer les images générées par de vraies photos. Sans clé, rien ne s’affiche.',
    'settings.generatedImagesTitle': 'Images générées par IA',
    'settings.generatedImagesBlurb':
      'Les images que fabriquent les trois modèles ci-dessus : référence de Muse, images des écrans, séries de Motion Ultra, variantes de film. Payantes à chaque appel. Un compte sans accès ne voit aucun modèle d’image et se rabat sur les photos libres.',
    'settings.generatedImagesAccess': 'Qui peut générer des images',
    'settings.generatedImagesAccessHelp': 'Le forfait gratuit les ferme de toute façon, quelle que soit la liste.',
    'settings.generatedImagesAccessList': 'Comptes autorisés à générer des images',
    'settings.generatedImagesNote':
      'Un administrateur n’a pas accès d’office : cochez aussi votre propre compte si la liste est restreinte. Liste restreinte sans aucun compte coché = génération fermée à tous.',
    'settings.stockImagesTitle': 'Photos libres de droits',
    'settings.placesTitle': 'Plans de quartier (OpenStreetMap)',
    'settings.placesOn': 'Activés',
    'settings.placesOff': 'Désactivés',
    'settings.placesBlurb': 'Une page peut montrer le plan en relief d’un vrai quartier : bâtiments, rues, eau et arbres lus sur OpenStreetMap. Pour cela, le serveur envoie l’adresse tapée à un service de géocodage, puis demande la carte de l’endroit — deux services publics tenus par des bénévoles, que cette instance ne contrôle pas. C’est pourquoi rien ne part tant que vous ne l’avez pas activé.',
    'settings.placesEnable': 'Autoriser les plans de quartier sur cette instance',
    'settings.placesNominatim': 'Géocodage (Nominatim)',
    'settings.placesNominatimHint': 'Transforme une adresse en point. Une question par seconde au plus, réponses gardées une journée.',
    'settings.placesOverpass': 'Carte (Overpass)',
    'settings.placesOverpassHint': 'Donne ce qui se trouve autour du point. Plusieurs adresses possibles, séparées par un espace : la suivante est essayée quand la première est occupée. Un quartier déjà lu n’est pas redemandé avant trente jours.',
    'settings.placesUrlRefused': 'Enregistré, mais une adresse n’était pas utilisable : la précédente est gardée.',
    'settings.placesNote': 'Gratuit, sans clé. Les données sont © les contributeurs d’OpenStreetMap (licence ODbL) : le crédit est affiché sur chaque plan et ne peut pas être retiré. Pour un usage intensif, indiquez l’adresse de votre propre serveur.',
    'settings.stockImagesBlurb':
      'Au lieu de générer les images de Muse et de Motion Ultra, le composeur peut aller chercher de vraies photos chez Pexels et Pixabay (choix « Images : Libres »). Aucun coût, rien de généré ; le crédit du photographe est conservé.',
    'settings.stockImagesKeys': 'Actif avec les clés {names} enregistrées dans « Clés Pexels et Pixabay ».',
    'settings.stockImagesNoKey':
      'Aucune clé Pexels ou Pixabay n’est enregistrée : collez-en une dans « Clés Pexels et Pixabay », plus haut. Sans clé, cette option n’apparaît nulle part.',
    'settings.stockImagesAccess': 'Qui peut utiliser les photos libres',
    'settings.stockImagesAccessHelp': 'Dans le composeur et dans Média → Images.',
    'settings.stockImagesAccessList': 'Comptes autorisés aux photos libres',
    'settings.stockImagesNote':
      'Un administrateur n’a pas accès d’office : cochez aussi votre propre compte si la liste est restreinte. Liste restreinte sans aucun compte coché = option fermée à tous.',
    'settings.stockKey': 'Clé API {name}',
    'settings.stockKeyWhere': 'Gratuite : il suffit d’un compte.',
    'settings.stockGetKey': 'Obtenir une clé gratuite',
    'settings.stockTest': 'Tester',
    'settings.stockTesting': 'Test…',
    'settings.stockTestOk': 'La clé fonctionne ({count} vidéos trouvées pour « nature »).',
    'settings.stockRemove': 'Retirer la clé',
    'settings.framesBudget':
      '{frames} images à {fps} par seconde = {seconds} s de clip au maximum. Au-delà, la fin est coupée.',
    'settings.videoRecheck': 'Revérifier',
    'settings.videoStatusProviderOn': 'Fournisseur prêt — {model}',
    'settings.videoStatusProviderOff': 'Aucun fournisseur vidéo : la case reste grisée dans Muse.',
    'settings.videoStatusFfmpegOn': 'ffmpeg disponible',
    'settings.videoStatusFfmpegOff': 'ffmpeg indisponible : {reason}',

    'settings.keyStored': 'clé enregistrée',
    'settings.clearKey': 'effacer',
    'settings.clearKeyConfirm': 'Effacer la clé enregistrée ?',
    'settings.keyStoredPlaceholder': '•••••••• (enregistrée)',
    'settings.tokenStoredPlaceholder': '•••••••• (enregistré)',
    'settings.noKeyStored': 'aucune clé enregistrée',
    'settings.noKeyStoredLocal': 'aucune clé enregistrée (inutile pour un modèle local)',
    'settings.testShort': 'Tester',
    // Distinct from the settings.models* set above, which belongs to the
    // per-browser provider form. These are the instance provider's, in Admin.
    'settings.adminModelsList': 'Lister les modèles',
    'settings.adminModelsLoading': 'Chargement…',
    'settings.adminModelsPick': 'Choisir parmi {count} modèles…',
    'settings.adminModelsNone': 'Aucun modèle de texte renvoyé par ce fournisseur.',
    'settings.testReply': '{model} répond : « {reply} »',
    'settings.imageModelWarnLead':
      '« {model} » ressemble à un modèle d’images. Ce champ attend un',
    'settings.imageModelWarnLLM': 'LLM (texte)',
    'settings.imageModelWarnExamples': '— par ex.',
    'settings.imageModelWarnWhere': 'Les modèles d’images se règlent dans',

    // ---- admin: image providers ----
    'settings.imagesSectionTitle': 'Images',
    'settings.imagesBlurb1': 'Muse génère',
    'settings.imagesBlurbStrong': 'trois sortes d’images',
    'settings.imagesBlurb2':
      ', et peu de modèles sont bons aux trois. Vous pouvez donc en choisir un pour chacune. Les clés sont stockées sur ce serveur et ne sont jamais renvoyées au navigateur ; si un service échoue, Muse retombe sur des placeholders.',

    'settings.imgLabelPollinations': 'Pollinations — gratuit, sans clé (défaut)',
    'settings.imgLabelFal': 'fal.ai — FLUX & co.',
    'settings.imgLabelOpenai': 'OpenAI / compatible — DALL·E, gpt-image',
    'settings.imgLabelCloudflare': 'Cloudflare Workers AI',
    'settings.imgLabelSdWebui': 'Automatic1111 / Forge — local (votre GPU)',
    'settings.imgLabelNone': 'Aucun — placeholders uniquement',

    'settings.imgHintInherit':
      'Le même modèle que pour les images de contenu. Choisissez-en un autre si vous voulez une maquette d’inspiration plus soignée sans ralentir les photos hero/produits.',
    'settings.imgHintPollinations':
      'Aucune configuration requise. Limité à ~1 image / 15 s (les requêtes sont mises en file). Un jeton gratuit augmente la limite.',
    'settings.imgHintFal':
      'Clé fal.ai + identifiant du modèle, copié tel quel depuis la page du modèle (tous ne sont pas sous « fal-ai/ »). Mocky passe par la file d’attente fal, donc les modèles lents fonctionnent.',
    'settings.imgHintOpenai':
      'Tout endpoint exposant POST {URL}/v1/images/generations (OpenAI, LiteLLM, passerelle compatible…).',
    'settings.imgHintCloudflare':
      'Offre gratuite généreuse. Nécessite l’ID de compte et un jeton API avec la permission Workers AI.',
    'settings.imgHintSdWebui':
      'Votre instance locale (API activée : --api). Aucune clé, aucune limite, rien ne sort de votre machine.',
    'settings.imgHintNone':
      'La génération d’images est désactivée : Muse fonctionne toujours, les emplacements reçoivent un placeholder issu de la palette.',

    'settings.tokenOptional': 'Jeton (optionnel)',
    'settings.pollinationsTokenPlaceholder': 'jeton Pollinations — optionnel',
    'settings.falModelHint1':
      'Copiez l’id exact depuis la page du modèle — tous ne sont pas sous',
    'settings.falModelHint2': '. Ex.',
    'settings.falModelHintFast': '(rapide) ou',
    'settings.falModelHintSlow': '(lent, ~2 min).',
    'settings.timeoutSeconds': 'Délai max (secondes)',
    'settings.timeoutHint': 'Augmentez-le pour un modèle lent (Seedream Pro ≈ 110 s).',
    'settings.falKeyPlaceholder': 'votre clé fal.ai',
    'settings.cfAccountId': 'Account ID',
    'settings.apiToken': 'Jeton API',
    'settings.cfTokenPlaceholder': 'jeton avec la permission Workers AI',
    'settings.instanceUrl': 'URL de l’instance',
    'settings.sdSteps': 'Steps',
    'settings.sdWebuiWarn':
      'Cette adresse est appelée par le serveur Mocky lui-même — utilisez uniquement une instance de confiance.',
    'settings.testImage': 'Tester (génère une image)',
    'settings.imgTestSkipped': 'fournisseur « aucun » — placeholders',
    'settings.imgTestOk': 'image générée ({kb} Ko)',

    'settings.imgProfileInspiration': 'Image d’inspiration',
    'settings.imgInsp1': 'La',
    'settings.imgInspRef': 'maquette de référence',
    'settings.imgInsp2':
      'montrée au LLM pour orienter la direction artistique (mode Inspiration). Une seule par écran : un modèle plus lent et plus cher se justifie, s’il rend bien une mise en page de site ou d’app.',
    'settings.imgInspFaint': 'Laissez « Aucun » pour réutiliser le modèle de contenu.',
    'settings.imgEmptyInspiration': 'Aucun — réutilise le modèle de contenu',
    'settings.imgProfileContent': 'Images de contenu',
    'settings.imgContent1': 'Les photos',
    'settings.imgContentEmbedded': 'intégrées dans l’écran',
    'settings.imgContent2':
      ' : hero, produits, arrière-plans (modes Contenu et Les deux). Il peut y en avoir plusieurs par écran — privilégiez un modèle',
    'settings.imgContentFastCheap': 'rapide et bon marché',

    'settings.imgProfileEdit': 'Retouche d’image',
    'settings.cutoutTitle': 'Détourage (retirer le fond)',
    'settings.cutoutBlurb': 'Le modèle du bouton « Détourer » des images. Un modèle fait pour cela garde les pixels du sujet et rend une vraie transparence ; un générateur d’images le redessine.',
    'settings.cutoutNone': 'Aucun — le modèle d’images fait de son mieux',
    'settings.cutoutRembg': 'rembg, sur votre serveur (gratuit)',
    'settings.cutoutHintNone': 'Le modèle d’édition d’image, sinon celui du contenu s’il accepte une image, repeint le sujet sur un fond uni que Mocky rend transparent.',
    'settings.cutoutHintFal': 'Quelques millièmes d’euro par image. Les conditions de licence dépendent du modèle choisi.',
    'settings.cutoutHintRembg': 'Lancez « rembg s » sur une machine que Mocky peut joindre, et indiquez son adresse.',
    'settings.cutoutKeyBorrowed': 'La clé fal d’un profil d’images est utilisée.',
    'settings.cutoutTestOk': 'Le modèle répond.',
    'settings.imgEdit1': 'Retoucher une image existante :',
    'settings.imgEditFromImage': 'une image entre, une dérivée sort',
    'settings.imgEdit2':
      '. Ce n’est pas un modèle de texte-vers-image plus puissant, c’est un autre point d’entrée, que la plupart des identifiants de modèles n’ont pas.',
    'settings.imgEditFaint':
      'Laissez « Aucun » et l’édition d’image reste désactivée : rien ne prend le relais, car un modèle de texte-vers-image ne dériverait rien de votre image.',
    'settings.imgEmptyEdit': 'Aucun — pas d’édition d’image sur cette instance',
    'settings.imgHintEditOff':
      'Désactivé. Contrairement à l’image d’inspiration, ce profil ne réutilise pas le modèle de contenu : un modèle de texte-vers-image ignorerait votre image et rendrait une création issue du seul texte, présentée comme une dérivée. Mocky préfère ne rien proposer.',
    'settings.imgEditRestriction':
      'Seuls les fournisseurs capables d’accepter une image en entrée sont proposés. Pollinations en est absent : son API ne prend qu’une URL publiquement joignable, or les images de Mocky ne sont servies que par ce serveur. Côté Cloudflare, indiquez un modèle « img2img » — celui du profil de contenu ne sait faire que du texte-vers-image.',
    'settings.museSources.title': 'Sources d’inspiration',
    'settings.museSources.blurb':
      'Les galeries que Muse lit pour s’inspirer avant de rédiger sa direction artistique. Pour chaque demande, il choisit les trois dont les étiquettes correspondent le mieux à ce qui est demandé ; une page est lue derrière la même protection que toute autre adresse, en respectant son robots.txt.',
    'settings.museSources.shipped': 'Liste fournie avec Mocky',
    'settings.museSources.custom': 'Liste modifiée sur cette instance',
    'settings.museSources.count': '{n} active(s) sur {total}',
    'settings.museSources.enabled': 'Utiliser {url}',
    'settings.museSources.remove': 'Retirer {url}',
    'settings.museSources.tagsFor': 'Étiquettes de {url}',
    'settings.museSources.noTags': 'aucune étiquette',
    'settings.museSources.empty': 'Aucune source : Muse ne lira que les adresses collées dans une demande.',
    'settings.museSources.newUrl': 'Adresse d’une nouvelle source',
    'settings.museSources.add': 'Ajouter',
    'settings.museSources.tagsHint':
      'Cliquez sur les étiquettes d’une source pour choisir quand elle sert. Seules les étiquettes que Mocky sait reconnaître dans une demande sont proposées.',
    'settings.museSources.reset': 'Revenir à la liste fournie',
    'settings.museSources.saved': 'Enregistré.',
    'settings.museSources.check': 'Vérifier la lecture',
    'settings.museSources.checkHint': 'Mocky visite chaque site comme Muse le ferait et dit s’il a pu le lire. Aucun modèle n’est appelé.',
    'settings.museSources.checking': 'Visite en cours…',
    'settings.museSources.okRead': 'Lu ({chars} caractères)',
    'settings.museSources.okShot': 'Lu, avec capture ({chars} caractères)',
    'settings.museSources.okSeen': 'Lu par capture seulement',
    'settings.museSources.notRead': 'Non lu : {reason}',
    'settings.museSources.badUrl': 'Cette adresse n’est pas valide.',
    'settings.museSources.duplicate': 'Cette adresse est déjà dans la liste.',
    'settings.textSource': 'Modèle de génération',
    'settings.textSourceInstance': 'Modèle de l’instance',
    'settings.choices.title': 'Modèles au choix',
    'settings.choices.blurb':
      'Jusqu’à {max} modèles proposés en plus du modèle de génération, chacun aux types de compte que vous cochez (Gratuit, Standard, Plus) et aux comptes que vous nommez. Chaque compte choisit le sien dans le composeur ou dans Réglages ; il écrit alors ses écrans.',
    'settings.choices.one': 'Modèle {n}',
    'settings.choices.add': 'Ajouter un modèle',
    'settings.choices.remove': 'Retirer {name}',
    'settings.choices.full': '{max} modèles au maximum.',
    'settings.choices.label': 'Nom affiché',
    'settings.choices.labelHint': 'Ce que les utilisateurs voient. Vide : l’identifiant du modèle.',
    'settings.choices.note': 'Commentaire court',
    'settings.choices.noteHint': 'Affiché à côté du nom, pour aider à choisir : « Haiku 5.5 — Basique ». Facultatif.',
    'settings.choices.notePlaceholder': 'Basique, Rapide, Ultra…',
    'settings.profileLabelHint': 'Le nom que les comptes lisent dans le menu des modèles. Vide : « Par défaut ».',
    'settings.choices.plans': 'Proposé aux types de compte',
    'settings.choices.plansHelp': 'Tous les comptes des forfaits cochés peuvent choisir ce modèle.',
    'settings.choices.plansFree':
      'Gratuit est coché : les comptes gratuits pourront utiliser ce modèle, facturé à l’instance. Leur plafond quotidien et les limites de dépense continuent de s’appliquer.',
    'settings.choices.modelDefault': 'Vide : le modèle conseillé du fournisseur',
    'settings.choices.baseUrlHint': 'Vide : l’adresse habituelle du fournisseur.',
    'settings.choices.keyBorrowed': 'Clé du modèle de génération utilisée (même fournisseur).',
    'settings.choices.keyNone': 'Vide : la clé du modèle de génération sert, si c’est le même fournisseur.',
    'settings.choices.keyCleared': 'La clé sera effacée à l’enregistrement.',
    'settings.choices.saveFirst': 'Enregistrez d’abord.',
    'settings.choices.access': 'Comptes en plus',
    'settings.choices.accessHelp': 'En plus des types de compte cochés ci-dessus. Ses appels sont facturés à l’instance.',
    'settings.choices.accessList': 'Comptes autorisés',
    'settings.choices.accessEmpty': 'Aucun compte en plus : seuls les types de compte cochés le voient.',
    'settings.choices.accessAll': 'Tous les comptes payants peuvent le choisir ({total} comptes en tout).',
    'settings.choices.accessFree': 'Un compte au forfait gratuit ne voit ce modèle que si « Gratuit » est coché ci-dessus, quoi que dise cette liste.',
    'settings.textSourceOwn': 'Mon propre fournisseur et ma clé',
    'settings.textSourceOwnDetail': 'Renseignés ci-dessous, gardés dans ce navigateur.',
    'settings.textSourceOwnClosed': 'L’administrateur n’autorise pas les clés personnelles sur cette instance.',
    'settings.textSourceOwnNote':
      'Vos générations partent avec votre clé, qui reste dans ce navigateur et n’est jamais enregistrée sur le serveur. L’administrateur voit que vous utilisez votre propre clé, avec le fournisseur et le modèle choisis — pas la clé. Depuis un assistant (MCP), Mocky ne peut pas s’en servir : il faut alors revenir au modèle de l’instance.',
    'settings.ownKeysAllow': 'Clés API personnelles',
    'settings.ownKeysAllowHelp':
      'Chaque compte peut choisir, dans ses réglages, son propre fournisseur et sa propre clé plutôt que le modèle de l’instance. Ses appels ne vous sont pas facturés et ne comptent pas dans le quota gratuit ; vous voyez le fournisseur et le modèle, jamais la clé.',

    // ---- the page's menu (SettingsPanel), as Admin's ----
    'settings.nav.label': 'Sections des réglages',
    'settings.nav.model': 'Modèle de texte',
    'settings.nav.brand': 'Mes marques',
    'settings.nav.account': 'Mon compte',
    'settings.nav.apps': 'Applications connectées',
    'settings.nav.assistants': 'Assistants connectés',
    'settings.nav.browser': 'Ce navigateur',
    'settings.nav.credits': 'Remerciements',
    'settings.group.account': 'Sur votre compte',
    'settings.group.browser': 'Dans ce navigateur',
    'settings.group.engine': 'Le modèle qui écrit',
    'settings.blurb.model': 'Quel modèle écrit vos écrans, et avec quelle clé.',
    'settings.blurb.brand': 'Les identités que vos projets peuvent porter. Gardées sur votre compte, dans chaque navigateur.',
    'settings.blurb.account': 'Votre photo, votre mot de passe et les comptes liés.',
    'settings.blurb.apps':
      'Où envoyer un export au lieu de le télécharger, et d’où viennent vos ressources. Connectées une fois, retrouvées dans chaque navigateur où vous vous connectez.',
    'settings.blurb.browser': 'Ce qui ne vaut que pour ce navigateur : la langue et le son de fin de génération.',
    'settings.card.providerSummary': 'Fournisseur, adresse, clé et modèle. La clé reste dans ce navigateur.',
    'settings.card.noModel': 'Aucun modèle',
    'settings.card.pictureSet': 'Photo choisie',
    'settings.card.pictureNone': 'Aucune photo',
    'settings.card.kosmySummary': 'Se connecter à Mocky avec son compte Kosmy Board.',
    'settings.card.linked': 'Lié',
    'settings.card.notLinked': 'Non lié',
    'settings.card.sprixySummary': 'Les ressources de jeu partagées depuis Sprixy.',
    'settings.apps.exports': 'Calendy, dossiers et automatisations',
    'settings.apps.exportsSummary': 'Les destinations de « Envoyer vers une application ».',
    'settings.apps.count_one': '{n} connectée',
    'settings.apps.count_other': '{n} connectées',
    'settings.apps.countNone': 'Aucune',
    'settings.apps.none': 'Aucune application connectée pour l’instant.',
    'settings.apps.where':
      'Gardées sur votre compte, pas dans ce navigateur. Le mot de passe ou le jeton reste sur le serveur et n’est jamais renvoyé à un navigateur.',
  } as Record<string, string>,

  en: {
    // ---- personal settings, chrome ----
    'settings.heading': 'Your account and your model',
    'settings.saved': 'Saved',
    'settings.savedLower': 'saved',
    'settings.saving': 'Saving…',

    'settings.pwChangeRequested': 'Password change requested',
    'settings.pwChangeRequestedHelp':
      'Your administrator created or reset this account and is asking you to choose your own password below.',

    'settings.managedBlurb':
      'An administrator picked this model for everyone. There is nothing for you to fill in here: no provider, no address, no key.',
    'settings.museDossierWith': 'Muse writes its Design Dossier with',

    // ---- provider form ----
    'settings.providerConnection': 'Provider connection',
    'settings.baseUrlHint': 'Default: {url}',
    'settings.apiKeyHint':
      'Sent as a Bearer token. Kept only in this browser’s local storage.',
    'settings.show': 'Show',
    'settings.hide': 'Hide',
    'settings.modelHint': 'e.g. {model}',
    'settings.modelsLoading': 'Loading models…',
    'settings.modelsChoose': 'Pick a model…',
    'settings.modelsNone': 'No model loaded — reload the list',
    'settings.modelsReload': 'Reload the provider’s model list',
    'settings.modelsLoadFailed': 'Could not load the model list.',
    'settings.modelsNoListing': 'No model list at this address: check the base URL, or type the model id in the field below.',
    'settings.apiKeyWhere': 'Get a key:',
    'settings.providerGroup.vendor': 'Model makers',
    'settings.providerGroup.host': 'Hosts and routers',
    'settings.providerGroup.custom': 'Custom endpoint',
    'settings.modelsCount_one': 'model available from this provider.',
    'settings.modelsCount_other': 'models available from this provider.',
    'settings.modelCustom': 'Custom model',
    'settings.modelCustomPlaceholder': 'or type a model, e.g. {model}',

    'settings.generation': 'Generation',
    'settings.reasoning': 'Thinking level',
    'settings.reasoning.auto': 'Auto (Mocky’s default)',
    'settings.reasoning.off': 'Off (the least accepted)',
    'settings.reasoning.low': 'Low',
    'settings.reasoning.medium': 'Medium',
    'settings.reasoning.high': 'High',
    'settings.reasoningHint': 'More thinking: often better screens, but slower and more expensive. Honoured by Ollama, OpenRouter, OpenAI (gpt-5, o3…), Gemini, Kimi K3 and Groq (gpt-oss); no effect elsewhere, Anthropic included for now.',
    'settings.patience': 'Waiting time',
    'settings.patience.option': '×{n}',
    'settings.patience.optionDefault': '×1 (normal)',
    'settings.patienceHint': 'How many times longer Mocky waits for this model before giving a stage up (Muse, the planner, the storyboard, the photo choice). Raise it for a slow model: a free one, or one on your own machine.',
    'settings.usePlanner': 'Use the planner (slower, better structure)',
    'settings.usePlannerHelp':
      'A quick pass that plans the screen’s layout, sections and content before the code is written. Adds a few seconds; dropped automatically if it fails or times out.',

    'settings.availableModels': 'Available models',
    'settings.useThisModel': 'Use this model',

    'settings.langHelp': 'The language of the interface. The choice is kept in this browser.',
    'settings.footerNote':
      'Model settings are kept in this browser. Open a project to generate a screen.',

    // ---- your own password ----
    'settings.signInToChangePassword': 'Sign in to change your password.',
    'settings.accountIs': 'Account',
    'settings.passwordChangeSignsOut':
      'Changing your password signs your other devices out; this session stays open.',
    'settings.currentPassword': 'Current password',
    'settings.newPassword': 'New password',
    'settings.confirmPassword': 'Confirm the new password',
    'settings.minChars': 'At least {n} characters.',
    'settings.minCharsPlaceholder': 'at least {n} characters',
    'settings.passwordMismatch': 'The two entries do not match.',
    'settings.changePassword': 'Change password',
    'settings.changingPassword': 'Changing…',
    'settings.passwordNotChanged': 'Password not changed',
    'settings.passwordChanged': 'Password changed',
    'settings.otherDevicesSignedOut': 'Your other devices have been signed out.',

    // ---- admin: accounts ----
    'settings.allowSignupsHelp':
      'Turned off, you are the only one who creates accounts, under “Users”. Visitors can still sign in.',
    'settings.role': 'Role',
    'settings.roleUser': 'user',
    'settings.roleAdmin': 'administrator',
    'settings.roleAdminShort': 'admin',
    'settings.mustChangeFirstLogin': 'Ask for a new password on first sign-in',
    'settings.mustChangeFirstLoginHelp':
      'The account stays flagged until the person picks their own password in their settings.',
    'settings.creating': 'Creating…',
    'settings.createAccount': 'Create the account',
    'settings.accountCreated': 'Account “{name}” created.',
    'settings.accountDeleted': 'Account “{name}” deleted.',
    'settings.deleteAccountConfirm':
      'Delete the account “{name}” and all its projects? This cannot be undone.',
    'settings.mustChangeBadge': 'password to change',
    'settings.mustChangeBadgeTitle': 'A new password will be requested on the next sign-in',
    'settings.disabledBadge': 'disabled',
    'settings.disabledBadgeTitle': 'Access withdrawn in Kosmy Board: this account cannot sign in. The Board gives it back.',
    'settings.you': 'you',

    // ---- admin: password reset ----
    'settings.passwordResetNotice':
      'Password of “{name}” reset. Their sessions have been closed.',
    'settings.resetPasswordTitle': 'Reset the password — {name}',
    'settings.resetting': 'Resetting…',
    'settings.reset': 'Reset',
    'settings.resetSelfBlurb':
      'You are resetting your own password. Your other devices will be signed out; this session stays open.',
    'settings.resetOtherBlurb':
      'Every session of “{name}” will be closed. Pass this password on through a safe channel.',
    'settings.dashyAccount': 'Dashy account',
    'settings.dashyAccountHelp':
      'This account signs in through Dashy. Setting a password here adds a local sign-in on top of SSO.',
    'settings.mustChangeShort': 'Ask for a change on first sign-in',
    'settings.mustChangeShortHelp':
      'Recommended: you know this password, and the person it belongs to should be the only one who knows the next one.',
    'settings.resetFailed': 'Reset failed',

    // ---- admin: text providers ----
    'settings.textModelsBlurb1': 'Three models',
    'settings.textModelsBlurbStrong1': 'that write text',
    'settings.textModelsBlurb2': '. Set here, a model applies to',
    'settings.textModelsBlurbStrong2': 'the whole instance',
    'settings.textModelsBlurb3': 'and users have nothing left to configure.',


    'settings.keyOnServer1': 'The key is stored',
    'settings.keyOnServerStrong': 'on this server',
    'settings.keyOnServer2':
      'and can be used by every account on the instance. Leave “None” to keep the original behaviour, where each key stays in its own user’s browser.',

    'settings.textProfileGeneration': '① Screen generation',
    'settings.textProfileGenerationBlurb':
      'The model that writes the code of the screens and runs the planner. This is the main model.',
    'settings.textEmptyGeneration': 'None — each user configures their own',
    'settings.textProfileInspiration': '② Inspiration (Muse)',
    'settings.textInsp1': 'The model that',
    'settings.textInspWrites': 'writes',
    'settings.textInsp2': 'the Design Dossier (concept, palette, real copy) and that',
    'settings.textInspLooks': 'looks at',
    'settings.textInsp3':
      'the inspiration image once it exists. It writes no code, so a cheaper model is enough — but',
    'settings.textInsp4': 'mode needs',
    'settings.textInspVision': 'vision',
    'settings.textInspFaint':
      'It is not the one that makes the image. Leave “None” to reuse the generation model.',
    'settings.textEmptyInspiration': 'None — reuse the generation model',

    'settings.textHintNone':
      'No provider set for the instance: every user configures their own in Settings (their key stays in their browser).',
    'settings.textHintOllamaCloud':
      'Ollama Cloud (or a local Ollama instance — give its URL). Native dialect.',
    'settings.textHintOpenai': 'The official OpenAI API. Models: gpt-4o-mini, gpt-4o, o4-mini…',
    'settings.textHintAnthropic':
      'The official Claude API, through its OpenAI-compatible surface. Models: claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5, claude-sonnet-4-5… Use “List models” to see what your key opens. Since Claude 4.7 the models fix their own temperature, so Mocky does not send them one.',
    'settings.textHintOpenrouter':
      'One key, hundreds of models. Model ids read “vendor/model”, e.g. openai/gpt-4o-mini.',
    'settings.textHintFal':
      'Your fal.ai key (the same one as for images) also gives access to LLMs. This field is NOT for an image model: fal serves its LLMs through OpenRouter, so the model reads “vendor/model” — openai/gpt-4o-mini, google/gemini-2.5-flash, qwen/qwen3.5-flash-02-23… (an id like fal-ai/…/text-to-image will be rejected). For Inspiration mode, pick a model that can see images.',
    'settings.textHintGemini':
      'Google’s Gemini API, through its OpenAI-compatible surface (…/v1beta/openai). Key at aistudio.google.com/apikey. Models: gemini-3.8-flash, gemini-3.1-pro-preview…',
    'settings.textHintMistral':
      'The official Mistral AI API. Key at console.mistral.ai. Models: mistral-medium-latest, mistral-large-latest, codestral-latest…',
    'settings.textHintDeepseek':
      'The official DeepSeek API. Key at platform.deepseek.com. Models: deepseek-flash, deepseek-v4-pro. No schema-based structured output: Mocky falls back to plain JSON mode.',
    'settings.textHintXai':
      'xAI’s API (Grok), through its Chat Completions surface. Key at console.x.ai. Models: grok-4.7, grok-4.3…',
    'settings.textHintMoonshot':
      'Moonshot AI’s Kimi API. Key at platform.kimi.ai. Models: kimi-k3, kimi-k2.7-code… Kimi fixes the temperature, so Mocky does not send one.',
    'settings.textHintGroq':
      'Very fast inference of open models. Key at console.groq.com/keys. Models: openai/gpt-oss-120b, llama-3.3-70b-versatile…',
    'settings.textHintTogether':
      'Hundreds of open models. Key at api.together.ai. Model ids read “vendor/model”, e.g. openai/gpt-oss-120b.',
    'settings.textHintFireworks':
      'Open models hosted by Fireworks. Key at fireworks.ai. Model ids are written in full: accounts/fireworks/models/…',
    'settings.textHintCerebras':
      'Very fast inference on Cerebras hardware. Key at cloud.cerebras.ai. Models: gpt-oss-120b, qwen-3.8-27b…',
    'settings.textHintHuggingface':
      'One Hugging Face token (with the “Inference Providers” permission) opens models from several hosts. Token at huggingface.co/settings/tokens. Models: openai/gpt-oss-120b, with “:cheapest” or “:groq” as a suffix to pick the host.',
    'settings.textHintOpenaiCompatible':
      'Any other OpenAI-style endpoint: Qwen (DashScope), Cohere, LM Studio, vLLM… Paste the base URL its documentation gives, version included (e.g. …/compatible-mode/v1).',

    'settings.baseUrlRule':
      'Paste the base URL as its documentation gives it: Mocky adds /v1 only when it does not already end in a version (…/v1, …/v1beta/openai).',
    // ---- scroll-driven video ----
    'settings.videoTitle': 'Scroll-driven video',
    'settings.videoBlurb':
      'Muse can generate a clip for a screen’s hero. The clip is cut into frames server-side, and the screen scrubs through them at the speed of the scroll wheel. Two prerequisites: a provider below, and ffmpeg in the container.',
    'settings.videoProvider': 'Video provider',
    'settings.videoProviderOff': 'Off',
    'settings.videoModel': 'Model',
    'settings.videoModelHint': 'A fal id, e.g. fal-ai/ltx-video. Slower models produce better shots.',
    'settings.videoKey': 'API key',
    'settings.videoTimeout': 'Timeout (seconds)',
    'settings.videoTimeoutHint': 'A video often takes 1–3 minutes. 600 s leaves room.',
    'settings.framesTitle': 'How clips are cut',
    'settings.framesBlurb':
      'A video is stored as numbered frames. These settings also apply to clips you import, and change nothing about sequences already cut — the player’s “Re-cut” button does that, one clip at a time.',
    'settings.framesFps': 'Frames per second',
    'settings.framesFpsHint': '4 to 30. Higher is smoother to watch, and more disk.',
    'settings.framesWidth': 'Frame width',
    'settings.framesWidthHint': '320 to 1920 px on the long edge.',
    'settings.framesMax': 'Most frames',
    'settings.framesMaxHint': '10 to 600. This is what bounds the duration — see below.',
    'settings.videoAccessTitle': 'Video access',
    'settings.videoAccessBlurb':
      'Who may use a video in a screen, and which kind. A generated video costs per clip; a free stock video costs nothing. An account with neither sees no video option at all.',
    'settings.videoAccessGenerated': 'AI-generated videos',
    'settings.videoAccessGeneratedHelp': 'Paid, made by the video provider configured above.',
    'settings.videoAccessGeneratedList': 'Accounts allowed to generate',
    'settings.videoAccessStock': 'Free videos',
    'settings.videoAccessStockHelp': 'Pexels and Pixabay, plus the clips the account imports itself.',
    'settings.videoAccessStockList': 'Accounts allowed free videos',
    'settings.videoAccessEmpty': 'No account ticked: nobody has access.',
    'settings.videoAccessAllNote': 'All {total} accounts on this instance have access.',
    'settings.videoAccessNote':
      'An administrator is not allowed by default: tick your own account too when the list is restricted. An account with at least one of the two may import its own clips.',
    'settings.stockTitle': 'Pexels and Pixabay keys',
    'settings.stockBlurb':
      'Pexels and Pixabay offer free videos and photos anyone may reuse. Paste the free API key of one or both: search then appears in Media (Videos and Images tabs), and the composer can replace generated pictures with real photos. Without a key, nothing is shown.',
    'settings.generatedImagesTitle': 'AI-generated images',
    'settings.generatedImagesBlurb':
      'The pictures the three models above make: Muse’s reference, the screens’ pictures, Motion Ultra’s series, a film’s variants. Paid on every call. An account without access sees no image model and falls back on free photos.',
    'settings.generatedImagesAccess': 'Who may generate images',
    'settings.generatedImagesAccessHelp': 'The free plan closes them anyway, whatever the list says.',
    'settings.generatedImagesAccessList': 'Accounts allowed to generate images',
    'settings.generatedImagesNote':
      'An administrator has no access by right: tick your own account too if the list is restricted. A restricted list with no account ticked closes generation to everyone.',
    'settings.stockImagesTitle': 'Free stock photos',
    'settings.placesTitle': 'Neighbourhood plans (OpenStreetMap)',
    'settings.placesOn': 'On',
    'settings.placesOff': 'Off',
    'settings.placesBlurb': 'A page can show a real neighbourhood drawn in relief: buildings, streets, water and trees read off OpenStreetMap. For that, the server sends the address somebody typed to a geocoding service, then asks for the map of the place — two public services run by volunteers, which this instance does not control. That is why nothing leaves until you switch it on.',
    'settings.placesEnable': 'Allow neighbourhood plans on this instance',
    'settings.placesNominatim': 'Geocoding (Nominatim)',
    'settings.placesNominatimHint': 'Turns an address into a point. One question a second at most, answers kept for a day.',
    'settings.placesOverpass': 'Map (Overpass)',
    'settings.placesOverpassHint': 'Gives what stands round the point. Several addresses may be listed, separated by a space: the next one is tried when the first is busy. A neighbourhood already read is not asked for again within thirty days.',
    'settings.placesUrlRefused': 'Saved, but one address could not be used: the previous one is kept.',
    'settings.placesNote': 'Free, no key. The data is © OpenStreetMap contributors (ODbL licence): the credit is shown on every plan and cannot be removed. For heavy use, give the address of a server of your own.',
    'settings.stockImagesBlurb':
      'Instead of generating Muse’s and Motion Ultra’s pictures, the composer can fetch real photos from Pexels and Pixabay (the “Images: Free” choice). No cost, nothing generated; the photographer’s credit is kept.',
    'settings.stockImagesKeys': 'On, with the {names} keys stored under “Pexels and Pixabay keys”.',
    'settings.stockImagesNoKey':
      'No Pexels or Pixabay key is stored: paste one under “Pexels and Pixabay keys”, above. Without a key, this option appears nowhere.',
    'settings.stockImagesAccess': 'Who may use free photos',
    'settings.stockImagesAccessHelp': 'In the composer and in Media → Images.',
    'settings.stockImagesAccessList': 'Accounts allowed free photos',
    'settings.stockImagesNote':
      'An administrator has no access by right: tick your own account too if the list is restricted. A restricted list with no account ticked closes the option to everyone.',
    'settings.stockKey': '{name} API key',
    'settings.stockKeyWhere': 'Free: an account is all it takes.',
    'settings.stockGetKey': 'Get a free key',
    'settings.stockTest': 'Test',
    'settings.stockTesting': 'Testing…',
    'settings.stockTestOk': 'The key works ({count} videos found for “nature”).',
    'settings.stockRemove': 'Remove key',
    'settings.framesBudget':
      '{frames} frames at {fps} per second = {seconds} s of clip at most. Past that, the end is cut off.',
    'settings.videoRecheck': 'Re-check',
    'settings.videoStatusProviderOn': 'Provider ready — {model}',
    'settings.videoStatusProviderOff': 'No video provider: the box stays greyed out in Muse.',
    'settings.videoStatusFfmpegOn': 'ffmpeg available',
    'settings.videoStatusFfmpegOff': 'ffmpeg unavailable: {reason}',

    'settings.keyStored': 'key saved',
    'settings.clearKey': 'clear',
    'settings.clearKeyConfirm': 'Clear the saved key?',
    'settings.keyStoredPlaceholder': '•••••••• (saved)',
    'settings.tokenStoredPlaceholder': '•••••••• (saved)',
    'settings.noKeyStored': 'no key saved',
    'settings.noKeyStoredLocal': 'no key saved (not needed for a local model)',
    'settings.testShort': 'Test',
    'settings.adminModelsList': 'List models',
    'settings.adminModelsLoading': 'Loading…',
    'settings.adminModelsPick': 'Pick from {count} models…',
    'settings.adminModelsNone': 'This provider returned no text models.',
    'settings.testReply': '{model} answers: “{reply}”',
    'settings.imageModelWarnLead':
      '“{model}” looks like an image model. This field expects an',
    'settings.imageModelWarnLLM': 'LLM (text)',
    'settings.imageModelWarnExamples': '— e.g.',
    'settings.imageModelWarnWhere': 'Image models are set under',

    // ---- admin: image providers ----
    'settings.imagesSectionTitle': 'Images',
    'settings.imagesBlurb1': 'Muse generates',
    'settings.imagesBlurbStrong': 'three kinds of image',
    'settings.imagesBlurb2':
      ', and few models are good at all three, so you can pick one for each. Keys are stored on this server and are never sent back to the browser; if a service fails, Muse falls back to placeholders.',

    'settings.imgLabelPollinations': 'Pollinations — free, no key (default)',
    'settings.imgLabelFal': 'fal.ai — FLUX & co.',
    'settings.imgLabelOpenai': 'OpenAI / compatible — DALL·E, gpt-image',
    'settings.imgLabelCloudflare': 'Cloudflare Workers AI',
    'settings.imgLabelSdWebui': 'Automatic1111 / Forge — local (your GPU)',
    'settings.imgLabelNone': 'None — placeholders only',

    'settings.imgHintInherit':
      'The same model as for content images. Pick a different one if you want a more polished inspiration mockup without slowing down hero and product shots.',
    'settings.imgHintPollinations':
      'Nothing to configure. Limited to ~1 image / 15 s (requests are queued). A free token raises the limit.',
    'settings.imgHintFal':
      'A fal.ai key plus the model id, copied exactly from the model’s page (not all of them live under “fal-ai/”). Mocky goes through fal’s queue, so slow models work.',
    'settings.imgHintOpenai':
      'Any endpoint exposing POST {URL}/v1/images/generations (OpenAI, LiteLLM, a compatible gateway…).',
    'settings.imgHintCloudflare':
      'A generous free tier. Needs the account ID and an API token with the Workers AI permission.',
    'settings.imgHintSdWebui':
      'Your local instance (API enabled: --api). No key, no quota, nothing leaves your machine.',
    'settings.imgHintNone':
      'Image generation is off: Muse still works, and every image slot gets a placeholder drawn from the palette.',

    'settings.tokenOptional': 'Token (optional)',
    'settings.pollinationsTokenPlaceholder': 'Pollinations token — optional',
    'settings.falModelHint1':
      'Copy the exact id from the model’s page — not all of them live under',
    'settings.falModelHint2': '. E.g.',
    'settings.falModelHintFast': '(fast) or',
    'settings.falModelHintSlow': '(slow, ~2 min).',
    'settings.timeoutSeconds': 'Max wait (seconds)',
    'settings.timeoutHint': 'Raise it for a slow model (Seedream Pro ≈ 110 s).',
    'settings.falKeyPlaceholder': 'your fal.ai key',
    'settings.cfAccountId': 'Account ID',
    'settings.apiToken': 'API token',
    'settings.cfTokenPlaceholder': 'token with the Workers AI permission',
    'settings.instanceUrl': 'Instance URL',
    'settings.sdSteps': 'Steps',
    'settings.sdWebuiWarn':
      'This address is called by the Mocky server itself — only point it at an instance you trust.',
    'settings.testImage': 'Test (generates an image)',
    'settings.imgTestSkipped': 'provider “none” — placeholders',
    'settings.imgTestOk': 'image generated ({kb} KB)',

    'settings.imgProfileInspiration': 'Inspiration image',
    'settings.imgInsp1': 'The',
    'settings.imgInspRef': 'reference mockup',
    'settings.imgInsp2':
      'shown to the LLM to steer the art direction (Inspiration mode). Only one per screen, so a slower and pricier model is worth it — as long as it renders a convincing site or app layout.',
    'settings.imgInspFaint': 'Leave “None” to reuse the content model.',
    'settings.imgEmptyInspiration': 'None — reuse the content model',
    'settings.imgProfileContent': 'Content images',
    'settings.imgContent1': 'The pictures',
    'settings.imgContentEmbedded': 'embedded in the screen',
    'settings.imgContent2':
      ': hero, products, backgrounds (Content and Both modes). There can be several per screen — favour a model that is',
    'settings.imgContentFastCheap': 'fast and cheap',

    'settings.imgProfileEdit': 'Image editing',
    'settings.cutoutTitle': 'Background removal',
    'settings.cutoutBlurb': 'The model behind the pictures’ “Cut out” button. A model made for it keeps the subject’s own pixels and returns real transparency; an image generator redraws it.',
    'settings.cutoutNone': 'None — the image model does its best',
    'settings.cutoutRembg': 'rembg, on your server (free)',
    'settings.cutoutHintNone': 'The image-editing model, or the content one if it takes a picture, repaints the subject on a plain background that Mocky makes transparent.',
    'settings.cutoutHintFal': 'A fraction of a cent per picture. Licence terms depend on the model you choose.',
    'settings.cutoutHintRembg': 'Run “rembg s” on a machine Mocky can reach, and give its address.',
    'settings.cutoutKeyBorrowed': 'Using the fal key of an image profile.',
    'settings.cutoutTestOk': 'The model answers.',
    'settings.imgEdit1': 'Reworking an existing picture:',
    'settings.imgEditFromImage': 'an image goes in, a derivative comes out',
    'settings.imgEdit2':
      '. Not a stronger text-to-image model — a different endpoint, which most model ids do not have at all.',
    'settings.imgEditFaint':
      'Leave “None” and image editing stays off: nothing takes over, because a text-to-image model would derive nothing from your picture.',
    'settings.imgEmptyEdit': 'None — no image editing on this instance',
    'settings.imgHintEditOff':
      'Off. Unlike the inspiration image, this profile does not reuse the content model: a text-to-image model would ignore your picture and return one made from the prompt alone, presented as a derivative. Mocky would rather offer nothing.',
    'settings.imgEditRestriction':
      'Only providers that can accept an input image are listed. Pollinations is absent: its API takes a publicly reachable URL, and Mocky’s images are served by this server alone. On Cloudflare, name an “img2img” model — the one in the content profile only does text-to-image.',
    'settings.museSources.title': 'Inspiration sources',
    'settings.museSources.blurb':
      'The galleries Muse reads for inspiration before writing its art direction. For each request it picks the three whose tags best match what is asked; a page is read behind the same protection as any other address, and its robots.txt is respected.',
    'settings.museSources.shipped': 'List shipped with Mocky',
    'settings.museSources.custom': 'List changed on this instance',
    'settings.museSources.count': '{n} active out of {total}',
    'settings.museSources.enabled': 'Use {url}',
    'settings.museSources.remove': 'Remove {url}',
    'settings.museSources.tagsFor': 'Tags of {url}',
    'settings.museSources.noTags': 'no tags',
    'settings.museSources.empty': 'No sources: Muse will read only the addresses pasted into a request.',
    'settings.museSources.newUrl': 'Address of a new source',
    'settings.museSources.add': 'Add',
    'settings.museSources.tagsHint':
      'Click a source’s tags to choose when it is used. Only the tags Mocky can recognise in a request are offered.',
    'settings.museSources.reset': 'Back to the shipped list',
    'settings.museSources.saved': 'Saved.',
    'settings.museSources.check': 'Check reading',
    'settings.museSources.checkHint': 'Mocky visits each site as Muse would and says whether it could read it. No model is called.',
    'settings.museSources.checking': 'Visiting…',
    'settings.museSources.okRead': 'Read ({chars} characters)',
    'settings.museSources.okShot': 'Read, with a screenshot ({chars} characters)',
    'settings.museSources.okSeen': 'Read by screenshot only',
    'settings.museSources.notRead': 'Not read: {reason}',
    'settings.museSources.badUrl': 'This address is not valid.',
    'settings.museSources.duplicate': 'This address is already in the list.',
    'settings.textSource': 'Generation model',
    'settings.textSourceInstance': 'The instance’s model',
    'settings.choices.title': 'Models to choose from',
    'settings.choices.blurb':
      'Up to {max} models offered beside the generation model, each to the account types you tick (Free, Standard, Plus) and to the accounts you name. Each account picks its own in the composer or in Settings; it then writes their screens.',
    'settings.choices.one': 'Model {n}',
    'settings.choices.add': 'Add a model',
    'settings.choices.remove': 'Remove {name}',
    'settings.choices.full': '{max} models at most.',
    'settings.choices.label': 'Displayed name',
    'settings.choices.labelHint': 'What users see. Empty: the model’s id.',
    'settings.choices.note': 'Short comment',
    'settings.choices.noteHint': 'Shown beside the name, to help people choose: "Haiku 5.5 — Basic". Optional.',
    'settings.choices.notePlaceholder': 'Basic, Fast, Ultra…',
    'settings.profileLabelHint': 'The name accounts read in the model menu. Empty: "Default".',
    'settings.choices.plans': 'Offered to the account types',
    'settings.choices.plansHelp': 'Every account on the plans ticked may pick this model.',
    'settings.choices.plansFree':
      'Free is ticked: free accounts will be able to use this model, billed to the instance. Their daily limit and the spending limits still apply.',
    'settings.choices.modelDefault': 'Empty: the provider’s suggested model',
    'settings.choices.baseUrlHint': 'Empty: the provider’s usual address.',
    'settings.choices.keyBorrowed': 'Using the generation model’s key (same provider).',
    'settings.choices.keyNone': 'Empty: the generation model’s key is used when the provider is the same.',
    'settings.choices.keyCleared': 'The key will be cleared on save.',
    'settings.choices.saveFirst': 'Save first.',
    'settings.choices.access': 'Accounts beside them',
    'settings.choices.accessHelp': 'Beside the account types ticked above. Its calls are billed to the instance.',
    'settings.choices.accessList': 'Accounts allowed',
    'settings.choices.accessEmpty': 'No account beside them: only the account types ticked see it.',
    'settings.choices.accessAll': 'Every paying account may pick it ({total} accounts in all).',
    'settings.choices.accessFree': 'An account on the free plan sees this model only if "Free" is ticked above, whatever this list says.',
    'settings.textSourceOwn': 'My own provider and key',
    'settings.textSourceOwnDetail': 'Filled in below, kept in this browser.',
    'settings.textSourceOwnClosed': 'The administrator does not allow personal keys on this instance.',
    'settings.textSourceOwnNote':
      'Your generations go out with your key, which stays in this browser and is never stored on the server. The administrator sees that you use your own key, with the provider and model you chose — not the key. From an assistant (MCP), Mocky cannot use it: switch back to the instance’s model for that.',
    'settings.ownKeysAllow': 'Personal API keys',
    'settings.ownKeysAllowHelp':
      'Each account can choose, in its settings, its own provider and key over the instance’s model. Its calls are not billed to you and do not count against the free quota; you see the provider and model, never the key.',

    // ---- the page's menu (SettingsPanel), as Admin's ----
    'settings.nav.label': 'Settings sections',
    'settings.nav.model': 'Text model',
    'settings.nav.brand': 'My brands',
    'settings.nav.account': 'My account',
    'settings.nav.apps': 'Connected apps',
    'settings.nav.assistants': 'Connected assistants',
    'settings.nav.browser': 'This browser',
    'settings.nav.credits': 'Thanks',
    'settings.group.account': 'On your account',
    'settings.group.browser': 'In this browser',
    'settings.group.engine': 'The model that writes',
    'settings.blurb.model': 'Which model writes your screens, and with which key.',
    'settings.blurb.brand': 'The identities your projects can carry. Kept on your account, in every browser.',
    'settings.blurb.account': 'Your picture, your password and the linked accounts.',
    'settings.blurb.apps':
      'Where to send an export instead of downloading it, and where your assets come from. Connected once, found again in every browser you sign in from.',
    'settings.blurb.browser': 'What applies to this browser only: the language and the end-of-generation sound.',
    'settings.card.providerSummary': 'Provider, address, key and model. The key stays in this browser.',
    'settings.card.noModel': 'No model',
    'settings.card.pictureSet': 'Picture set',
    'settings.card.pictureNone': 'No picture',
    'settings.card.kosmySummary': 'Sign in to Mocky with your Kosmy Board account.',
    'settings.card.linked': 'Linked',
    'settings.card.notLinked': 'Not linked',
    'settings.card.sprixySummary': 'The game assets shared from Sprixy.',
    'settings.apps.exports': 'Calendy, folders and automations',
    'settings.apps.exportsSummary': 'Where "Send to an application" can send.',
    'settings.apps.count_one': '{n} connected',
    'settings.apps.count_other': '{n} connected',
    'settings.apps.countNone': 'None',
    'settings.apps.none': 'No application connected yet.',
    'settings.apps.where':
      'Kept on your account, not in this browser. The password or token stays on the server and is never sent back to a browser.',
  } as Record<string, string>,
}
