/**
 * Translations for the plans (server/plan.js) — Free, Standard, Plus: the
 * account's own card in Settings and its badge on the home page, the free
 * plan's welcome, the administrator's switches and spending limits in Admin →
 * Access and plans, and the third profile of Admin → Text model.
 *
 * Its own area so the plans' words can change without touching the settings
 * file the provider forms live in. Same rules as every area: identical key
 * sets, keys under `plan.`.
 */
export const plan = {
  fr: {
    'plan.label': 'Forfait',
    'plan.free': 'Gratuit',
    'plan.standard': 'Standard',
    'plan.plus': 'Plus',

    // The home page and the top bar: the account's plan, always in sight
    'plan.badge': 'Forfait {plan}',
    'plan.badgeTitle.free':
      'Compte gratuit : le modèle gratuit de l’instance et les banques d’images libres. Un administrateur peut passer votre compte à un forfait payant.',
    'plan.badgeTitle.standard': 'Compte Standard : les modèles et les générateurs de l’instance ouverts à ce forfait.',
    'plan.badgeTitle.plus': 'Compte Plus : tous les modèles et générateurs que l’instance propose.',
    'plan.homeLine.free': 'Vous êtes sur un compte gratuit.',
    'plan.homeLine.standard': 'Vous êtes sur un compte Standard.',
    'plan.homeLine.plus': 'Vous êtes sur un compte Plus.',

    // The free plan's welcome, shown once to a free account
    'plan.welcome.title': 'Bienvenue — vous êtes sur un compte gratuit',
    'plan.welcome.lead':
      'Vous pouvez créer autant de projets que vous voulez. Voici ce qui change par rapport à un compte payant :',
    'plan.welcome.slow':
      'Des ralentissements sont possibles. Vos générations passent par un modèle gratuit, partagé avec d’autres personnes : selon l’affluence chez le fournisseur, une réponse peut mettre plus de temps à arriver, ou demander un second essai.',
    'plan.welcome.limit': 'Vous disposez de {limit} générations par jour. Le compteur repart à minuit.',
    'plan.welcome.limitNone': 'Le nombre de générations par jour n’est pas limité.',
    'plan.welcome.pictures':
      'Les images et les vidéos viennent des banques libres (Pexels, Pixabay). Celles générées par IA sont réservées aux forfaits payants.',
    'plan.welcome.upgrade': 'Un administrateur peut passer votre compte au forfait Standard ou Plus.',
    'plan.welcome.ok': 'J’ai compris',

    // Settings — the account's own card
    'plan.cardTitle': 'Forfait gratuit',
    'plan.cardTitlePaid': 'Forfait {plan}',
    'plan.cardBodyPaid': 'Vos générations passent par les modèles et les générateurs que l’instance ouvre à ce forfait.',
    'plan.spendUsage.day': 'Dépense : {spent} $ sur {limit} $ aujourd’hui.',
    'plan.spendUsage.week': 'Dépense : {spent} $ sur {limit} $ cette semaine.',
    'plan.spendUsage.month': 'Dépense : {spent} $ sur {limit} $ ce mois-ci.',
    'plan.cardBody':
      'Vos générations passent par un modèle gratuit, et vos images et vidéos viennent des banques libres (Pexels, Pixabay). Les images et vidéos générées par IA ne sont pas disponibles avec ce forfait.',
    'plan.model': 'Modèle : {model}',
    'plan.ownKey':
      'Cette instance n’a pas de modèle gratuit : renseignez votre propre fournisseur ci-dessous. Il est utilisé avec votre clé, sans plafond.',
    'plan.usage': '{used} sur {limit} générations aujourd’hui — le compteur repart à minuit.',
    'plan.unlimited': 'Générations illimitées.',
    'plan.askAdmin': 'Un administrateur peut passer votre compte au forfait Standard ou Plus.',

    // Admin → Accounts
    'plan.adminHeading': 'Forfait gratuit',
    'plan.adminBlurb':
      'Un compte gratuit ne coûte rien à l’instance : son texte passe par le modèle gratuit (Modèles de texte → ③), ses images et vidéos viennent des banques libres, et les générateurs payants lui sont fermés. Standard et Plus sont les deux forfaits payants : ils se distinguent par les modèles que vous leur proposez (Modèles de texte → Modèles au choix) et par leurs limites de dépense (ci-dessous). Un administrateur est au forfait Plus, sauf pour en tester un autre.',
    'plan.newAccounts': 'Forfait des nouveaux comptes',
    'plan.newAccountsHelp':
      'Pour les comptes Dashy et Kosmy Board et, par défaut, les comptes créés ici. Une inscription publique est toujours un compte gratuit. Les comptes existants ne changent pas : ceux qui étaient « Standard » avant l’arrivée du forfait Plus sont maintenant Plus.',
    'plan.dailyLimit': 'Générations par jour, par compte gratuit',
    'plan.dailyLimitHelp':
      '0 = illimité. Un nouvel écran, une modification, un polissage ou une correction d’accessibilité comptent chacun pour une. Remise à zéro à minuit, heure du serveur.',
    'plan.save': 'Enregistrer',
    'plan.saved': 'Forfait gratuit enregistré.',

    // Admin → Access and plans: spending limits
    'plan.spendHeading': 'Limites de dépense',
    'plan.spendBlurb':
      'Ce qu’un compte peut coûter à l’instance, par jour, par semaine et par mois, en dollars — l’unité de la page Dépenses, sur laquelle ces limites sont comptées. Une fois une limite atteinte, tout ce qui est facturé à l’instance est refusé à ce compte jusqu’à la période suivante : modèles de texte, images et vidéos générées.',
    'plan.spendHelp':
      'Case vide ou 0 : pas de limite. La semaine commence le lundi, le mois le 1er, à l’heure du serveur. Un appel sur un modèle sans prix (page Dépenses) compte pour zéro ; une clé personnelle n’est jamais comptée. Un compte peut avoir ses propres limites : Comptes → Gérer.',
    'plan.spend.day': 'Par jour',
    'plan.spend.week': 'Par semaine',
    'plan.spend.month': 'Par mois',
    'plan.spendNone': 'Sans limite',
    'plan.spendCell': 'Forfait {plan}, {period}, en dollars',
    'plan.spendSaved': 'Limites de dépense enregistrées.',
    'plan.spendUserTitle': 'Limites de dépense de ce compte',
    'plan.spendUserHelp':
      'En dollars. Une case vide suit le forfait du compte ; 0 retire la limite pour ce compte seulement.',
    'plan.spendFollows': 'Forfait : {amount} $',
    'plan.spendFollowsNone': 'Forfait : sans limite',
    'plan.spendUserSaved': 'Limites de {name} enregistrées.',
    'plan.spendOwnBadge': 'Limites propres',
    'plan.noModel':
      'Aucun modèle gratuit n’est configuré : les comptes gratuits utilisent leur propre clé (Réglages) et le plafond ne s’applique pas. Ils n’atteignent jamais le modèle payant.',
    'plan.changed': '{name} est maintenant au forfait {plan}.',
    'plan.testHeading': 'Tester avec mon compte',
    'plan.testBlurb':
      'Votre compte se comporte comme un compte de ce forfait : mêmes modèles, mêmes limites — et, en Gratuit, même plafond du jour, images libres et générateurs payants fermés. Vous gardez l’administration, et c’est ici que vous revenez au forfait Plus.',
    'plan.testLabel': 'Mon compte se comporte comme',
    'plan.testOn':
      'Test en cours : votre compte suit les règles d’un compte {plan}. Revenez au forfait Plus une fois le test fini.',
    'plan.testSaved': 'Votre compte suit maintenant le forfait {plan}.',
    'plan.testBadge': 'Test gratuit',
    'plan.testBadgeOf': 'Test : {plan}',
    'plan.testBadgeTitle':
      'Votre compte administrateur se comporte comme un compte d’un autre forfait. Revenez au forfait Plus dans Admin → Accès et forfaits.',

    // Admin → Text model, third profile
    'plan.textProfile': '③ Forfait gratuit',
    'plan.textProfileBlurb1': 'Écrit les écrans',
    'plan.textProfileBlurbAnd': 'et',
    'plan.textProfileBlurb2':
      'le Design Dossier des comptes au forfait gratuit. Choisissez un modèle qui ne coûte rien : un modèle « :free » d’OpenRouter avec une clé sans crédit, une clé Groq, Gemini ou Cerebras sans moyen de paiement, ou un modèle qui tourne sur ce serveur (Ollama, LM Studio).',
    'plan.textProfileNoFallback': 'Laissé vide, il n’emprunte jamais le modèle de génération.',
    'plan.textEmpty': 'Aucun — les comptes gratuits utilisent leur propre clé',
    'plan.ownChosen': 'Vous utilisez votre propre fournisseur et votre clé : sans plafond.',
  },
  en: {
    'plan.label': 'Plan',
    'plan.free': 'Free',
    'plan.standard': 'Standard',
    'plan.plus': 'Plus',

    'plan.badge': '{plan} plan',
    'plan.badgeTitle.free':
      'Free account: the instance’s free model and the free picture libraries. An administrator can move your account to a paid plan.',
    'plan.badgeTitle.standard': 'Standard account: the instance’s models and generators open to this plan.',
    'plan.badgeTitle.plus': 'Plus account: every model and generator the instance offers.',
    'plan.homeLine.free': 'You are on a free account.',
    'plan.homeLine.standard': 'You are on a Standard account.',
    'plan.homeLine.plus': 'You are on a Plus account.',

    'plan.welcome.title': 'Welcome — you are on a free account',
    'plan.welcome.lead': 'You can make as many projects as you like. Here is what differs from a paid account:',
    'plan.welcome.slow':
      'Things may be slow at times. Your generations go through a free model, shared with other people: depending on how busy the provider is, an answer can take longer to arrive, or need a second try.',
    'plan.welcome.limit': 'You have {limit} generations a day. The count starts over at midnight.',
    'plan.welcome.limitNone': 'The number of generations a day is not limited.',
    'plan.welcome.pictures':
      'Pictures and footage come from the free libraries (Pexels, Pixabay). AI-generated ones are for the paid plans.',
    'plan.welcome.upgrade': 'An administrator can move your account to the Standard or Plus plan.',
    'plan.welcome.ok': 'Got it',

    'plan.cardTitle': 'Free plan',
    'plan.cardTitlePaid': '{plan} plan',
    'plan.cardBodyPaid': 'Your generations go through the models and generators the instance opens to this plan.',
    'plan.spendUsage.day': 'Spending: ${spent} of ${limit} today.',
    'plan.spendUsage.week': 'Spending: ${spent} of ${limit} this week.',
    'plan.spendUsage.month': 'Spending: ${spent} of ${limit} this month.',
    'plan.cardBody':
      'Your generations go through a free model, and your pictures and footage come from the free libraries (Pexels, Pixabay). AI-generated images and videos are not available on this plan.',
    'plan.model': 'Model: {model}',
    'plan.ownKey':
      'This instance has no free model: fill in your own provider below. It is used with your key, with no daily limit.',
    'plan.usage': '{used} of {limit} generations today — the count starts over at midnight.',
    'plan.unlimited': 'Unlimited generations.',
    'plan.askAdmin': 'An administrator can move your account to the Standard or Plus plan.',

    'plan.adminHeading': 'Free plan',
    'plan.adminBlurb':
      'A free account costs the instance nothing: its text goes to the free model (Text model → ③), its pictures and footage come from the free libraries, and the paid generators are closed to it. Standard and Plus are the two paid plans: they differ by the models you offer each (Text models → Models to choose from) and by their spending limits (below). An administrator is on Plus, except to test another plan.',
    'plan.newAccounts': 'Plan for new accounts',
    'plan.newAccountsHelp':
      'For Dashy and Kosmy Board accounts and, by default, accounts created here. A public sign-up is always a free account. Existing accounts do not change: those that were "Standard" before Plus existed are now Plus.',
    'plan.dailyLimit': 'Generations a day, per free account',
    'plan.dailyLimitHelp':
      '0 = unlimited. A new screen, an edit, a polish or an accessibility fix each count as one. Resets at midnight, server time.',
    'plan.save': 'Save',
    'plan.saved': 'Free plan saved.',

    'plan.spendHeading': 'Spending limits',
    'plan.spendBlurb':
      'What an account may cost the instance a day, a week and a month, in dollars — the unit of the Spending page, on which these limits are counted. Once a limit is reached, everything billed to the instance is refused to that account until the next period: text models, generated pictures and clips.',
    'plan.spendHelp':
      'Empty or 0: no limit. The week starts on Monday, the month on the 1st, server time. A call on a model with no price (Spending page) counts for nothing; a personal key is never counted. An account can have limits of its own: Accounts → Manage.',
    'plan.spend.day': 'A day',
    'plan.spend.week': 'A week',
    'plan.spend.month': 'A month',
    'plan.spendNone': 'No limit',
    'plan.spendCell': '{plan} plan, {period}, in dollars',
    'plan.spendSaved': 'Spending limits saved.',
    'plan.spendUserTitle': 'This account’s spending limits',
    'plan.spendUserHelp': 'In dollars. An empty field follows the account’s plan; 0 removes the limit for this account only.',
    'plan.spendFollows': 'Plan: ${amount}',
    'plan.spendFollowsNone': 'Plan: no limit',
    'plan.spendUserSaved': 'Limits of {name} saved.',
    'plan.spendOwnBadge': 'Own limits',
    'plan.noModel':
      'No free model is configured: free accounts use their own key (Settings) and the limit does not apply. They never reach the paid model.',
    'plan.changed': '{name} is now on the {plan} plan.',
    'plan.testHeading': 'Test with my account',
    'plan.testBlurb':
      'Your account behaves like an account on this plan: same models, same limits — and, on Free, same daily limit, free pictures and paid generators closed. You keep administration, and this is where you come back to Plus.',
    'plan.testLabel': 'My account behaves as',
    'plan.testOn':
      'Test running: your account follows the rules of a {plan} account. Come back to Plus when you are done.',
    'plan.testSaved': 'Your account now follows the {plan} plan.',
    'plan.testBadge': 'Testing free',
    'plan.testBadgeOf': 'Testing: {plan}',
    'plan.testBadgeTitle':
      'Your administrator account behaves like an account on another plan. Come back to Plus in Admin → Access and plans.',

    'plan.textProfile': '③ Free plan',
    'plan.textProfileBlurb1': 'Writes the screens',
    'plan.textProfileBlurbAnd': 'and',
    'plan.textProfileBlurb2':
      'the Design Dossier of accounts on the free plan. Pick a model that costs nothing: an OpenRouter ":free" model with a key that holds no credit, a Groq, Gemini or Cerebras key with no payment method, or a model running on this server (Ollama, LM Studio).',
    'plan.textProfileNoFallback': 'Left empty, it never borrows the generation model.',
    'plan.textEmpty': 'None — free accounts use their own key',
    'plan.ownChosen': 'You use your own provider and key: no limit.',
  },
}
