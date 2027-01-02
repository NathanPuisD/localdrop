/* Hopdurab, l'entrée : créer un compte ou se connecter, une question à la fois. Commun au site et à l'app.
   Les conditions s'acceptent une seule fois, à la création du compte. La base garde la date et la version. */
/* Le logo écrit, partagé par le site et l'app */
window.MARK = '<span class="mark" role="img" aria-label="Hopdurab"><img class="hl" src="@/img/logo-fonce.webp" alt="" width="1000" height="373"><img class="hd" src="@/img/logo-clair.webp" alt="" width="1000" height="372"></span>';
if (typeof document === 'object') window.MARK = window.MARK.split('@/').join((document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, ''));
window.ENTREE = (() => {
  /* Date de la version des conditions, écrite aussi en haut de conditions.html. À changer avec elle. */
  const CHARTE = '2026-12-28';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

  /* ---------- Textes : français, puis neuf langues dans le même ordre ---------- */
  const FR = ['Ton quartier a du rab', 'Produits de la veille, dates proches, surplus : tout à petit prix.', 'Continuer avec Google', 'Continuer avec mon e-mail', 'J\'ai déjà un compte', 'J\'ai un commerce', 'Continuer', 'Retour', 'Fermer', '{a} sur {b}',
    'C\'est quoi ton e-mail ?', 'Ton e-mail', 'Moi c\'est Hop. Et toi ?', 'Ton prénom', 'Le commerce le voit quand tu viens.', 'Salut {n} ! Choisis un mot de passe', 'Ton mot de passe', '8 caractères au moins.', 'Encore {n} caractères', 'Encore 1 caractère', 'C\'est bon.', 'Voir', 'Cacher',
    'Dernière chose, {n}', 'Une seule chose, {n}', 'Entre pros, on fait comme ça', 'Je paie quand je viens chercher mon panier.', 'J\'annule gratuitement avant le début du créneau. Après, je paie.', 'En cas d\'allergie, je demande au commerce.', 'Un souci ? J\'ai 48 heures pour le dire.', 'J\'ai 18 ans, ou l\'accord d\'un parent.',
    '{n} % de commission, seulement si c\'est vendu.', 'Je suis payé en une fois, le 5 du mois suivant.', 'J\'écris la vraie date et les allergènes.', 'Je garde le panier réservé jusqu\'à la fin du créneau.', 'Pas d\'alcool, rien de périmé.',
    'J\'ai lu et j\'accepte les [conditions d\'utilisation].', 'J\'accepte et je crée mon compte', 'Tes données : voir la [page confidentialité].', 'Coche la case pour continuer.',
    'Ça y est, {n} !', 'Ton compte est créé. La charte acceptée est gardée dans ton profil.', 'Voir les offres', 'À ton commerce, maintenant', 'Prépare ton SIRET pour remplir ta fiche.', 'Remplir ma fiche',
    'Te revoilà ! Ton e-mail ?', 'Et ton mot de passe ?', 'Me connecter', 'Mot de passe oublié ?', 'Écris ton e-mail.', 'Il manque le @.', 'Il manque la fin. Exemple : nom@mail.fr', 'Écris ton prénom.', 'Écris ton mot de passe.', 'Il faut 8 caractères au moins.',
    'Regarde tes e-mails', 'Ton code', 'Un code est parti vers {n}.', 'Si un compte existe avec {n}, un code vient de partir.', 'Écris le code reçu par e-mail.', 'Renvoyer le code', 'Renvoyer le code dans {n} s', 'Nouveau code envoyé.', 'Choisis un nouveau mot de passe', 'Tu as déjà un compte avec cet e-mail. Entre ton mot de passe.', 'Chargement de ton compte…', 'Charte acceptée le {n}, version du {v}.', 'S\'inscrire', 'Se connecter', 'Crée ton compte', 'Inscris ton commerce', 'Content de te revoir', 'Créer un compte'];
  const TX = {
    en:['Your neighbourhood has leftovers', 'Yesterday\'s products, short dates, surplus: all at low prices.', 'Continue with Google', 'Continue with my email', 'I already have an account', 'I have a shop', 'Continue', 'Back', 'Close', '{a} of {b}',
      'What\'s your email?', 'Your email', 'I\'m Hop. And you?', 'Your first name', 'The shop sees it when you come.', 'Hi {n}! Choose a password', 'Your password', 'At least 8 characters.', '{n} more characters', '1 more character', 'All good.', 'Show', 'Hide',
      'One last thing, {n}', 'Just one thing, {n}', 'Between pros, here\'s how it works', 'I pay when I come to collect my bag.', 'I can cancel for free before the pickup slot starts. After that, I pay.', 'If I have an allergy, I ask the shop.', 'A problem? I have 48 hours to report it.', 'I am 18, or a parent agrees.',
      '{n}% commission, only when it sells.', 'I am paid once, on the 5th of the next month.', 'I write the real date and the allergens.', 'I keep a booked bag until the slot ends.', 'No alcohol, nothing out of date.',
      'I have read and accept the [terms of use].', 'I accept and create my account', 'Your data: see the [privacy page].', 'Tick the box to continue.',
      'You\'re in, {n}!', 'Your account is ready. The charter you accepted is kept in your profile.', 'See the offers', 'Now, your shop', 'Have your SIRET number ready to fill in your page.', 'Fill in my page',
      'Welcome back! Your email?', 'And your password?', 'Log in', 'Forgot your password?', 'Enter your email.', 'The @ is missing.', 'The end is missing. Example: name@mail.com', 'Enter your first name.', 'Enter your password.', 'At least 8 characters are needed.',
      'Check your email', 'Your code', 'A code is on its way to {n}.', 'If an account exists for {n}, a code has just been sent.', 'Enter the code you received by email.', 'Send the code again', 'Send the code again in {n} s', 'New code sent.', 'Choose a new password', 'You already have an account with this email. Enter your password.', 'Loading your account…', 'Charter accepted on {n}, version of {v}.', 'Sign up', 'Log in', 'Create your account', 'Sign up your shop', 'Good to see you again', 'Create an account'],
    es:['A tu barrio le ha sobrado comida', 'Productos del día anterior, fechas próximas, excedentes: todo a buen precio.', 'Continuar con Google', 'Continuar con mi correo', 'Ya tengo cuenta', 'Tengo un comercio', 'Continuar', 'Volver', 'Cerrar', '{a} de {b}',
      '¿Cuál es tu correo?', 'Tu correo', 'Yo soy Hop. ¿Y tú?', 'Tu nombre', 'El comercio lo ve cuando vienes.', '¡Hola, {n}! Elige una contraseña', 'Tu contraseña', '8 caracteres como mínimo.', 'Faltan {n} caracteres', 'Falta 1 carácter', 'Perfecto.', 'Ver', 'Ocultar',
      'Una última cosa, {n}', 'Solo una cosa, {n}', 'Entre profesionales, funciona así', 'Pago cuando vengo a recoger mi bolsa.', 'Cancelo gratis antes de que empiece la franja. Después, pago.', 'Si tengo una alergia, pregunto al comercio.', '¿Un problema? Tengo 48 horas para decirlo.', 'Tengo 18 años, o el permiso de mis padres.',
      '{n} % de comisión, solo si se vende.', 'Cobro una sola vez, el día 5 del mes siguiente.', 'Escribo la fecha real y los alérgenos.', 'Guardo la bolsa reservada hasta el final de la franja.', 'Sin alcohol, nada caducado.',
      'He leído y acepto las [condiciones de uso].', 'Acepto y creo mi cuenta', 'Tus datos: mira la [página de privacidad].', 'Marca la casilla para continuar.',
      '¡Ya está, {n}!', 'Tu cuenta está creada. Las normas aceptadas se guardan en tu perfil.', 'Ver las ofertas', 'Ahora, tu comercio', 'Prepara tu SIRET para rellenar tu ficha.', 'Rellenar mi ficha',
      '¡Hola otra vez! ¿Tu correo?', '¿Y tu contraseña?', 'Entrar', '¿Has olvidado la contraseña?', 'Escribe tu correo.', 'Falta la @.', 'Falta el final. Ejemplo: nombre@mail.com', 'Escribe tu nombre.', 'Escribe tu contraseña.', 'Hacen falta 8 caracteres como mínimo.',
      'Mira tu correo', 'Tu código', 'Hemos enviado un código a {n}.', 'Si existe una cuenta con {n}, acaba de salir un código.', 'Escribe el código recibido por correo.', 'Reenviar el código', 'Reenviar el código en {n} s', 'Nuevo código enviado.', 'Elige una nueva contraseña', 'Ya tienes una cuenta con este correo. Escribe tu contraseña.', 'Cargando tu cuenta…', 'Normas aceptadas el {n}, versión del {v}.', 'Registrarse', 'Entrar', 'Crea tu cuenta', 'Registra tu comercio', 'Qué bien verte de nuevo', 'Crear una cuenta'],
    it:['Nel tuo quartiere è avanzato qualcosa', 'Prodotti del giorno prima, scadenze vicine, eccedenze: tutto a piccolo prezzo.', 'Continua con Google', 'Continua con la mia e-mail', 'Ho già un account', 'Ho un negozio', 'Continua', 'Indietro', 'Chiudi', '{a} di {b}',
      'Qual è la tua e-mail?', 'La tua e-mail', 'Io sono Hop. E tu?', 'Il tuo nome', 'Il negozio lo vede quando vieni.', 'Ciao {n}! Scegli una password', 'La tua password', 'Almeno 8 caratteri.', 'Ancora {n} caratteri', 'Ancora 1 carattere', 'Va bene.', 'Mostra', 'Nascondi',
      'Un\'ultima cosa, {n}', 'Una cosa sola, {n}', 'Tra professionisti si fa così', 'Pago quando vengo a ritirare la mia borsa.', 'Annullo gratis prima dell\'inizio della fascia. Dopo, pago.', 'In caso di allergia, chiedo al negozio.', 'Un problema? Ho 48 ore per dirlo.', 'Ho 18 anni, o il consenso di un genitore.',
      '{n} % di commissione, solo se si vende.', 'Vengo pagato una volta sola, il 5 del mese dopo.', 'Scrivo la data vera e gli allergeni.', 'Tengo la borsa prenotata fino alla fine della fascia.', 'Niente alcol, niente di scaduto.',
      'Ho letto e accetto le [condizioni d\'uso].', 'Accetto e creo il mio account', 'I tuoi dati: vedi la [pagina sulla privacy].', 'Spunta la casella per continuare.',
      'Fatto, {n}!', 'Il tuo account è pronto. Le regole accettate restano nel tuo profilo.', 'Vedi le offerte', 'Ora, il tuo negozio', 'Prepara il tuo SIRET per compilare la scheda.', 'Compila la mia scheda',
      'Bentornato! La tua e-mail?', 'E la tua password?', 'Accedi', 'Password dimenticata?', 'Scrivi la tua e-mail.', 'Manca la @.', 'Manca la fine. Esempio: nome@mail.com', 'Scrivi il tuo nome.', 'Scrivi la tua password.', 'Servono almeno 8 caratteri.',
      'Guarda le tue e-mail', 'Il tuo codice', 'Abbiamo inviato un codice a {n}.', 'Se esiste un account con {n}, è appena partito un codice.', 'Scrivi il codice ricevuto per e-mail.', 'Invia di nuovo il codice', 'Invia di nuovo il codice tra {n} s', 'Nuovo codice inviato.', 'Scegli una nuova password', 'Hai già un account con questa e-mail. Inserisci la password.', 'Caricamento del tuo account…', 'Regole accettate il {n}, versione del {v}.', 'Registrati', 'Accedi', 'Crea il tuo account', 'Iscrivi il tuo negozio', 'Che bello rivederti', 'Crea un account'],
    de:['In deinem Viertel ist etwas übrig', 'Ware vom Vortag, kurze Haltbarkeit, Überschüsse: alles günstig.', 'Weiter mit Google', 'Weiter mit meiner E-Mail', 'Ich habe schon ein Konto', 'Ich habe ein Geschäft', 'Weiter', 'Zurück', 'Schließen', '{a} von {b}',
      'Wie lautet deine E-Mail?', 'Deine E-Mail', 'Ich bin Hop. Und du?', 'Dein Vorname', 'Das Geschäft sieht ihn, wenn du kommst.', 'Hallo {n}! Wähle ein Passwort', 'Dein Passwort', 'Mindestens 8 Zeichen.', 'Noch {n} Zeichen', 'Noch 1 Zeichen', 'Passt.', 'Zeigen', 'Verbergen',
      'Eine letzte Sache, {n}', 'Nur eine Sache, {n}', 'Unter Profis läuft es so', 'Ich zahle, wenn ich meine Tüte abhole.', 'Ich storniere kostenlos vor Beginn des Zeitfensters. Danach zahle ich.', 'Bei einer Allergie frage ich das Geschäft.', 'Ein Problem? Ich habe 48 Stunden, um es zu melden.', 'Ich bin 18, oder ein Elternteil ist einverstanden.',
      '{n} % Provision, nur wenn verkauft wird.', 'Ich werde einmal bezahlt, am 5. des Folgemonats.', 'Ich gebe das echte Datum und die Allergene an.', 'Ich halte die reservierte Tüte bis zum Ende des Zeitfensters bereit.', 'Kein Alkohol, nichts Abgelaufenes.',
      'Ich habe die [Nutzungsbedingungen] gelesen und akzeptiere sie.', 'Akzeptieren und Konto erstellen', 'Deine Daten: siehe [Datenschutzseite].', 'Setze das Häkchen, um weiterzumachen.',
      'Geschafft, {n}!', 'Dein Konto ist erstellt. Die akzeptierten Regeln findest du in deinem Profil.', 'Angebote ansehen', 'Jetzt zu deinem Geschäft', 'Halte deine SIRET-Nummer für dein Profil bereit.', 'Mein Profil ausfüllen',
      'Schön, dich wiederzusehen! Deine E-Mail?', 'Und dein Passwort?', 'Anmelden', 'Passwort vergessen?', 'Gib deine E-Mail ein.', 'Das @ fehlt.', 'Das Ende fehlt. Beispiel: name@mail.de', 'Gib deinen Vornamen ein.', 'Gib dein Passwort ein.', 'Es müssen mindestens 8 Zeichen sein.',
      'Schau in deine E-Mails', 'Dein Code', 'Ein Code ist unterwegs an {n}.', 'Falls es ein Konto mit {n} gibt, wurde gerade ein Code gesendet.', 'Gib den Code aus der E-Mail ein.', 'Code erneut senden', 'Code erneut senden in {n} s', 'Neuer Code gesendet.', 'Wähle ein neues Passwort', 'Du hast mit dieser E-Mail schon ein Konto. Gib dein Passwort ein.', 'Dein Konto wird geladen…', 'Regeln akzeptiert am {n}, Version vom {v}.', 'Registrieren', 'Anmelden', 'Erstelle dein Konto', 'Melde dein Geschäft an', 'Schön, dass du wieder da bist', 'Konto erstellen'],
    pt:['Sobrou comida no teu bairro', 'Produtos da véspera, prazos curtos, excedentes: tudo a baixo preço.', 'Continuar com o Google', 'Continuar com o meu e-mail', 'Já tenho conta', 'Tenho uma loja', 'Continuar', 'Voltar', 'Fechar', '{a} de {b}',
      'Qual é o teu e-mail?', 'O teu e-mail', 'Eu sou o Hop. E tu?', 'O teu nome', 'A loja vê-o quando vieres.', 'Olá, {n}! Escolhe uma palavra-passe', 'A tua palavra-passe', 'Pelo menos 8 caracteres.', 'Faltam {n} caracteres', 'Falta 1 carácter', 'Está bom.', 'Ver', 'Ocultar',
      'Uma última coisa, {n}', 'Só uma coisa, {n}', 'Entre profissionais, é assim', 'Pago quando venho buscar o meu saco.', 'Cancelo grátis antes do início do horário. Depois, pago.', 'Em caso de alergia, pergunto à loja.', 'Um problema? Tenho 48 horas para o dizer.', 'Tenho 18 anos, ou a autorização de um dos pais.',
      '{n} % de comissão, só se for vendido.', 'Sou pago de uma vez, no dia 5 do mês seguinte.', 'Escrevo a data verdadeira e os alergénios.', 'Guardo o saco reservado até ao fim do horário.', 'Sem álcool, nada fora de prazo.',
      'Li e aceito as [condições de utilização].', 'Aceito e crio a minha conta', 'Os teus dados: vê a [página de privacidade].', 'Marca a caixa para continuar.',
      'Já está, {n}!', 'A tua conta foi criada. As regras aceites ficam no teu perfil.', 'Ver as ofertas', 'Agora, a tua loja', 'Prepara o teu SIRET para preencher a ficha.', 'Preencher a minha ficha',
      'Olá de novo! O teu e-mail?', 'E a tua palavra-passe?', 'Entrar', 'Esqueceste-te da palavra-passe?', 'Escreve o teu e-mail.', 'Falta o @.', 'Falta o final. Exemplo: nome@mail.pt', 'Escreve o teu nome.', 'Escreve a tua palavra-passe.', 'São precisos pelo menos 8 caracteres.',
      'Vê os teus e-mails', 'O teu código', 'Enviámos um código para {n}.', 'Se existir uma conta com {n}, acabou de sair um código.', 'Escreve o código recebido por e-mail.', 'Reenviar o código', 'Reenviar o código em {n} s', 'Novo código enviado.', 'Escolhe uma nova palavra-passe', 'Já tens uma conta com este e-mail. Escreve a tua palavra-passe.', 'A carregar a tua conta…', 'Regras aceites a {n}, versão de {v}.', 'Registar-me', 'Entrar', 'Cria a tua conta', 'Regista a tua loja', 'Que bom ver-te de novo', 'Criar uma conta'],
    nl:['Je buurt heeft eten over', 'Producten van gisteren, korte datum, overschotten: alles voor een lage prijs.', 'Doorgaan met Google', 'Doorgaan met mijn e-mail', 'Ik heb al een account', 'Ik heb een winkel', 'Doorgaan', 'Terug', 'Sluiten', '{a} van {b}',
      'Wat is je e-mail?', 'Je e-mail', 'Ik ben Hop. En jij?', 'Je voornaam', 'De winkel ziet die als je komt.', 'Hoi {n}! Kies een wachtwoord', 'Je wachtwoord', 'Minstens 8 tekens.', 'Nog {n} tekens', 'Nog 1 teken', 'Prima.', 'Tonen', 'Verbergen',
      'Nog één ding, {n}', 'Eén ding maar, {n}', 'Onder vakmensen gaat het zo', 'Ik betaal als ik mijn tas kom halen.', 'Ik annuleer gratis voor het tijdvak begint. Daarna betaal ik.', 'Bij een allergie vraag ik het aan de winkel.', 'Een probleem? Ik heb 48 uur om het te melden.', 'Ik ben 18, of een ouder vindt het goed.',
      '{n} % commissie, alleen als het verkocht is.', 'Ik word één keer betaald, op de 5e van de volgende maand.', 'Ik vermeld de echte datum en de allergenen.', 'Ik bewaar de gereserveerde tas tot het einde van het tijdvak.', 'Geen alcohol, niets over datum.',
      'Ik heb de [gebruiksvoorwaarden] gelezen en ga akkoord.', 'Akkoord, maak mijn account', 'Je gegevens: zie de [privacypagina].', 'Vink het vakje aan om door te gaan.',
      'Het is gelukt, {n}!', 'Je account is klaar. De aanvaarde regels staan in je profiel.', 'Aanbiedingen bekijken', 'Nu je winkel', 'Houd je SIRET-nummer klaar om je pagina in te vullen.', 'Mijn pagina invullen',
      'Daar ben je weer! Je e-mail?', 'En je wachtwoord?', 'Inloggen', 'Wachtwoord vergeten?', 'Vul je e-mail in.', 'De @ ontbreekt.', 'Het einde ontbreekt. Voorbeeld: naam@mail.nl', 'Vul je voornaam in.', 'Vul je wachtwoord in.', 'Er zijn minstens 8 tekens nodig.',
      'Kijk in je e-mail', 'Je code', 'Er is een code verstuurd naar {n}.', 'Als er een account bestaat met {n}, is er net een code verstuurd.', 'Vul de code uit de e-mail in.', 'Code opnieuw sturen', 'Code opnieuw sturen over {n} s', 'Nieuwe code verstuurd.', 'Kies een nieuw wachtwoord', 'Je hebt al een account met dit e-mailadres. Vul je wachtwoord in.', 'Je account wordt geladen…', 'Regels aanvaard op {n}, versie van {v}.', 'Registreren', 'Inloggen', 'Maak je account', 'Schrijf je winkel in', 'Fijn je weer te zien', 'Account maken'],
    pl:['W Twojej okolicy coś zostało', 'Produkty z wczoraj, krótkie terminy, nadwyżki: wszystko w niskiej cenie.', 'Kontynuuj z Google', 'Kontynuuj przez e-mail', 'Mam już konto', 'Mam sklep', 'Dalej', 'Wstecz', 'Zamknij', '{a} z {b}',
      'Jaki masz e-mail?', 'Twój e-mail', 'Jestem Hop. A Ty?', 'Twoje imię', 'Sklep widzi je, gdy przychodzisz.', 'Cześć, {n}! Wybierz hasło', 'Twoje hasło', 'Co najmniej 8 znaków.', 'Brakuje znaków: {n}', 'Brakuje 1 znaku', 'W porządku.', 'Pokaż', 'Ukryj',
      'Ostatnia rzecz, {n}', 'Tylko jedna rzecz, {n}', 'Między fachowcami robimy tak', 'Płacę, gdy odbieram torbę.', 'Anuluję za darmo przed początkiem odbioru. Potem płacę.', 'Mam alergię? Pytam w sklepie.', 'Problem? Mam 48 godzin, by go zgłosić.', 'Mam 18 lat albo zgodę rodzica.',
      '{n}% prowizji, tylko gdy coś się sprzeda.', 'Dostaję jedną wypłatę, 5. dnia następnego miesiąca.', 'Podaję prawdziwą datę i alergeny.', 'Trzymam zarezerwowaną torbę do końca odbioru.', 'Bez alkoholu i bez przeterminowanych produktów.',
      'Znam i akceptuję [warunki korzystania].', 'Akceptuję i tworzę konto', 'Twoje dane: zobacz [stronę o prywatności].', 'Zaznacz pole, aby przejść dalej.',
      'Gotowe, {n}!', 'Twoje konto jest gotowe. Przyjęte zasady znajdziesz w profilu.', 'Zobacz oferty', 'Teraz Twój sklep', 'Przygotuj numer SIRET, aby wypełnić kartę sklepu.', 'Wypełnij kartę sklepu',
      'Miło Cię znów widzieć! Twój e-mail?', 'A Twoje hasło?', 'Zaloguj się', 'Nie pamiętasz hasła?', 'Wpisz swój e-mail.', 'Brakuje znaku @.', 'Brakuje końcówki. Przykład: imie@mail.pl', 'Wpisz swoje imię.', 'Wpisz swoje hasło.', 'Potrzeba co najmniej 8 znaków.',
      'Sprawdź e-mail', 'Twój kod', 'Wysłaliśmy kod na {n}.', 'Jeśli istnieje konto z adresem {n}, właśnie wysłaliśmy kod.', 'Wpisz kod z e-maila.', 'Wyślij kod ponownie', 'Wyślij kod ponownie za {n} s', 'Wysłano nowy kod.', 'Wybierz nowe hasło', 'Masz już konto z tym adresem. Wpisz hasło.', 'Wczytywanie konta…', 'Zasady przyjęte {n}, wersja z {v}.', 'Zarejestruj się', 'Zaloguj się', 'Załóż konto', 'Zapisz swój sklep', 'Miło cię znów widzieć', 'Załóż konto'],
    tr:['Mahallende yemek arttı', 'Dünün ürünleri, tarihi yaklaşanlar, fazlalar: hepsi uygun fiyatlı.', 'Google ile devam et', 'E-postamla devam et', 'Zaten hesabım var', 'Bir dükkânım var', 'Devam et', 'Geri', 'Kapat', '{a} / {b}',
      'E-postan nedir?', 'E-postan', 'Ben Hop. Ya sen?', 'Adın', 'Geldiğinde dükkân bunu görür.', 'Selam {n}! Bir şifre seç', 'Şifren', 'En az 8 karakter.', '{n} karakter daha', '1 karakter daha', 'Tamam.', 'Göster', 'Gizle',
      'Son bir şey, {n}', 'Tek bir şey, {n}', 'Esnaf arasında işler böyle', 'Paketimi almaya geldiğimde öderim.', 'Teslim saati başlamadan ücretsiz iptal ederim. Sonra öderim.', 'Alerjim varsa dükkâna sorarım.', 'Bir sorun mu var? Bildirmek için 48 saatim var.', '18 yaşındayım ya da ebeveynimin izni var.',
      '%{n} komisyon, yalnızca satılırsa.', 'Tek seferde, ertesi ayın 5\'inde ödeme alırım.', 'Gerçek tarihi ve alerjenleri yazarım.', 'Ayrılan paketi teslim saatinin sonuna kadar saklarım.', 'Alkol yok, tarihi geçmiş ürün yok.',
      '[Kullanım koşullarını] okudum ve kabul ediyorum.', 'Kabul ediyorum, hesabımı oluştur', 'Verilerin: [gizlilik sayfasına] bak.', 'Devam etmek için kutuyu işaretle.',
      'İşte oldu, {n}!', 'Hesabın hazır. Kabul ettiğin kurallar profilinde saklanır.', 'Teklifleri gör', 'Şimdi sıra dükkânında', 'Sayfanı doldurmak için SIRET numaranı hazırla.', 'Sayfamı doldur',
      'Yeniden hoş geldin! E-postan?', 'Peki şifren?', 'Giriş yap', 'Şifreni mi unuttun?', 'E-postanı yaz.', '@ işareti eksik.', 'Sonu eksik. Örnek: ad@mail.com', 'Adını yaz.', 'Şifreni yaz.', 'En az 8 karakter gerekli.',
      'E-postana bak', 'Kodun', '{n} adresine bir kod gönderildi.', '{n} ile bir hesap varsa, az önce bir kod gönderildi.', 'E-postayla gelen kodu yaz.', 'Kodu yeniden gönder', 'Kodu {n} sn sonra yeniden gönder', 'Yeni kod gönderildi.', 'Yeni bir şifre seç', 'Bu e-postayla zaten bir hesabın var. Şifreni yaz.', 'Hesabın yükleniyor…', 'Kurallar {n} tarihinde kabul edildi, sürüm: {v}.', 'Kaydol', 'Giriş yap', 'Hesabını oluştur', 'Dükkânını kaydet', 'Seni yeniden görmek güzel', 'Hesap oluştur'],
    ar:['في حيّك طعام متبقٍّ', 'منتجات الأمس، تواريخ قريبة، فائض: كل شيء بسعر منخفض.', 'المتابعة باستخدام Google', 'المتابعة ببريدي الإلكتروني', 'لديّ حساب', 'لديّ متجر', 'متابعة', 'رجوع', 'إغلاق', '{a} من {b}',
      'ما بريدك الإلكتروني؟', 'بريدك الإلكتروني', 'أنا Hop. وأنت؟', 'اسمك', 'يراه المتجر عند قدومك.', 'مرحبًا {n}! اختر كلمة مرور', 'كلمة مرورك', '8 أحرف على الأقل.', 'بقي {n} أحرف', 'بقي حرف واحد', 'جيد.', 'إظهار', 'إخفاء',
      'شيء أخير يا {n}', 'شيء واحد فقط يا {n}', 'بين المهنيين، هكذا نعمل', 'أدفع عندما آتي لاستلام كيسي.', 'ألغي مجانًا قبل بدء موعد الاستلام. بعد ذلك أدفع.', 'إن كانت لديّ حساسية، أسأل المتجر.', 'مشكلة؟ لديّ 48 ساعة للإبلاغ عنها.', 'عمري 18 سنة، أو لديّ موافقة أحد الوالدين.',
      'عمولة {n}٪، فقط عند البيع.', 'أتقاضى المبلغ دفعة واحدة، في الخامس من الشهر التالي.', 'أكتب التاريخ الحقيقي ومسببات الحساسية.', 'أحتفظ بالكيس المحجوز حتى نهاية الموعد.', 'لا كحول ولا منتجات منتهية الصلاحية.',
      'قرأت [شروط الاستخدام] وأوافق عليها.', 'أوافق وأنشئ حسابي', 'بياناتك: راجع [صفحة الخصوصية].', 'ضع علامة في المربع للمتابعة.',
      'تمّ الأمر يا {n}!', 'تم إنشاء حسابك. القواعد التي وافقت عليها محفوظة في ملفك.', 'عرض العروض', 'والآن، متجرك', 'جهّز رقم SIRET لملء صفحتك.', 'ملء صفحتي',
      'أهلًا بعودتك! بريدك الإلكتروني؟', 'وكلمة مرورك؟', 'تسجيل الدخول', 'هل نسيت كلمة المرور؟', 'اكتب بريدك الإلكتروني.', 'علامة @ ناقصة.', 'النهاية ناقصة. مثال: name@mail.com', 'اكتب اسمك.', 'اكتب كلمة مرورك.', 'يلزم 8 أحرف على الأقل.',
      'راجع بريدك الإلكتروني', 'رمزك', 'أُرسل رمز إلى {n}.', 'إن وُجد حساب بالعنوان {n}، فقد أُرسل رمز للتو.', 'اكتب الرمز الذي وصلك بالبريد.', 'إعادة إرسال الرمز', 'إعادة إرسال الرمز بعد {n} ث', 'أُرسل رمز جديد.', 'اختر كلمة مرور جديدة', 'لديك حساب بهذا البريد. اكتب كلمة مرورك.', 'جارٍ تحميل حسابك…', 'قُبلت القواعد في {n}، نسخة {v}.', 'إنشاء حساب', 'تسجيل الدخول', 'أنشئ حسابك', 'سجّل متجرك', 'سعداء بعودتك', 'إنشاء حساب']
  };
  let L = 'fr';
  const t = (k, v = {}) => { const i = FR.indexOf(k), a = TX[L]; let s = a && i >= 0 && a[i] || (i < 0 && cfg.tr ? cfg.tr(k) : k); if (L === 'fr') s = s.replace(/ ([!?:%])/g, '\u00a0$1'); return s.replace(/\{(\w)\}/g, (m, x) => v[x] === undefined ? m : v[x]); };
  const h = (k, v) => esc(t(k, v)), link = (k, u) => h(k).replace(/\[(.+?)\]/, (m, x) => `<a href="${esc(cfg.base + u)}" target="_blank" rel="noopener">${x}</a>`);

  const GG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.1 7.1l3.6 2.8C6.6 7.4 9.1 5.4 12 5.4z"/></svg>';
  const SEQ = {new:['mail', 'name', 'pw', 'rules'], pro:['mail', 'name', 'pw', 'rules'], login:[], google:[]};
  /* Ce qui dépasse de la terre à chaque étape */
  const OUT = {home:.55, up:.6, in:.4, mail:.62, name:.7, pw:.78, rules:.8, code:.66, newpw:.78, done:1, wait:.55};
  let cfg = {base:''}, s = null, root = null, tick = 0;
  const pro = () => s.mode === 'pro' || s.role === 'merchant', nm = () => s.name.trim();

  function fresh(step, mode, role) { return {step:step || 'home', mode:mode || 'new', role:role || (mode === 'pro' ? 'merchant' : 'client'), mail:s && s.mail || '', name:'', pw:'', code:'', ok:false, see:false, bad:'', at:'', busy:false, kind:'', again:0}; }
  /* L'erreur s'écrit sous la bonne case : at dit laquelle, sinon la dernière */
  const note = (m, at) => { s.bad = m; s.at = at || ''; if (!root) return; const F = [...root.querySelectorAll('.en-f')], f = F.find(x => x.querySelector('#' + (at || '_'))) || F.at(-1), n = f ? f.querySelector('.en-o') : root.querySelector('.en-o'); if (n) { n.textContent = m; n.classList.add('no'); } const i = f && f.querySelector('input'); if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } };
  const hint = () => { const k = 8 - s.pw.length; return s.step === 'name' ? t('Le commerce le voit quand tu viens.') : s.step === 'newpw' || s.step === 'pw' && s.mode !== 'login' ? (k <= 0 ? t('C\'est bon.') : !s.pw ? t('8 caractères au moins.') : k === 1 ? t('Encore 1 caractère') : t('Encore {n} caractères', {n:k})) : ''; };
  const field = (id, l, at, v) => { const p = /password/.test(at), bad = s.bad && (!s.at || s.at === id) ? s.bad : ''; return `<div class="en-f"><label for="${id}">${h(l)}</label><div class="en-w"><input id="${id}" ${at} value="${esc(v)}" aria-describedby="${id}-o" ${bad ? 'aria-invalid="true"' : ''}>${p ? `<button type="button" class="ey" data-en="eye" aria-pressed="${s.see}">${h(s.see ? 'Cacher' : 'Voir')}</button>` : ''}</div><p class="en-o${bad ? ' no' : ''}" id="${id}-o" role="status">${esc(bad || (id === 'en-m' ? '' : hint()))}</p></div>`; };
  const mailIn = ac => field('en-m', 'Ton e-mail', `type="email" autocomplete="${ac}" inputmode="email" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="nom@exemple.fr"`, s.mail);
  const pwIn = (id, ac) => field(id, 'Ton mot de passe', `type="${s.see ? 'text' : 'password'}" autocomplete="${ac}" enterkeyhint="next" maxlength="72"`, s.pw), hid = () => `<input type="email" autocomplete="username" value="${esc(s.mail)}" hidden>`;
  const bt = (l, c = '') => `<button class="bt ${c}" ${s.busy ? 'disabled' : ''}>${h(l)}</button>`, tx = (l, a, x = '') => `<button type="button" class="tx" data-en="${a}" ${x}>${h(l)}</button>`;
  const rules = () => (pro() ? ['{n} % de commission, seulement si c\'est vendu.', 'Je suis payé en une fois, le 5 du mois suivant.', 'J\'écris la vraie date et les allergènes.', 'Je garde le panier réservé jusqu\'à la fin du créneau.', 'Pas d\'alcool, rien de périmé.'] : ['Je paie quand je viens chercher mon panier.', 'J\'annule gratuitement avant le début du créneau. Après, je paie.', 'En cas d\'allergie, je demande au commerce.', 'Un souci ? J\'ai 48 heures pour le dire.', 'J\'ai 18 ans, ou l\'accord d\'un parent.']).map(r => `<li>${h(r, {n:cfg.rate ? cfg.rate() : 20})}</li>`).join('');
  const left = () => Math.max(0, Math.ceil((s.again - Date.now()) / 1000));

  const TOP = {
    home:() => `<h1>${h('Ton quartier a du rab')}</h1><p class="su">${h('Produits de la veille, dates proches, surplus : tout à petit prix.')}</p>${s.bad ? `<p class="en-o no" role="alert">${esc(s.bad)}</p>` : ''}${cfg.extra ? `<div class="hx">${cfg.extra()}</div>` : ''}`,
    up:() => `<h1>${h(pro() ? 'Inscris ton commerce' : 'Crée ton compte')}</h1><p class="su">${h(pro() ? '{n} % de commission, seulement si c\'est vendu.' : 'Produits de la veille, dates proches, surplus : tout à petit prix.', {n:cfg.rate ? cfg.rate() : 20})}</p>`,
    in:() => `<h1>${h('Content de te revoir')}</h1>` + mailIn('username') + pwIn('en-p', 'current-password'),
    mail:() => `<h1>${h('C\'est quoi ton e-mail ?')}</h1>` + mailIn('email'),
    name:() => `<h1>${h('Moi c\'est Hop. Et toi ?')}</h1>` + field('en-n', 'Ton prénom', 'type="text" autocomplete="given-name" enterkeyhint="next" maxlength="40"', s.name),
    pw:() => `<h1>${h('Salut {n} ! Choisis un mot de passe', {n:nm()})}</h1>` + hid() + pwIn('en-p', 'new-password'),
    newpw:() => `<h1>${h('Choisis un nouveau mot de passe')}</h1>` + hid() + pwIn('en-p', 'new-password'),
    rules:() => `<h1>${pro() ? h('Entre pros, on fait comme ça') : h(s.mode === 'google' ? 'Une seule chose, {n}' : 'Dernière chose, {n}', {n:nm()}).replace(/[,،]\s*$/, '')}</h1><ul>${rules()}</ul>`,
    code:() => `<h1>${h('Regarde tes e-mails')}</h1><p class="su">${h(s.kind === 'recovery' ? 'Si un compte existe avec {n}, un code vient de partir.' : 'Un code est parti vers {n}.', {n:s.mail})}</p>` + field('en-k', 'Ton code', 'type="text" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="done" maxlength="12"', s.code),
    done:() => pro() ? `<h1>${h('À ton commerce, maintenant')}</h1><p class="su">${h('Prépare ton SIRET pour remplir ta fiche.')}</p>` : `<h1>${h('Ça y est, {n} !', {n:nm()})}</h1><p class="su">${h('Ton compte est créé. La charte acceptée est gardée dans ton profil.')}</p>`,
    wait:() => `<p class="su" role="status">${h('Chargement de ton compte…')}</p>`
  };
  const goog = () => VDNET.gOn ? `<button type="button" class="bt w" data-en="google">${GG}${h('Continuer avec Google')}</button>` : '';
  const LOW = {
    home:() => `<button type="button" class="bt" data-en="up">${h('S\'inscrire')}</button><button type="button" class="bt w" data-en="login">${h('Se connecter')}</button>${s.role === 'merchant' ? '' : `<div class="ct">${tx('J\'ai un commerce', 'pro')}</div>`}`,
    up:() => goog() + `<button type="button" class="bt" data-en="new">${h('Continuer avec mon e-mail')}</button><div class="ct">${tx('J\'ai déjà un compte', 'login')}</div>`,
    in:() => bt('Se connecter') + goog() + `<div class="rw">${tx('Mot de passe oublié ?', 'forgot')}${tx('Créer un compte', 'up')}</div>`,
    mail:() => bt('Continuer'), name:() => bt('Continuer'), pw:() => bt('Continuer'), newpw:() => bt('Me connecter'),
    rules:() => `<label class="ck0"><input type="checkbox" id="en-ok" ${s.ok ? 'checked' : ''}><span>${link('J\'ai lu et j\'accepte les [conditions d\'utilisation].', 'conditions.html')}</span></label><p class="en-o${s.bad ? ' no' : ''}" role="alert">${esc(s.bad)}</p><button class="bt" aria-disabled="${!s.ok}" ${s.busy ? 'disabled' : ''}>${h('J\'accepte et je crée mon compte')}</button><p class="sm0">${link('Tes données : voir la [page confidentialité].', 'confidentialite.html')}</p>`,
    code:() => bt('Continuer') + `<div class="ct">${tx('Renvoyer le code', 'resend')}</div>`,
    done:() => bt(pro() ? 'Remplir ma fiche' : 'Voir les offres'), wait:() => ''
  };
  const X = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  function bar() {
    const q = SEQ[s.mode] || [], i = q.indexOf(s.step), out = cfg.close ? `<button type="button" class="en-i en-x" data-en="close" aria-label="${h('Fermer')}">${X('M6 6l12 12M18 6L6 18')}</button>` : '';
    if (i < 0 && !['code', 'up', 'in'].includes(s.step)) return (cfg.logo || '') + (s.step === 'done' || s.step === 'newpw' ? '' : out);
    return `<button type="button" class="en-i bk" data-en="back" aria-label="${h('Retour')}">${X('M15 5l-7 7 7 7')}</button>` + (i < 0 ? '' : `<span class="en-p" aria-hidden="true">${q.map((x, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>${q.length > 1 ? `<span class="en-n">${h('{a} sur {b}', {a:i + 1, b:q.length})}</span>` : ''}`) + out;
  }
  /* Le panier reste en place d'une étape à l'autre : c'est lui qui monte */
  function draw(focus) {
    if (!root || !s) return; L = cfg.lang ? cfg.lang() : 'fr'; if (!TX[L]) L = 'fr';
    if (!root.querySelector('.en')) root.innerHTML = '<form class="en" data-nt novalidate><div class="en-m"><div class="en-c" aria-hidden="true"></div><div class="en-b"></div></div><div class="en-g"></div></form>';
    const F = root.querySelector('.en'), B = F.querySelector('.en-b'), C = F.querySelector('.en-c'), face = s.step === 'done' ? 'joie' : 'ok';
    F.dataset.s = s.step; if (C.dataset.f !== face) { C.dataset.f = face; C.innerHTML = CAROTTE.svg(face); } C.style.setProperty('--co', OUT[s.step]);
    B.innerHTML = `<div class="en-t">${bar()}</div>${TOP[s.step]()}`; B.scrollTop = 0; const G = F.querySelector('.en-g'); G.innerHTML = LOW[s.step](); G.hidden = !G.innerHTML;
    if (focus) { const F0 = [...B.querySelectorAll('.en-f input')], i = F0.find(x => x.id === s.at) || F0.find(x => !x.value) || F0[0]; if (i) { i.focus(); try { if (i.type !== 'email') i.setSelectionRange(99, 99); } catch (e) {} } else { const t1 = B.querySelector('h1'); if (t1) { t1.tabIndex = -1; t1.style.outline = 'none'; t1.focus(); } } }
    clearInterval(tick); if (s.step === 'code') { again(); tick = setInterval(again, 1000); }
  }
  function again() { const b = root && root.querySelector('[data-en=resend]'); if (!b) return clearInterval(tick); const n = left(); b.disabled = n > 0; b.textContent = n ? t('Renvoyer le code dans {n} s', {n}) : t('Renvoyer le code'); }
  const go = (step, more) => { Object.assign(s, {step, bad:'', at:'', busy:false, see:false}, more); draw(true); };
  const busy = v => { s.busy = v; root.querySelectorAll('.en-g .bt').forEach(b => { b.disabled = v; }); };
  function back() {
    if (s.busy) return; const q = SEQ[s.mode] || [], i = q.indexOf(s.step);
    if (s.step === 'code') return s.kind === 'recovery' ? go('in', {mode:'login'}) : go('mail');
    if (s.mode === 'google') VDNET.gDrop(); if (s.step === 'mail') return go('up'); go(i > 0 ? q[i - 1] : 'home', i > 0 ? {} : {mode:'new', role:cfg.role || 'client'});
  }
  const toCode = (kind, bad = '', wait = 60000) => go('code', {kind, code:'', again:Date.now() + wait, bad});
  const refuse = e => { const m = cfg.tr ? cfg.tr(e.message) : e.message; busy(false); note(m); };
  const badMail = m => !m ? t('Écris ton e-mail.') : !m.includes('@') ? t('Il manque le @.') : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? t('Il manque la fin. Exemple : nom@mail.fr') : '';
  async function next() {
    if (s.busy) return; const m = s.mail.trim().toLowerCase();
    if (s.step === 'mail' || s.step === 'in') { const e = badMail(m); if (e) return note(e, 'en-m'); s.mail = m; if (s.step === 'mail') return go('name'); }
    if (s.step === 'name') return nm() ? go('pw') : note(t('Écris ton prénom.'));
    if (s.step === 'pw') return s.pw.length < 8 ? note(t('Il faut 8 caractères au moins.')) : go('rules');
    if (s.step === 'rules' && !s.ok) return note(t('Coche la case pour continuer.'));
    if (s.step === 'in' && !s.pw) return note(t('Écris ton mot de passe.'), 'en-p'); if (s.step === 'newpw' && s.pw.length < 8) return note(t('Il faut 8 caractères au moins.')); if (s.step === 'code' && !s.code.trim()) return note(t('Écris le code reçu par e-mail.'));
    busy(true);
    try {
      if (s.step === 'done') return await cfg.done({isNew:true, role:s.role});
      if (s.step === 'rules') {
        if (s.mode === 'google') { await VDNET.gAccept(CHARTE); return go('done'); }
        return await VDNET.signUp(m, s.pw, nm(), s.role, CHARTE) ? go('done') : toCode('signup');
      }
      if (s.step === 'code') { await VDNET.verify(m, s.code.replace(/\s/g, ''), s.kind); return go(s.kind === 'recovery' ? 'newpw' : nm() ? 'done' : 'wait', {pw:''}), s.step === 'wait' && await cfg.done({isNew:false}); }
      if (s.step === 'newpw') await VDNET.setPw(s.pw); else await VDNET.signIn(m, s.pw);
      await cfg.done({isNew:false});
    } catch (e) {
      if (!s) return;
      if (e.code === 'email_not_confirmed') return toCode('signup', cfg.tr ? cfg.tr(e.message) : e.message, 0);
      if (e.code === 'user_already_exists' || e.code === 'email_exists') return go('in', {mode:'login', pw:'', at:'en-p', bad:t('Tu as déjà un compte avec cet e-mail. Entre ton mot de passe.')});
      if (s.step === 'rules' && e.code === 'weak_password') return go('pw', {bad:cfg.tr ? cfg.tr(e.message) : e.message});
      if (s.step === 'rules' && e.code === 'email_address_invalid') return go('mail', {bad:cfg.tr ? cfg.tr(e.message) : e.message});
      if (s.step === 'wait') return go('in', {mode:'login', bad:e.message}); refuse(e);
    }
  }
  async function press(a) {
    if (a === 'back') return back(); if (a === 'close') { if (s.mode === 'google') VDNET.gDrop(); return cfg.close(); }
    if (a === 'eye') { s.see = !s.see; const i = root.querySelector('#en-p'), b = root.querySelector('.ey'); i.type = s.see ? 'text' : 'password'; b.textContent = t(s.see ? 'Cacher' : 'Voir'); b.setAttribute('aria-pressed', s.see); return i.focus(); }
    if (s.busy) return;
    if (a === 'new') return go('mail', {mode:s.role === 'merchant' ? 'pro' : 'new'}); if (a === 'pro') return go('up', {mode:'pro', role:'merchant'}); if (a === 'up') return go('up', {mode:s.role === 'merchant' ? 'pro' : 'new'}); if (a === 'login') return go('in', {mode:'login', pw:''});
    if (a === 'google') { s.busy = true; root.querySelectorAll('button').forEach(b => { b.disabled = true; }); return VDNET.google(s.role, cfg.back ? cfg.back(s.role) : ''); }
    if (a === 'forgot') { s.mail = s.mail.trim().toLowerCase(); const e = badMail(s.mail); if (e) return note(e, 'en-m'); busy(true); try { await VDNET.recover(s.mail); toCode('recovery'); } catch (e) { refuse(e); } return; }
    if (a === 'resend') { s.again = Date.now() + 60000; again(); try { await (s.kind === 'recovery' ? VDNET.recover(s.mail) : VDNET.resend(s.mail)); s.bad = ''; const n = root.querySelector('.en-o'); if (n) { n.classList.remove('no'); n.textContent = t('Nouveau code envoyé.'); } } catch (e) { s.again = 0; again(); refuse(e); } }
  }
  function wire(el) {
    if (el.dataset.enw) return; el.dataset.enw = 1;
    el.addEventListener('click', e => { const b = e.target.closest('[data-en]'); if (!b || !s) return; e.preventDefault(); e.stopPropagation(); press(b.dataset.en); });
    el.addEventListener('submit', e => { if (!e.target.closest('.en')) return; e.preventDefault(); e.stopPropagation(); next(); });
    el.addEventListener('input', e => {
      const i = e.target, k = {'en-m':'mail', 'en-n':'name', 'en-p':'pw', 'en-k':'code'}[i.id]; if (!s || i.id !== 'en-ok' && !k) return; e.stopPropagation(); s.bad = '';
      if (k) s[k] = i.value; else { s.ok = i.checked; root.querySelector('.en-g .bt').setAttribute('aria-disabled', !s.ok); }
      i.removeAttribute('aria-invalid'); const n = root.querySelector('#' + i.id + '-o') || root.querySelector('.en-g .en-o'); if (n) { n.classList.remove('no'); n.textContent = i.id === 'en-m' ? '' : hint(); }
    });
  }
  /* Clavier du téléphone : l'écran se réduit à ce qui reste visible, le bouton reste au-dessus du clavier */
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { const F = root && root.querySelector('.en'); if (!F) return; const kb = innerHeight - visualViewport.height > 120; F.classList.toggle('kb', kb); F.style.setProperty('--eh', kb ? visualViewport.height + 'px' : '100dvh'); if (kb) scrollTo(scrollX, scrollY); });

  /* cfg : lang, tr (messages du serveur), base (chemin des pages), rate, logo, extra, back (où revenir après Google), done, close */
  function show(el, c, o = {}) { cfg = c; root = el; wire(el); if (!s || !el.querySelector('.en') || o.step) { s = fresh(o.step, o.mode, o.role); s.bad = o.note ? (c.tr ? c.tr(o.note) : o.note) : ''; if (o.name) s.name = o.name; if (o.mail) s.mail = o.mail; } draw(!!o.focus); }
  const hide = () => { clearInterval(tick); s = null; if (root) root.innerHTML = ''; root = null; };
  /* « Charte acceptée le… » : la base répond, le profil l'affiche. Rien si la mise à jour de la base n'est pas encore faite. */
  async function proof(tr, loc) { try { const p = await VDNET.call('vd_accord'); if (!p) return ''; L = TX[tr] ? tr : 'fr'; const d = x => new Date(x).toLocaleDateString(loc, {day:'numeric', month:'long', year:'numeric'}); return t('Charte acceptée le {n}, version du {v}.', {n:new Date(p.at).toLocaleString(loc, {day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'}), v:d(p.version + 'T12:00')}); } catch (e) { return ''; } }
  return {show, hide, draw, proof, CHARTE, FR, TX, get step() { return s && s.step; }};
})();
