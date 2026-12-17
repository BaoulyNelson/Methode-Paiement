export type ActorId =
  | 'cardholder'
  | 'merchant'
  | 'gateway'
  | 'network'
  | 'issuer'
  | 'acquirer';

export type NetworkBrand = 'Visa' | 'Mastercard';

export type ScenarioId =
  | 'approved'
  | 'insufficient_funds'
  | 'expired_card'
  | 'three_ds_failed'
  | 'connection_dropped';

export interface PaymentActor {
  id: ActorId;
  order: number;
  name: string;
  englishName: string;
  shortRole: string;
  description: string;
  imageUrl: string;
  receives: string;
  verifies: string;
  sends: string;
  posLink: string;
}

export interface FlowStep {
  step: number;
  title: string;
  from: ActorId;
  to: ActorId;
  description: string;
  statusLabel: string;
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  timing: string;
  payloadTitle: string;
  payload: Record<string, string | number | boolean | undefined>;
  financialStage?: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  label: string;
  shortResult: string;
  outcomeTone: 'success' | 'warning' | 'danger';
  summary: string;
  merchantAction: string;
  httpHint: string;
  steps: (network: NetworkBrand, amount: number) => FlowStep[];
}

export interface FinancialStage {
  id: 'auth3ds' | 'authorization' | 'clearing' | 'settlement';
  number: string;
  title: string;
  englishTitle: string;
  timing: string;
  summary: string;
  keyDistinction: string;
  involvedActors: string;
  posState: string;
}

export interface FailureRow {
  scenarioId: ScenarioId;
  situation: string;
  response: string;
  tone: 'success' | 'warning' | 'danger';
  recommendedAction: string;
  canRetryImmediately: string;
}

export interface PosLayer {
  id: 'frontend' | 'backend' | 'provider' | 'network' | 'banks';
  order: number;
  title: string;
  subtitle: string;
  details: string;
  examples: string;
}

export interface PosModule {
  id: string;
  name: string;
  role: string;
  layer: PosLayer['id'];
  detail: string;
  keyField: string;
}

export interface SecurityRule {
  id: string;
  text: string;
  why: string;
}

export const PAYMENT_ACTORS: PaymentActor[] = [
  {
    id: 'cardholder',
    order: 1,
    name: 'Le client',
    englishName: 'Cardholder',
    shortRole: 'Initie la commande et valide son paiement.',
    description:
      'La personne qui commande un produit (par exemple un ordinateur à 500 USD) et utilise sa carte bancaire Visa ou Mastercard.',
    imageUrl: '/src/assets/images/actor_cardholder_1797393655750.jpg',
    receives: 'Récapitulatif de commande et éventuelle demande 3D Secure.',
    verifies: 'Montant final, devise, nom du commerçant et authentification.',
    sends: 'Choix de la carte et saisie sécurisée via le formulaire du prestataire.',
    posLink: 'Interface Checkout (React + TypeScript) côté client.',
  },
  {
    id: 'merchant',
    order: 2,
    name: 'Le commerçant',
    englishName: 'Merchant',
    shortRole: 'Vend le produit ou le service en ligne.',
    description:
      'Le site ou le logiciel POS Enterprise qui enregistre le panier, crée la demande de paiement et confirme la commande uniquement après vérification.',
    imageUrl: '/src/assets/images/actor_merchant_1797393655612.jpg',
    receives: 'Validation du panier puis notification finale du statut réel.',
    verifies: 'Stock, montant de la commande et signature des webhooks serveur.',
    sends: 'Création du Payment Intent vers la passerelle sécurisée.',
    posLink: 'Application POS Enterprise et Backend Django REST.',
  },
  {
    id: 'gateway',
    order: 3,
    name: 'La passerelle de paiement',
    englishName: 'Payment Gateway',
    shortRole: 'Sécurise et transmet les informations de carte.',
    description:
      'Elle chiffre les données bancaires, tokenise la carte pour éviter tout stockage chez le commerçant et transmet la demande au système de paiement.',
    imageUrl: '/src/assets/images/actor_gateway_1797393655761.jpg',
    receives: 'Données de carte saisies dans un composant sécurisé chiffré.',
    verifies: 'Format de la carte, clé d’idempotence et signaux anti-fraude initiaux.',
    sends: 'Requête chiffrée vers le processeur et le réseau Visa / Mastercard.',
    posLink: 'Couche adaptateur Payment Gateway (sans jamais exposer le PAN/CVV).',
  },
  {
    id: 'network',
    order: 4,
    name: 'Le réseau de cartes',
    englishName: 'Card Network',
    shortRole: 'Achemine la demande entre les banques.',
    description:
      'Visa ou Mastercard sert de routeur mondial ultra-rapide qui transmet les demandes d’autorisation et de règlement entre institutions financières.',
    imageUrl: '/src/assets/images/actor_network_1797393655821.jpg',
    receives: 'Demande d’autorisation identifiée par le préfixe de la carte (BIN).',
    verifies: 'Conformité aux règles du réseau et routage vers la bonne banque.',
    sends: 'Demande à la banque émettrice puis réponse dans le sens inverse.',
    posLink: 'Transparence réseau : le module gère Visa, Mastercard et autres cartes.',
  },
  {
    id: 'issuer',
    order: 5,
    name: 'La banque émettrice',
    englishName: 'Issuer',
    shortRole: 'Décide d’autoriser ou de refuser le paiement.',
    description:
      'C’est la banque qui a fourni la carte au client. Elle vérifie la validité de la carte, le solde disponible et les indicateurs de risque.',
    imageUrl: '/src/assets/images/actor_issuer_bank_1797393656156.jpg',
    receives: 'Demande d’autorisation routée par Visa ou Mastercard.',
    verifies: 'Validité, expiration, fonds disponibles, plafonds et score de risque.',
    sends: 'Réponse officielle : paiement autorisé (code) ou refusé (motif).',
    posLink: 'Source de la décision finale retournée via le prestataire.',
  },
  {
    id: 'acquirer',
    order: 6,
    name: 'La banque acquéreuse',
    englishName: 'Acquirer',
    shortRole: 'Permet au commerçant d’encaisser les fonds.',
    description:
      'Elle autorise techniquement le commerçant à accepter les paiements par carte et reçoit les fonds nets destinés au compte du commerçant.',
    imageUrl: '/src/assets/images/actor_acquirer_bank_1797393656825.jpg',
    receives: 'Transactions compensées et fonds transférés lors du règlement.',
    verifies: 'Rapprochement bancaire, frais applicables et éventuels remboursements.',
    sends: 'Versement net au commerçant (ex. 485,00 USD pour 500,00 USD).',
    posLink: 'Suivi dans les modules Reconciliation et Transaction Fees.',
  },
];

const buildIdempotencyKey = (network: NetworkBrand, amount: number, scenario: ScenarioId) =>
  `idem_${network.toLowerCase().slice(0, 4)}_${amount}_${scenario.slice(0, 6)}`;

const formatAmountPayload = (amount: number) => `${amount.toFixed(2)} USD`;

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'approved',
    label: 'Paiement autorisé',
    shortResult: 'Commande confirmée',
    outcomeTone: 'success',
    summary:
      'Toutes les vérifications réussissent : la banque émettrice autorise la transaction, le commerçant confirme la commande puis le règlement financier s’effectue.',
    merchantAction: 'Confirmer la commande, envoyer le reçu et suivre le règlement net.',
    httpHint: '200 OK · succeeded',
    steps: (network, amount) => {
      const fee = Math.round(amount * 0.03 * 100) / 100;
      const net = Math.round((amount - fee) * 100) / 100;
      const idem = buildIdempotencyKey(network, amount, 'approved');
      return [
        {
          step: 1,
          title: 'Le client valide son panier',
          from: 'cardholder',
          to: 'merchant',
          description: `Le client achète un ordinateur à ${formatAmountPayload(amount)} et sélectionne ${network} comme mode de paiement.`,
          statusLabel: 'Panier validé',
          statusTone: 'info',
          timing: 'T + 0,0 s',
          financialStage: 'Initiation',
          payloadTitle: 'Commande créée dans POS Enterprise',
          payload: {
            order_id: 'ORD-2026-0841',
            item: 'Ordinateur portable',
            amount_usd: amount.toFixed(2),
            payment_method: network,
            status: 'pending_payment',
          },
        },
        {
          step: 2,
          title: 'Le site transmet la demande',
          from: 'merchant',
          to: 'gateway',
          description:
            'La passerelle de paiement sécurise et chiffre les informations (sans stocker le numéro complet ni le CVV sur le serveur du commerçant).',
          statusLabel: 'Chiffrement actif',
          statusTone: 'info',
          timing: 'T + 0,4 s',
          financialStage: 'Authentification (3D Secure)',
          payloadTitle: 'Payment Intent transmis (tokenisé)',
          payload: {
            intent_id: 'pi_pos_91f2a7',
            idempotency_key: idem,
            card_token: `tok_${network.toLowerCase()}_****4242`,
            raw_pan_stored: false,
            three_ds: 'authenticated',
          },
        },
        {
          step: 3,
          title: `Le réseau ${network} intervient`,
          from: 'gateway',
          to: 'network',
          description: `La passerelle transmet la demande au réseau ${network}, qui identifie la banque émettrice grâce au BIN de la carte.`,
          statusLabel: `Routage ${network}`,
          statusTone: 'info',
          timing: 'T + 0,9 s',
          financialStage: 'Autorisation',
          payloadTitle: `Message routé via ${network}`,
          payload: {
            network,
            bin_routing: network === 'Visa' ? '424242 → Issuer US' : '541275 → Issuer INTL',
            amount: amount.toFixed(2),
            currency: 'USD',
          },
        },
        {
          step: 4,
          title: 'La banque vérifie le paiement',
          from: 'network',
          to: 'issuer',
          description:
            'La banque émettrice contrôle la validité de la carte, l’expiration, les fonds disponibles et les indicateurs de risque ou de fraude.',
          statusLabel: 'Contrôle bancaire',
          statusTone: 'info',
          timing: 'T + 1,4 s',
          financialStage: 'Autorisation',
          payloadTitle: 'Vérifications internes de l’émetteur',
          payload: {
            card_valid: true,
            card_expired: false,
            sufficient_funds: true,
            risk_score: 'low',
          },
        },
        {
          step: 5,
          title: 'La banque répond favorablement',
          from: 'issuer',
          to: 'network',
          description:
            'La banque émettrice retourne un code d’autorisation. Attention : à cet instant, les fonds ne sont pas encore versés sur le compte du commerçant.',
          statusLabel: 'Autorisé',
          statusTone: 'success',
          timing: 'T + 1,9 s',
          financialStage: 'Autorisation',
          payloadTitle: 'Réponse de la banque émettrice',
          payload: {
            decision: 'authorized',
            auth_code: 'AUTH-88421',
            hold_amount_usd: amount.toFixed(2),
            settled: false,
          },
        },
        {
          step: 6,
          title: 'Le commerçant reçoit la réponse',
          from: 'gateway',
          to: 'merchant',
          description:
            'La passerelle notifie POS Enterprise (réponse synchrone + webhook vérifié côté serveur). La commande peut alors être confirmée.',
          statusLabel: 'Commande confirmée',
          statusTone: 'success',
          timing: 'T + 2,3 s',
          financialStage: 'Confirmation',
          payloadTitle: 'Webhook signé reçu par Django REST',
          payload: {
            event: 'payment_intent.succeeded',
            signature_verified: true,
            order_status: 'confirmed',
            audit_logged: true,
          },
        },
        {
          step: 7,
          title: 'Le règlement financier intervient',
          from: 'issuer',
          to: 'acquirer',
          description: `Les banques effectuent la compensation puis le transfert réel des fonds. Exemple illustratif : ${fee.toFixed(2)} USD de frais et ${net.toFixed(2)} USD versés net.`,
          statusLabel: 'Fonds réglés',
          statusTone: 'success',
          timing: 'J + 1 à J + 3',
          financialStage: 'Compensation & Règlement',
          payloadTitle: 'Rapprochement bancaire (Settlement)',
          payload: {
            gross_amount_usd: amount.toFixed(2),
            fees_hypothetical_usd: fee.toFixed(2),
            net_payout_usd: net.toFixed(2),
            reconciled: true,
          },
        },
      ];
    },
  },
  {
    id: 'insufficient_funds',
    label: 'Fonds insuffisants',
    shortResult: 'Paiement refusé',
    outcomeTone: 'danger',
    summary:
      'La banque émettrice constate que le solde ou le plafond disponible ne couvre pas le montant demandé et refuse l’autorisation.',
    merchantAction: 'Ne pas confirmer la commande. Proposer un autre moyen de paiement.',
    httpHint: '402 · insufficient_funds',
    steps: (network, amount) => [
      {
        step: 1,
        title: 'Le client valide son panier',
        from: 'cardholder',
        to: 'merchant',
        description: `Commande de ${formatAmountPayload(amount)} initiée avec une carte ${network}.`,
        statusLabel: 'Panier validé',
        statusTone: 'info',
        timing: 'T + 0,0 s',
        payloadTitle: 'Demande initiale',
        payload: { order_id: 'ORD-2026-0842', amount_usd: amount.toFixed(2), network },
      },
      {
        step: 2,
        title: 'Transmission chiffrée',
        from: 'merchant',
        to: 'gateway',
        description: 'La passerelle sécurise la transaction avec une clé d’idempotence unique.',
        statusLabel: 'Chiffrement actif',
        statusTone: 'info',
        timing: 'T + 0,4 s',
        payloadTitle: 'Payment Intent',
        payload: {
          idempotency_key: buildIdempotencyKey(network, amount, 'insufficient_funds'),
          card_token: `tok_${network.toLowerCase()}_****1098`,
        },
      },
      {
        step: 3,
        title: `Routage via ${network}`,
        from: 'gateway',
        to: 'network',
        description: `${network} transfère la demande vers la banque qui a émis la carte.`,
        statusLabel: `Routage ${network}`,
        statusTone: 'info',
        timing: 'T + 0,9 s',
        payloadTitle: 'Transit réseau',
        payload: { network, amount_usd: amount.toFixed(2) },
      },
      {
        step: 4,
        title: 'Vérification du solde',
        from: 'network',
        to: 'issuer',
        description: 'La banque émettrice vérifie les fonds disponibles et détecte un solde insuffisant.',
        statusLabel: 'Solde insuffisant',
        statusTone: 'danger',
        timing: 'T + 1,4 s',
        payloadTitle: 'Contrôle émetteur',
        payload: { card_valid: true, sufficient_funds: false, decline_code: 'insufficient_funds' },
      },
      {
        step: 5,
        title: 'Refus retourné',
        from: 'issuer',
        to: 'merchant',
        description:
          'Le refus remonte vers la passerelle puis vers POS Enterprise. La commande reste non payée.',
        statusLabel: 'Paiement refusé',
        statusTone: 'danger',
        timing: 'T + 1,9 s',
        payloadTitle: 'Webhook reçu par Django REST',
        payload: {
          event: 'payment_intent.payment_failed',
          reason: 'insufficient_funds',
          order_status: 'payment_failed',
        },
      },
    ],
  },
  {
    id: 'expired_card',
    label: 'Carte expirée',
    shortResult: 'Paiement refusé',
    outcomeTone: 'danger',
    summary:
      'La date d’expiration de la carte est dépassée. La demande est rejetée avant tout blocage de fonds.',
    merchantAction: 'Inviter le client à saisir une carte valide à jour.',
    httpHint: '402 · expired_card',
    steps: (network, amount) => [
      {
        step: 1,
        title: 'Le client valide son panier',
        from: 'cardholder',
        to: 'merchant',
        description: `Tentative d’achat de ${formatAmountPayload(amount)} avec une carte ${network}.`,
        statusLabel: 'Panier validé',
        statusTone: 'info',
        timing: 'T + 0,0 s',
        payloadTitle: 'Commande initiée',
        payload: { order_id: 'ORD-2026-0843', amount_usd: amount.toFixed(2), network },
      },
      {
        step: 2,
        title: 'Contrôle de la passerelle',
        from: 'merchant',
        to: 'gateway',
        description: 'La passerelle chiffre et contrôle la date d’expiration de la carte.',
        statusLabel: 'Expiration détectée',
        statusTone: 'warning',
        timing: 'T + 0,4 s',
        payloadTitle: 'Validation initiale',
        payload: { card_token: `tok_${network.toLowerCase()}_****7731`, card_expired: true },
      },
      {
        step: 3,
        title: 'Refus transmis au commerçant',
        from: 'gateway',
        to: 'merchant',
        description:
          'Le paiement est refusé immédiatement. Aucune demande de fonds n’aboutit chez la banque acquéreuse.',
        statusLabel: 'Paiement refusé',
        statusTone: 'danger',
        timing: 'T + 0,8 s',
        payloadTitle: 'Réponse de refus',
        payload: {
          status: 'declined',
          decline_code: 'expired_card',
          order_status: 'awaiting_valid_card',
        },
      },
    ],
  },
  {
    id: 'three_ds_failed',
    label: 'Échec 3D Secure',
    shortResult: 'Paiement interrompu',
    outcomeTone: 'danger',
    summary:
      'Le client ne valide pas la vérification d’identité (code OTP erroné ou notification bancaire annulée).',
    merchantAction: 'Garder la commande en attente et permettre une nouvelle authentification.',
    httpHint: '402 · authentication_failed',
    steps: (network, amount) => [
      {
        step: 1,
        title: 'Le client valide son panier',
        from: 'cardholder',
        to: 'merchant',
        description: `Commande de ${formatAmountPayload(amount)} soumise via ${network}.`,
        statusLabel: 'Panier validé',
        statusTone: 'info',
        timing: 'T + 0,0 s',
        payloadTitle: 'Commande créée',
        payload: { order_id: 'ORD-2026-0844', amount_usd: amount.toFixed(2), network },
      },
      {
        step: 2,
        title: 'Demande d’authentification 3D Secure',
        from: 'gateway',
        to: 'cardholder',
        description:
          'La banque exige une confirmation d’identité forte (code SMS ou validation dans l’application bancaire).',
        statusLabel: 'Action client requise',
        statusTone: 'warning',
        timing: 'T + 0,6 s',
        financialStage: 'Authentification (3D Secure)',
        payloadTitle: 'Challenge 3DS',
        payload: { three_ds_status: 'challenge_required', method: 'app_push_or_otp' },
      },
      {
        step: 3,
        title: 'Vérification échouée',
        from: 'cardholder',
        to: 'issuer',
        description: 'La confirmation est annulée ou le code saisi est incorrect.',
        statusLabel: 'Authentification échouée',
        statusTone: 'danger',
        timing: 'T + 14,2 s',
        financialStage: 'Authentification (3D Secure)',
        payloadTitle: 'Résultat 3DS',
        payload: { three_ds_status: 'failed', reason: 'user_cancelled_or_invalid_code' },
      },
      {
        step: 4,
        title: 'Transaction interrompue',
        from: 'gateway',
        to: 'merchant',
        description:
          'La passerelle stoppe le paiement avant l’étape d’autorisation bancaire et informe POS Enterprise.',
        statusLabel: 'Paiement interrompu',
        statusTone: 'danger',
        timing: 'T + 14,6 s',
        payloadTitle: 'Statut final',
        payload: { status: 'canceled', order_status: 'pending_retry' },
      },
    ],
  },
  {
    id: 'connection_dropped',
    label: 'Connexion interrompue',
    shortResult: 'Statut à vérifier',
    outcomeTone: 'warning',
    summary:
      'La connexion coupe après l’envoi de la demande. Le paiement a peut-être déjà été autorisé par la banque : il faut vérifier son statut réel.',
    merchantAction:
      'Ne jamais considérer immédiatement le paiement comme échoué. Interroger le prestataire avec la clé d’idempotence.',
    httpHint: 'Timeout · status_unknown',
    steps: (network, amount) => [
      {
        step: 1,
        title: 'Demande envoyée à la passerelle',
        from: 'merchant',
        to: 'gateway',
        description: `POS Enterprise envoie une demande de ${formatAmountPayload(amount)} (${network}) avec une clé d’idempotence unique.`,
        statusLabel: 'Envoi sécurisé',
        statusTone: 'info',
        timing: 'T + 0,2 s',
        payloadTitle: 'Requête sortante',
        payload: {
          order_id: 'ORD-2026-0845',
          idempotency_key: buildIdempotencyKey(network, amount, 'connection_dropped'),
          amount_usd: amount.toFixed(2),
        },
      },
      {
        step: 2,
        title: 'Transmission vers la banque',
        from: 'network',
        to: 'issuer',
        description: 'La banque reçoit bien la demande et commence son traitement.',
        statusLabel: 'En traitement',
        statusTone: 'info',
        timing: 'T + 1,1 s',
        payloadTitle: 'Transit réseau',
        payload: { network, issuer_received: true },
      },
      {
        step: 3,
        title: 'Coupure réseau avant le retour',
        from: 'gateway',
        to: 'merchant',
        description:
          'La réponse n’atteint pas le serveur du commerçant à temps. Le résultat réel est momentanément inconnu.',
        statusLabel: 'Connexion perdue',
        statusTone: 'warning',
        timing: 'T + 10,0 s',
        payloadTitle: 'Timeout côté POS Enterprise',
        payload: {
          http_result: 'timeout',
          safe_to_retry_blindly: false,
          risk_if_blind_retry: 'double_charge',
        },
      },
      {
        step: 4,
        title: 'Vérification obligatoire du statut',
        from: 'merchant',
        to: 'gateway',
        description:
          'Le backend Django REST interroge le prestataire (ou attend le webhook) avec la même clé d’idempotence pour connaître la vérité et éviter tout double débit.',
        statusLabel: 'Statut à vérifier',
        statusTone: 'warning',
        timing: 'T + 12,5 s',
        payloadTitle: 'Requête de réconciliation (GET /status)',
        payload: {
          action: 'verify_provider_status',
          idempotency_key: buildIdempotencyKey(network, amount, 'connection_dropped'),
          duplicate_charge_prevented: true,
        },
      },
    ],
  },
];

export const FINANCIAL_STAGES: FinancialStage[] = [
  {
    id: 'auth3ds',
    number: 'Étape 1',
    title: 'Authentification (3D Secure)',
    englishTitle: 'Authentication',
    timing: 'En direct · ~5 à 30 s',
    summary:
      'Le système peut demander au client de confirmer son identité, par exemple avec une validation dans son application bancaire ou un code.',
    keyDistinction: 'Cette étape dépend du risque et des règles applicables. Elle confirme qui paie, pas encore si les fonds sont disponibles.',
    involvedActors: 'Client · Passerelle · Banque émettrice',
    posState: 'requires_action',
  },
  {
    id: 'authorization',
    number: 'Étape 2',
    title: 'Autorisation',
    englishTitle: 'Authorization',
    timing: 'En direct · ~1 à 3 s',
    summary:
      'La banque vérifie si elle peut accepter le paiement (validité de la carte, solde disponible et risque).',
    keyDistinction:
      'Une autorisation n’est pas encore la preuve que le commerçant a reçu l’argent sur son compte bancaire.',
    involvedActors: 'Passerelle · Réseau Visa/Mastercard · Banque émettrice',
    posState: 'authorized',
  },
  {
    id: 'clearing',
    number: 'Étape 3',
    title: 'Compensation',
    englishTitle: 'Clearing',
    timing: 'Différé · généralement J + 1',
    summary:
      'Les informations des transactions autorisées sont échangées et rapprochées entre les institutions concernées pour déterminer les montants dus.',
    keyDistinction:
      'C’est le calcul officiel des créances et dettes entre banques avant le mouvement effectif de trésorerie.',
    involvedActors: 'Banque acquéreuse · Réseau · Banque émettrice',
    posState: 'clearing',
  },
  {
    id: 'settlement',
    number: 'Étape 4',
    title: 'Règlement',
    englishTitle: 'Settlement',
    timing: 'Différé · généralement J + 1 à J + 3',
    summary:
      'Les fonds sont transférés entre les banques, puis le commerçant reçoit le montant dû, généralement après déduction des frais applicables.',
    keyDistinction:
      'C’est seulement à cette étape que le versement net (ex. 485,00 USD pour 500,00 USD) est réellement réglé.',
    involvedActors: 'Banque émettrice · Banque acquéreuse · Commerçant',
    posState: 'settled',
  },
];

export const FAILURE_ROWS: FailureRow[] = [
  {
    scenarioId: 'insufficient_funds',
    situation: 'Fonds insuffisants',
    response: 'Paiement refusé',
    tone: 'danger',
    recommendedAction: 'Ne pas livrer la commande ; inviter le client à utiliser une autre carte.',
    canRetryImmediately: 'Avec un autre moyen',
  },
  {
    scenarioId: 'expired_card',
    situation: 'Carte expirée',
    response: 'Paiement refusé',
    tone: 'danger',
    recommendedAction: 'Demander une nouvelle date de validité ou une carte active.',
    canRetryImmediately: 'Avec une carte valide',
  },
  {
    scenarioId: 'three_ds_failed',
    situation: 'Vérification de sécurité échouée',
    response: 'Paiement refusé ou interrompu',
    tone: 'danger',
    recommendedAction: 'Conserver le panier ouvert pour relancer une validation 3D Secure.',
    canRetryImmediately: 'Oui, après vérification',
  },
  {
    scenarioId: 'connection_dropped',
    situation: 'Connexion interrompue',
    response: 'Résultat à vérifier auprès du prestataire',
    tone: 'warning',
    recommendedAction: 'Interroger le statut réel avant toute nouvelle tentative pour éviter un double débit.',
    canRetryImmediately: 'Non — vérifier d’abord',
  },
  {
    scenarioId: 'approved',
    situation: 'Paiement autorisé',
    response: 'Continuer le traitement de la commande',
    tone: 'success',
    recommendedAction: 'Confirmer la commande, enregistrer l’audit et suivre le règlement.',
    canRetryImmediately: 'Terminé',
  },
];

export const POS_LAYERS: PosLayer[] = [
  {
    id: 'frontend',
    order: 1,
    title: 'POS Enterprise',
    subtitle: 'React + TypeScript · Checkout · Commande · Paiement',
    details:
      'Affiche le récapitulatif, intègre le composant sécurisé du prestataire et reflète le statut retourné par le backend.',
    examples: 'Écran de caisse / checkout en ligne',
  },
  {
    id: 'backend',
    order: 2,
    title: 'Backend Django REST',
    subtitle: 'Création et suivi des transactions',
    details:
      'Crée les Payment Intents, gère les clés d’idempotence, vérifie les signatures de webhooks, journalise chaque événement et pilote les remboursements.',
    examples: 'API interne · PostgreSQL · Audit Trail',
  },
  {
    id: 'provider',
    order: 3,
    title: 'Prestataire de paiement',
    subtitle: 'Passerelle + traitement + connexion bancaire',
    details:
      'Fournit la technologie de saisie sécurisée, chiffre et tokenise les cartes, traite les transactions et envoie les webhooks de statut.',
    examples: 'Passerelle PCI-DSS · Adaptateur interchangeable',
  },
  {
    id: 'network',
    order: 4,
    title: 'Réseau Visa / Mastercard',
    subtitle: 'Routage vers la banque émettrice',
    details:
      'Achemine les demandes d’autorisation, d’annulation et de compensation entre les institutions financières du monde entier.',
    examples: 'Visa · Mastercard · Autres réseaux',
  },
  {
    id: 'banks',
    order: 5,
    title: 'Banques et règlement',
    subtitle: 'Autorisation, compensation et transfert des fonds',
    details:
      'La banque émettrice décide d’autoriser ; la banque acquéreuse reçoit les fonds compensés et verse le montant net au commerçant.',
    examples: 'Banque émettrice · Banque acquéreuse',
  },
];

export const POS_MODULES: PosModule[] = [
  {
    id: 'gateway',
    name: 'Payment Gateway',
    role: 'Connexion au prestataire',
    layer: 'provider',
    detail: 'Interface abstraite permettant de brancher plusieurs prestataires sans réécrire la logique métier de POS Enterprise.',
    keyField: 'provider_code',
  },
  {
    id: 'intent',
    name: 'Payment Intent',
    role: 'Création d’une demande de paiement',
    layer: 'backend',
    detail: 'Représente l’intention d’encaisser un montant précis avec sa devise et sa clé d’idempotence unique.',
    keyField: 'idempotency_key',
  },
  {
    id: 'status',
    name: 'Payment Status',
    role: 'Suivi du statut réel',
    layer: 'frontend',
    detail: 'Synchronise l’interface avec la vérité serveur : pending, requires_action, authorized, succeeded, failed ou unknown.',
    keyField: 'payment_status',
  },
  {
    id: 'webhooks',
    name: 'Webhooks',
    role: 'Réception des notifications du prestataire',
    layer: 'backend',
    detail: 'Point d’entrée serveur vérifiant la signature cryptographique avant toute mise à jour de commande.',
    keyField: 'webhook_event_id',
  },
  {
    id: 'refunds',
    name: 'Refund Management',
    role: 'Gestion des remboursements',
    layer: 'banks',
    detail: 'Pilote les remboursements totaux ou partiels et suit le retour effectif des fonds vers la carte client.',
    keyField: 'refund_id',
  },
  {
    id: 'reconciliation',
    name: 'Reconciliation',
    role: 'Rapprochement des paiements et versements',
    layer: 'banks',
    detail: 'Compare les commandes confirmées, les transactions autorisées et les virements nets reçus de la banque acquéreuse.',
    keyField: 'settlement_batch_id',
  },
  {
    id: 'fees',
    name: 'Transaction Fees',
    role: 'Suivi des frais',
    layer: 'provider',
    detail: 'Enregistre les frais prélevés par transaction pour calculer précisément la marge nette réelle.',
    keyField: 'fee_amount_usd',
  },
  {
    id: 'audit',
    name: 'Audit Trail',
    role: 'Historique des opérations',
    layer: 'backend',
    detail: 'Journal horodaté et immuable de chaque création, changement de statut, webhook reçu et action utilisateur.',
    keyField: 'audit_log_id',
  },
];

export const SECURITY_RULES: SecurityRule[] = [
  {
    id: 'no-pan-cvv',
    text: 'Ne jamais stocker les numéros complets de cartes ou les codes CVV dans POS Enterprise.',
    why: 'Réduit drastiquement la surface d’attaque et le périmètre de conformité PCI-DSS.',
  },
  {
    id: 'hosted-fields',
    text: 'Utiliser une page ou des composants de paiement sécurisés fournis par le prestataire.',
    why: 'Les données sensibles transitent directement chez le prestataire sous forme chiffrée.',
  },
  {
    id: 'server-webhooks',
    text: 'Vérifier les notifications de paiement côté serveur.',
    why: 'Empêche toute falsification du statut de paiement depuis le navigateur client.',
  },
  {
    id: 'idempotency',
    text: 'Utiliser des clés d’idempotence pour éviter les paiements en double.',
    why: 'Garantit qu’une requête renvoyée après une coupure réseau ne débite pas deux fois.',
  },
  {
    id: 'verify-status',
    text: 'Ne confirmer une commande payée qu’après vérification du statut réel.',
    why: 'Protège le stock et la comptabilité contre les paiements refusés ou interrompus.',
  },
];

export const SPEC_PREVIEW_SECTIONS = [
  {
    title: 'API Django REST',
    items: 'POST /payments/intents · GET /payments/{id}/status · POST /payments/refunds · POST /webhooks/{provider}',
  },
  {
    title: 'Tables PostgreSQL',
    items: 'payment_providers · payment_intents · payment_events · refunds · settlement_batches · transaction_fees · audit_logs',
  },
  {
    title: 'Webhooks & idempotence',
    items: 'Vérification HMAC de signature, déduplication des événements et file de reprise en cas de timeout.',
  },
  {
    title: 'Remboursements & rapprochement',
    items: 'Cycle complet de remboursement partiel/total et réconciliation automatique entre brut, frais et versement net.',
  },
];
