/* ===================== Password & MFA Essentials · 5 min ===================== */
addCourse({ id: "passwords", title: "Password & MFA Essentials", category: "Security essentials", color: "#1d2bd8",
  subtitle: "A 5-minute refresher on strong passphrases, password managers and multi-factor authentication." }, [
  ["Quick refresher", "Why passwords still matter", "lock",
   "Welcome to this five-minute refresher on passwords and multi-factor authentication. Stolen or guessed passwords remain one of the most common ways attackers get into accounts. They rarely guess one at a time. Instead, they use lists of billions of real passwords leaked from past breaches, and software that tries common patterns, like a word with a capital letter and a number on the end. If your password follows a familiar pattern, or if you've used it anywhere else, it can be cracked or reused within minutes. The good news is that three simple habits stop almost all of these attacks: long passphrases, a password manager, and multi-factor authentication.",
   ["Leaked password lists fuel most attacks", "Predictable patterns are cracked fast", "Three habits stop most of it"]],
  ["Quick refresher", "Long, unique passphrases", "lock",
   "Length beats complexity. A passphrase of four or more random, unrelated words, like 'copper lantern meadow quiz', is far harder to crack than a short password full of symbols, and much easier to remember. Avoid anything personal, such as names, birthdays, or your favourite team, because that's easy to find online. Most importantly, use a different password for every account. When one website is breached, attackers immediately try the same email and password everywhere else. That's called credential stuffing, and unique passwords defeat it completely.",
   ["Use four or more random words", "Nothing personal or guessable", "Never reuse a password"]],
  ["Quick refresher", "Let a password manager remember", "check",
   "Nobody can remember dozens of unique passphrases, and you don't have to. Your organisation's password manager creates strong passwords, stores them in an encrypted vault, and fills them in for you. You remember just one strong master passphrase. A password manager also helps you spot fake websites, because it only offers to fill in your details on the genuine site address. Never store passwords in spreadsheets, notes, or sticky notes, and never share them, even with colleagues or the help desk. If you think a password has been exposed, change it right away and tell the security team.",
   ["One master passphrase, many unique passwords", "It won't fill in on fake sites", "Never write down or share passwords"]],
  ["Quick refresher", "Multi-factor authentication", "shield",
   "Multi-factor authentication adds a second check, such as an app prompt, a code, a fingerprint, or a security key. Even if your password is stolen, the attacker still can't get in. Turn it on for every work account, and for personal email and banking too. Remember two rules. Only approve a sign-in prompt you started yourself, right then. And never share a one-time code with anyone, including someone claiming to be from IT. If you receive a prompt you didn't expect, deny it and report it, because someone may have your password. That's it. Now for a short quiz.",
   ["MFA blocks stolen passwords", "Approve only prompts you started", "Never share codes; report surprises"]]
], [
  ["Which password is strongest?", ["P@ssw0rd2026!", "copper lantern meadow quiz (used only here)", "Your pet's name and birth year", "Your strongest password, reused everywhere"], 1, "A long, random, unique passphrase beats a short complex one."],
  ["Why is password reuse dangerous?", ["It makes passwords expire", "Attackers try leaked credentials on other sites", "It slows your computer", "It isn't, if the password is long"], 1, "Credential stuffing uses passwords leaked from one site to break into others."],
  ["You get an MFA prompt you didn't start. What do you do?", ["Approve it", "Deny it and report it", "Ignore it", "Turn MFA off"], 1, "An unexpected prompt can mean someone has your password."],
  ["Someone from 'IT' calls and asks for the code on your phone. What do you do?", ["Read it out", "Refuse, hang up and report it", "Read half of it", "Text it instead"], 1, "Genuine IT staff never ask for your codes or passwords."]
]);

/* ===================== Physical Security & Clean Desk · 5 min ===================== */
addCourse({ id: "physical", title: "Physical Security & Clean Desk", category: "Security essentials", color: "#1d2bd8",
  subtitle: "A 5-minute course on badges, visitors, tailgating, clean desks and protecting devices and papers." }, [
  ["Quick refresher", "Security you can touch", "people",
   "Welcome to this five-minute course on physical security. Not every attack happens online. A stranger who walks into the office behind you, a laptop taken from a meeting room, or a printout left on a desk can expose as much information as any hacker. Physical security protects our people, our equipment, and our information, and it depends on everyone noticing small things. Let's look at the habits that matter most.",
   ["Attacks can be physical too", "People, equipment and paper are at risk", "Everyone's attention counts"]],
  ["Quick refresher", "Badges, visitors and tailgating", "shield",
   "Always wear your badge visibly in the office, and never lend it to anyone. Visitors should sign in at reception, wear a visitor badge, and be escorted. Tailgating is when someone follows an authorised person through a secure door. It works because holding the door feels polite. Instead, if you don't recognise someone, smile, ask who they're visiting, and walk them to reception. If your badge is lost or stolen, report it immediately so it can be deactivated.",
   ["Wear your badge; never lend it", "Visitors sign in and are escorted", "Don't let strangers tailgate"]],
  ["Quick refresher", "Clear desk, clear screen", "doc",
   "A clear desk means no sensitive papers, notebooks, or storage devices are left out when you're away from your desk, especially at the end of the day. Lock them in a drawer or cabinet. A clear screen means you lock your computer every time you step away. On Windows, press the Windows key and L. On a Mac, press Control, Command, and Q. Collect printouts immediately, wipe whiteboards after meetings, and put confidential paper in the secure shredding bins, never the ordinary recycling.",
   ["Lock away papers and devices", "Lock your screen every time", "Collect printouts; shred securely"]],
  ["Quick refresher", "Devices on the move", "device",
   "Laptops and phones are easy to steal. Never leave them unattended in public places, and don't leave them visible in a car. Use a privacy screen when working in public, so others can't read over your shoulder, and take confidential calls somewhere private. When travelling, keep devices in your hand luggage. If anything is lost or stolen, including a phone with work email, report it straight away, so it can be locked or wiped remotely. Thank you. Now for a quick quiz.",
   ["Never leave devices unattended", "Mind screens and calls in public", "Report losses immediately"]]
], [
  ["Someone without a badge follows you to a secure door. What's best?", ["Hold the door", "Ask who they're visiting and take them to reception", "Ignore them", "Lend them your badge"], 1, "Politely redirecting them to reception prevents tailgating."],
  ["What does a clear desk policy require at the end of the day?", ["Tidy stacks of papers", "Sensitive papers and devices locked away", "Papers turned face down", "Nothing special"], 1, "Sensitive material should be locked away, not left out."],
  ["How should confidential printouts be disposed of?", ["Ordinary recycling", "Secure shredding bins", "Take them home", "Leave them on the printer"], 1, "Confidential paper must be securely shredded."],
  ["Your work phone is stolen on the train. What should you do first?", ["Wait to see if it turns up", "Report it immediately so it can be locked or wiped", "Buy a new one", "Change your wallpaper"], 1, "Fast reporting lets IT protect the data on it."]
]);

/* ===================== Incident Reporting for Everyone · 5 min ===================== */
addCourse({ id: "incident", title: "Incident Reporting for Everyone", category: "Security essentials", color: "#1d2bd8",
  subtitle: "A 5-minute course on spotting security incidents and reporting them quickly, without fear of blame." }, [
  ["Quick refresher", "What counts as an incident", "eye",
   "Welcome to this five-minute course on reporting security incidents. An incident is anything that could put our information, systems, or people at risk. It's broader than most people think. It includes clicking a suspicious link or entering your password on a strange site, receiving an unexpected multi-factor prompt, losing a laptop, phone, or badge, sending information to the wrong person, finding sensitive documents left somewhere public, or noticing a stranger in a secure area. You don't need to be certain. If something feels wrong, it's worth reporting.",
   ["Suspicious clicks, lost devices, misdirected data", "Unexpected prompts and strangers", "You don't need to be certain"]],
  ["Quick refresher", "Why speed matters", "alert",
   "The first hour of an incident often decides how much damage it causes. A stolen password reported in five minutes can be reset before it's used. A misdirected email reported straight away can often be recalled or contained. Regulators also set tight deadlines. For example, India's CERT-In requires certain cyber incidents to be reported within six hours, and Europe's GDPR sets seventy-two hours for notifying personal data breaches. Those deadlines are only possible when employees speak up immediately.",
   ["The first hour matters most", "Fast reports contain damage", "Regulators set tight deadlines"]],
  ["Quick refresher", "How to report", "check",
   "Use your organisation's official channel, such as the report phishing button, the security email address, the IT help desk, or the incident portal. Say what happened, when, what you clicked or shared, and what you've done since. Don't delete suspicious emails before reporting, and don't forward them to colleagues as a warning. If you think your device has malware, disconnect it from the network, but leave it switched on, and call for help.",
   ["Use the official reporting channel", "Say what, when, and what you did", "Don't delete or forward evidence"]],
  ["Quick refresher", "No blame for speaking up", "shield",
   "Most importantly, reporting in good faith will never get you into trouble. Attackers are skilled, and anyone can be fooled or make a mistake. The only real mistake is staying silent. Many serious breaches were noticed early by someone who wasn't sure and said nothing. So remember: if in doubt, report it out. Thank you. Let's finish with a short quiz.",
   ["Good-faith reports are never punished", "Silence is the real mistake", "If in doubt, report it out"]]
], [
  ["Which of these should be reported?", ["Only confirmed hacks", "Sending a customer file to the wrong person", "A slow printer", "A boring meeting"], 1, "Misdirected data is an incident, even without a hacker."],
  ["You clicked a link that now looks suspicious. What's best?", ["Delete the email and say nothing", "Report it immediately, saying what you clicked", "Wait a few days", "Forward it to your team"], 1, "Fast, honest reporting limits the damage."],
  ["Your laptop shows signs of malware. What should you do?", ["Switch it off and go home", "Disconnect it from the network, leave it on, and report it", "Keep working", "Run random tools from the internet"], 1, "Disconnecting limits spread; keeping it on preserves evidence."],
  ["Will you be blamed for reporting a mistake in good faith?", ["Yes, always", "No, good-faith reports are welcomed", "Only on Mondays", "Only if it was phishing"], 1, "Speaking up quickly is always the right thing to do."]
]);

/* ===================== Ransomware Awareness · 10 min ===================== */
addCourse({ id: "ransomware", title: "Ransomware Awareness", category: "Security essentials", color: "#1d2bd8",
  subtitle: "A 10-minute course on how ransomware gets in, the warning signs, and what to do in the first minutes." }, [
  ["Understanding ransomware", "What ransomware is", "alert",
   "Welcome to Ransomware Awareness. Ransomware is malicious software that encrypts files and systems so they can't be used, then demands payment, usually in cryptocurrency, for the key to unlock them. Modern ransomware gangs go further. They steal data before encrypting it, and threaten to publish it unless they're paid. This is called double extortion. Ransomware can stop an entire organisation in its tracks. In 2017, the WannaCry attack spread across more than a hundred countries in a matter of days, disrupting hospitals, factories, and businesses. And in 2022, a ransomware attack took systems at one of India's best-known public hospitals, AIIMS in New Delhi, offline for days.",
   ["Encrypts files and demands payment", "Often steals data too: double extortion", "Can halt whole organisations"]],
  ["Understanding ransomware", "How it gets in", "phish",
   "Ransomware rarely breaks in on its own. Usually, someone lets it in without realising. The most common routes are phishing emails with malicious attachments or links; stolen or weak passwords, especially for remote access systems without multi-factor authentication; unpatched software with known vulnerabilities; malicious downloads, such as pirated software or fake updates; and infected USB drives. Once inside, attackers often spend days or weeks quietly exploring the network, stealing data and disabling backups, before they trigger the encryption, often on a weekend or holiday when fewer people are watching.",
   ["Phishing, weak passwords and unpatched systems", "Fake downloads and USB drives", "Attackers lurk before striking"]],
  ["Understanding ransomware", "Prevention starts with you", "shield",
   "Most ransomware attacks can be stopped by everyday habits. Be suspicious of unexpected attachments, especially compressed files and documents that ask you to enable macros or editing. Hover over links before clicking. Use strong, unique passwords and multi-factor authentication. Install updates promptly when prompted. Download software only from approved sources, and never use pirated software. Don't plug in unknown USB drives. And save your work in approved locations, such as company cloud storage or network drives, which are backed up, rather than only on your laptop.",
   ["Be wary of attachments and macros", "MFA, updates and approved software", "Save work where it's backed up"]],
  ["When it strikes", "The warning signs", "eye",
   "Knowing the warning signs helps you act fast. Watch for files that suddenly won't open or have strange new extensions; a ransom note appearing on screen or in folders; your computer suddenly running very slowly, with heavy disk activity; security software that has been switched off or shows alerts; unfamiliar programs or pop-ups; and colleagues reporting the same problems at the same time. Any one of these could be an early sign of an attack in progress. Treat it as urgent.",
   ["Files won't open or have odd extensions", "Ransom notes, slowness, disabled security", "Several people affected at once"]],
  ["When it strikes", "The first five minutes", "alert",
   "If you suspect ransomware, every minute counts, because it spreads across the network. First, disconnect your device from the network immediately, by turning off Wi-Fi and unplugging the network cable. Second, don't switch the computer off, as that can destroy evidence investigators need, and don't try to fix it yourself. Third, call the IT help desk or security team by phone straight away, rather than by email, which may also be affected. Note what you saw and when. And don't communicate with the attackers or click anything in the ransom note.",
   ["Disconnect from the network now", "Don't power off; don't try to fix it", "Phone IT or security immediately"]],
  ["When it strikes", "Paying and recovering", "data",
   "Should an organisation pay? That's a decision for senior leadership, legal advisers and, often, law enforcement, never for an individual. Paying doesn't guarantee the data will be restored or kept private, it funds further crime, and in some situations it may break sanctions laws. The best protection is preparation: tested, offline backups, an incident response plan, and quick reporting. Your part is simple. Follow the habits that keep ransomware out, and raise the alarm the moment something looks wrong.",
   ["Payment decisions belong to leadership", "Paying guarantees nothing", "Backups and quick reporting are key"]],
  ["When it strikes", "Recap", "check",
   "Let's recap. Ransomware encrypts and often steals data, and it can stop an entire organisation. It usually gets in through phishing, weak passwords, unpatched systems, or unsafe downloads. You can stop most attacks by being careful with attachments and links, using multi-factor authentication, installing updates, using approved software, and saving work to backed-up locations. If you see warning signs, disconnect from the network, leave the device on, and phone IT or security immediately. Thank you. Now for the quiz.",
   ["Careful clicks, MFA and updates", "Save work to backed-up locations", "Disconnect, leave it on, phone for help"]]
], [
  ["What is double extortion?", ["Charging two ransoms for one file", "Encrypting data and threatening to publish stolen copies", "Attacking two companies at once", "Sending two phishing emails"], 1, "Modern gangs steal data before encrypting it, then threaten to leak it."],
  ["Which is a common way ransomware gets in?", ["A strong, unique password", "A phishing email with a malicious attachment", "An approved software update", "Locking your screen"], 1, "Phishing is one of the most common entry points."],
  ["A document asks you to 'enable editing and macros' to view it. What should you do?", ["Enable them", "Don't enable them; report the email if it's unexpected", "Forward it to a colleague", "Print it"], 1, "Macro prompts in unexpected documents are a classic malware trick."],
  ["Your files suddenly have strange extensions and a ransom note appears. What first?", ["Pay the ransom", "Disconnect from the network and phone IT or security", "Switch the computer off", "Reply to the attackers"], 1, "Disconnecting limits spread. Keep it on for evidence, and phone for help."],
  ["Who decides whether to pay a ransom?", ["The person whose laptop was hit", "Senior leadership with legal and expert advice", "Anyone in IT", "The attackers"], 1, "Payment is a complex leadership decision and never guarantees recovery."]
]);

/* ===================== Remote & Hybrid Work Security · 10 min ===================== */
addCourse({ id: "remote", title: "Remote & Hybrid Work Security", category: "Security essentials", color: "#1d2bd8",
  subtitle: "A 10-minute course on working securely from home, cafés and on the move." }, [
  ["Working anywhere", "The office is everywhere now", "cloud",
   "Welcome to Remote and Hybrid Work Security. Working from home, co-working spaces, airports, and cafés gives us flexibility, but it also takes us outside the protections of the office network. At home, we share networks and devices with family. In public, people can see our screens and hear our calls. And attackers know that remote workers are busy and often working alone. Over the next ten minutes, we'll cover how to secure your home setup, your connection, your devices, your conversations, and your data, wherever you work.",
   ["Flexibility brings new risks", "Home and public spaces lack office protections", "Security travels with you"]],
  ["Working anywhere", "Securing your home network", "device",
   "Your home Wi-Fi router is the front door to your home network. Change its default administrator password, because default passwords are published online. Use WPA2 or WPA3 encryption with a strong Wi-Fi password. Keep the router's firmware updated, or replace very old routers that no longer receive updates. If your router supports it, put smart devices, like TVs, cameras, and speakers, on a separate guest network, away from your work laptop. And be cautious about who you share your Wi-Fi password with.",
   ["Change the router's default password", "Use WPA2 or WPA3 and update firmware", "Put smart devices on a guest network"]],
  ["Working anywhere", "Public Wi-Fi and the VPN", "lock",
   "Public Wi-Fi in cafés, hotels, and airports can be monitored, and attackers sometimes create fake hotspots with convincing names. Before you access work systems on a network you don't control, connect through the company VPN, which encrypts your traffic. If you can, use your phone's personal hotspot instead of public Wi-Fi. Be wary of captive portals that ask you to install software or enter work credentials. And avoid using public or shared computers, like hotel business centre PCs, for any work at all.",
   ["Public Wi-Fi can be watched or faked", "Use the VPN or your own hotspot", "Never use public computers for work"]],
  ["Working anywhere", "Your work device", "device",
   "Keep work and personal use separate. Use your company device for work, and don't let family members use it, even briefly, for homework or games. Lock your screen whenever you step away, even at home. Install updates when prompted, and keep security software switched on. Don't install unapproved apps or browser extensions. Store work files only in approved locations, like company cloud storage, rather than on personal devices, USB drives, or personal cloud accounts. And if you must print at home, collect printouts immediately and shred them when you're done.",
   ["Work device for work only", "Lock, update and keep security on", "Approved storage, not personal accounts"]],
  ["Working anywhere", "Calls, screens and video meetings", "eye",
   "In shared or public spaces, assume others can see and hear you. Take confidential calls somewhere private, use headphones, and use a privacy screen on your laptop. On video calls, check your background for whiteboards, documents, or family photos, or use a background blur. When sharing your screen, share a single window rather than your whole desktop, and close unrelated tabs and notifications first. Be careful with meeting links. Don't post them publicly, and use waiting rooms or passcodes for sensitive meetings. Smart speakers can also be listening, so consider muting them during confidential discussions.",
   ["Assume others can see and hear", "Check your background; share one window", "Protect meeting links"]],
  ["Working anywhere", "Scams aimed at remote workers", "phish",
   "Attackers target remote workers because colleagues can't just lean over a desk to check something. Watch for messages claiming to be from IT asking you to install remote access tools, reset your password through a link, or approve an MFA prompt. Be wary of urgent requests from 'your manager' on a messaging app or a new phone number, especially involving payments or gift cards. Verify unusual requests through a separate, known channel, such as calling the person on a number from the company directory. When in doubt, ask, and report anything suspicious.",
   ["Fake IT requests and remote-access tools", "Urgent messages from 'managers'", "Verify through a known channel"]],
  ["Working anywhere", "Recap", "check",
   "Let's recap. Secure your home router with a strong password, modern encryption, and updates. On public Wi-Fi, use the VPN or your own hotspot. Keep your work device for work, locked, updated, and protected, and store files only in approved places. Mind your screen, your calls, and your video background. Be extra alert to scams that target remote workers, and verify unusual requests independently. Wherever you work, the same good habits keep you and the organisation safe. Thank you. Now for the quiz.",
   ["Secure the router; use the VPN", "Work device for work; approved storage", "Mind screens and verify requests"]]
], [
  ["What's the first thing to change on a new home router?", ["Its colour", "The default administrator password", "The Wi-Fi name only", "Nothing"], 1, "Default router passwords are published online and easy to abuse."],
  ["You're working from a café. How should you connect?", ["Any open Wi-Fi", "The company VPN or your phone's hotspot", "The café's shared computer", "Your neighbour's Wi-Fi"], 1, "The VPN or your own hotspot protects your traffic."],
  ["Your child wants to use your work laptop for homework. What's right?", ["Let them, briefly", "Politely say no; work devices are for work only", "Let them use your login", "Remove security software first"], 1, "Work devices should only be used for work."],
  ["What's the safest way to share your screen in a meeting?", ["Share your entire desktop", "Share a single window after closing unrelated tabs", "Share everything with notifications on", "Share your password manager"], 1, "Sharing one window avoids exposing other information."],
  ["Your 'manager' messages from a new number asking for urgent gift cards. What do you do?", ["Buy them quickly", "Verify by calling your manager on a known number", "Reply asking which cards", "Share it on social media"], 1, "This is a classic scam. Always verify through a known channel."]
]);
