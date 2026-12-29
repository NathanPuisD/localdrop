/* Hopdurab : adresse de la base commune.
   Vide = mode démo, tout reste dans ce navigateur.
   Ces deux valeurs sont publiques par nature. Ne mets JAMAIS ici le mot de passe de la base ni une clé « secret » ou « service_role ». */
window.VD_CONFIG = {
  url: 'https://ihtflfmzudcapspaaisy.supabase.co',
  key: 'sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n',
  /* Protection contre les robots : la « clé du site » Cloudflare Turnstile, publique elle aussi. Vide = coupée. Voir README. */
  robot: '0x4AAAAAAHHaL4f9sBsDxJjn',
  /* L'entreprise, pour les factures de commission. Public aussi. Vide = les factures sortent en « modèle ». */
  societe: {nom: '', adresse: '', siren: '', mail: ''}
};
