// Presenters for every course, plus conversation scenes where colleagues work through real situations.
(function () {
  const C = id => (window.BUILTIN_COURSES || []).find(c => c.id === id);
  // A conversation scene after the named scene. ask (optional) ends it with a "what should they do?" choice.
  function talk(id, after, title, cast, place, setting, lines, ask) {
    const c = C(id); if (!c) return console.warn("no course", id);
    const i = c.scenes.findIndex(s => s.title === after); if (i < 0) return console.warn("no scene", id, after);
    const sc = { module: c.scenes[i].module, title, visual: "people", narration: "", points: [], talk: { cast, place, setting, lines } };
    if (ask) sc.ix = { type: "choice", q: ask.q, choices: ask.choices.map(([label, good, who, say]) => ({ label, good, who, say })) };
    c.scenes.splice(i + 1, 0, sc);
  }
  const hosts = {
    infosec: ["maya", "arjun", "zara", "leo", "maya"], privacy: ["ananya", "fatima", "zara", "priya", "ananya"], aisec: ["mei", "omar", "zara", "harpreet", "mei"],
    securecode: ["omar", "dev", "elena", "harpreet"], passwords: ["sara"], physical: ["raj"], incident: ["chris"], ransomware: ["leo", "kofi"], remote: ["nisha"],
    phishing: ["jerry", "lucy", "chris"], execfin: ["vikram", "kofi", "ananya"], iso27001: ["harpreet", "fatima", "elena"], pcidss: ["sam", "kofi", "lucy"],
    cloudsec: ["elena", "omar", "harpreet", "dev", "elena"], conduct: ["priya", "rahul", "fatima", "vikram", "priya"], coi: ["rahul", "sara"], speakup: ["fatima"],
    abac: ["rahul", "ananya", "vikram"], aml: ["kofi", "sam", "fatima"], posh: ["priya", "nisha", "ananya", "fatima", "zara", "sara", "priya"],
    dei: ["zara", "omar", "nisha", "harpreet"], safety: ["raj", "sara", "raj"], aup: ["lucy", "tom"]
  };
  Object.entries(hosts).forEach(([id, h]) => { const c = C(id); if (c) { c.hosts = h; c.director = true; } });
  if (window.CAST && window.CAST.jerry) window.CAST.jerry.voice = "glassy";

  // PCI DSS: keep the recap scene last.
  const pci = C("pcidss");
  if (pci) { const r = pci.scenes.findIndex(s => s.title === "Incidents and recap"); if (r >= 0 && r < pci.scenes.length - 1) pci.scenes.push(pci.scenes.splice(r, 1)[0]); }

  /* ---------------- Information Security ---------------- */
  talk("infosec", "Spear phishing and invoice fraud", "Conversation: the urgent invoice", ["tom", "jerry", "chris"], "office", "Sales floor, Friday afternoon", [
    ["tom", "Jerry, look at this. Our biggest supplier says their bank details have changed, and the invoice is overdue. They want payment today."],
    ["jerry", "It's from their usual email address too. Just pay it, Tom. We don't want to upset them before the weekend."],
    ["tom", "Hmm. The new account is in a different country, though, and they've never rushed us like this before."],
    ["chris", "Good instinct, Tom. A change of bank details plus urgency is exactly how invoice fraud works. Their mailbox may have been hacked."],
    ["jerry", "So what do we do? Reply and ask if it's real?"],
    ["chris", "No. Replying goes straight back to the attacker. Call the supplier on the number we already have on file, and loop in finance before anything is paid."],
    ["tom", "Calling them now. They say they never sent it! Their account manager's email was compromised yesterday."],
    ["chris", "Then you've just saved us a lot of money. Report it with the phishing button, and we'll warn finance."]]);
  talk("infosec", "Multi-factor authentication", "Conversation: Jerry's password habit", ["jerry", "maya", "chris"], "cafe", "Coffee break", [
    ["jerry", "Maya, I use one password for everything. It's long and has symbols, so it's safe, right?"],
    ["maya", "Long is good, but using it everywhere isn't. When any one of those sites is breached, attackers try it on all your other accounts."],
    ["jerry", "But I can't remember forty different passwords."],
    ["maya", "You don't have to. The password manager remembers them. You just remember one strong passphrase."],
    ["chris", "And keep MFA on. Last month it stopped an attacker who had guessed a colleague's password."],
    ["jerry", "Okay. Although my phone keeps asking me to approve sign-ins I didn't start. I usually just tap approve."],
    ["maya", "Jerry! That could mean someone already has your password."]],
    { q: "What should Jerry do about those sign-in prompts?", choices: [
      ["Keep approving them so they stop", false, "chris", "Please don't. Every approval could let an attacker straight into your account. Deny anything you didn't start."],
      ["Deny them, change his password and report it", true, "chris", "Exactly. Deny, change the password, and report it. We'll check whether anyone got in."],
      ["Turn off MFA on his phone", false, "maya", "Turning off MFA removes the one thing stopping the attacker. Keep it on, and report the prompts."]] });
  talk("infosec", "Sharing safely and avoiding slips", "Conversation: the wrong recipient", ["tom", "maya"], "office", "A few minutes after lunch", [
    ["tom", "Maya, I think I just emailed our client price list to the wrong Rajesh. There are two in my contacts."],
    ["maya", "Okay. Thank you for telling me straight away. That's the most important part."],
    ["tom", "Should I just ask him to delete it and keep quiet? It's a bit embarrassing."],
    ["maya", "Ask him to delete it, yes, but report it too. The security team needs to know, and some mistakes like this come with legal deadlines."],
    ["tom", "Fair enough. Reporting it now. And I'll double-check recipients before I hit send from now on."],
    ["maya", "Perfect. Everyone slips sometimes. Speaking up quickly is what makes the difference."]]);

  /* ---------------- Privacy ---------------- */
  talk("privacy", "Lawful bases and consent", "Conversation: the bargain email list", ["lucy", "rahul", "nisha"], "meeting", "Marketing planning meeting", [
    ["lucy", "Great news, everyone! I've bought a list of fifty thousand email addresses for our new campaign."],
    ["rahul", "Where did it come from? Did those people agree to hear from us?"],
    ["lucy", "The vendor says it's all opt-in data. And it was really cheap."],
    ["nisha", "Cheap usually means a problem. If those people never agreed to hear from us, emailing them could break privacy and marketing rules."],
    ["lucy", "So what should I have done?"],
    ["nisha", "Talk to the privacy team before buying any list, and build our own audience with clear consent. It's slower, but it's lawful, and people actually want our emails."],
    ["rahul", "And customers trust us more when we respect their choices."]]);
  talk("privacy", "Handling a rights request", "Conversation: 'Tell me everything you have on me'", ["raj", "nisha"], "office", "Customer support desk", [
    ["raj", "Nisha, a customer just messaged our support chat: 'Tell me everything you've got on me, and then delete it.'"],
    ["nisha", "That's a privacy request, Raj, even though it isn't on a form."],
    ["raj", "Really? I was going to tell them to write to head office."],
    ["nisha", "Requests can come through any channel, and the legal deadline may already have started."]],
    { q: "What should Raj do with the customer's message?", choices: [
      ["Ask the customer to send it again by post", false, "nisha", "That delays it and puts extra burden on the customer. A message in chat is a valid request."],
      ["Forward it to the privacy team straight away", true, "nisha", "Exactly. The privacy team will verify their identity and respond within the legal deadline."],
      ["Delete the customer's account right away", false, "nisha", "Not yet. Identity must be verified first, and some records may need to be kept by law. Let the privacy team handle it."]] });

  /* ---------------- AI Security ---------------- */
  talk("aisec", "Mind what you paste", "Conversation: the quick summary", ["tom", "sara"], "office", "Thirty minutes before a client meeting", [
    ["tom", "Sara, I've got thirty pages of client contract to summarise before my meeting. I'll just paste it into that free chatbot."],
    ["sara", "Wait, which chatbot? A free consumer tool might store what you paste, or even use it to train its models."],
    ["tom", "It's only for a summary, though. What's the harm?"],
    ["sara", "The contract has the client's pricing and names. That's confidential, and our agreement with them probably doesn't allow it."],
    ["tom", "So I'm stuck doing it by hand?"],
    ["sara", "No! Use our approved AI assistant, signed in with your work account. It has the right data protections. And check the summary against the contract before you rely on it."]]);
  talk("aisec", "AI-powered phishing and scams", "Conversation: the CEO's voice note", ["jerry", "chris", "nisha"], "office", "Monday morning", [
    ["jerry", "Chris, the CEO just left me a voice note. She sounds stressed, and she says she needs our vendor portal password reset immediately."],
    ["chris", "Does she usually send voice notes on that app?"],
    ["jerry", "Well, no. But it's definitely her voice."],
    ["nisha", "Voices can be cloned from a few seconds of audio. Her conference talk is online."]],
    { q: "What should Jerry do next?", choices: [
      ["Reset the password, since it's her voice", false, "chris", "That's exactly what the attacker wants. A familiar voice isn't proof anymore."],
      ["Call the CEO's office on a known number to check", true, "chris", "Exactly. Verify through a channel you already trust, then report the voice note to security."],
      ["Reply to the voice note asking if it's really her", false, "nisha", "The attacker will just say yes. Use a separate, known channel to verify."]] });

  /* ---------------- Secure Code ---------------- */
  talk("securecode", "Preventing injection", "Code review: the search box", ["dev", "sara"], "meeting", "Pull request review", [
    ["dev", "Sara, can you approve my pull request? The new search feature builds the SQL query from whatever the user types. Works great."],
    ["sara", "Builds it how? By joining strings together?"],
    ["dev", "Yes. It's the select statement plus whatever the user typed in the search box."],
    ["sara", "Then someone could type a quote and some SQL, and read the whole customer table. That's classic SQL injection."],
    ["dev", "Ouch. So I should escape the quotes?"],
    ["sara", "Better: use a parameterised query. The query and the data travel separately, so input can never become code. Our ORM does it for you."],
    ["dev", "Changing it now. And I'll add a test that tries a few nasty inputs."]]);
  talk("securecode", "Keeping secrets out of code", "Conversation: the key in the repo", ["dev", "chris"], "office", "Late afternoon", [
    ["dev", "Chris, I accidentally pushed an API key to our public repository. I deleted it in the next commit, a minute later."],
    ["chris", "Thanks for flagging it straight away. Unfortunately, bots scan public repositories constantly. A minute is plenty of time."],
    ["dev", "But it's gone from the code now."],
    ["chris", "It's still in the history, and it may already have been copied."]],
    { q: "What should Dev do now?", choices: [
      ["Nothing. It was only up for a minute", false, "chris", "Bots can find keys within seconds. Assume it's been copied."],
      ["Revoke and rotate the key, check the logs, and report it", true, "chris", "Exactly. Revoke it, issue a new one from the secrets manager, and we'll check for any misuse."],
      ["Make the repository private", false, "chris", "That hides it from now on, but anyone who already copied it can still use it. Rotate the key."]] });

  /* ---------------- Short security courses ---------------- */
  talk("passwords", "Let a password manager remember", "Conversation: the spreadsheet", ["tom", "jerry"], "office", "Desk chat", [
    ["tom", "Jerry, I set up the password manager. Now every account has its own long password."],
    ["jerry", "Nice. I keep mine in a spreadsheet called 'passwords'. Easy to find!"],
    ["tom", "Easy for attackers too. If your laptop or that file leaks, they get everything at once."]],
    { q: "Where should Jerry keep his passwords?", choices: [
      ["In the spreadsheet, but renamed", false, "tom", "Renaming doesn't protect it. A plain spreadsheet isn't encrypted or locked."],
      ["In the company password manager", true, "tom", "Yes! It's encrypted, fills in only on the real sites, and you remember just one passphrase."],
      ["On a sticky note under the keyboard", false, "tom", "Anyone at your desk could read it. Use the password manager."]] });
  talk("physical", "Badges, visitors and tailgating", "Conversation: 'Could you hold the door?'", ["lucy", "kofi"], "reception", "Main entrance, 8:45 a.m.", [
    ["lucy", "Morning! Could you hold the door? My hands are full, and I've left my badge upstairs."],
    ["kofi", "Oh, of course... although I don't think we've met. Which team are you with?"],
    ["lucy", "Er, facilities. I'm just here to check the server room."]],
    { q: "What should Kofi do?", choices: [
      ["Hold the door. She seems friendly", false, "kofi", "That's how tailgating works. Friendly isn't the same as authorised."],
      ["Offer to walk her to reception for a visitor badge", true, "kofi", "Let's get you signed in at reception first, and they'll confirm your visit. It only takes a minute."],
      ["Lend her his own badge", false, "kofi", "I should never lend my badge. Everything done with it is traced back to me."]] });
  talk("incident", "Everyday examples", "Conversation: 'I typed my password'", ["tom", "sara"], "office", "Just now", [
    ["tom", "Sara, I think I clicked a bad link. A page asked for my password, and I typed it before I noticed the address was wrong."],
    ["sara", "Okay, don't panic. When did it happen?"],
    ["tom", "About five minutes ago. I'm embarrassed. Maybe I'll just change my password and forget about it."]],
    { q: "What should Tom do?", choices: [
      ["Change his password quietly and move on", false, "sara", "Changing it helps, but the team needs to know. The attacker may already have signed in, and others may get the same email."],
      ["Report it now, then follow the security team's advice", true, "sara", "Exactly. Five minutes is great timing. The team can check sign-ins and block that site for everyone."],
      ["Wait to see if anything strange happens", false, "sara", "Waiting gives the attacker time. Report it straight away."]] });
  talk("ransomware", "The warning signs", "Conversation: 'My files end in .locked'", ["nisha", "jerry"], "office", "Monday, 9:10 a.m.", [
    ["nisha", "Jerry, my files suddenly all end in dot locked, and there's a note on my desktop demanding Bitcoin."],
    ["jerry", "Mine look normal. Maybe just restart your laptop?"],
    ["nisha", "I don't think so. Isn't this exactly what the training called ransomware?"],
    ["jerry", "You're right. Unplug the network cable and switch off the Wi-Fi, but keep the laptop on."],
    ["nisha", "Done. I'm calling the IT help desk now, rather than emailing."],
    ["jerry", "And I'll tell our manager in person, not in the team chat, just in case."]]);
  talk("ransomware", "Backups and recovery", "Conversation: the desktop folder", ["omar", "sara"], "office", "Project check-in", [
    ["omar", "Sara, I keep all my project files on my desktop. The shared drive feels so slow."],
    ["sara", "If ransomware hits your laptop, or it's stolen, those files are gone. The shared storage is backed up every night."],
    ["omar", "Good point. I lost a week's work last year when my hard drive died."]],
    { q: "Where should Omar save his project files?", choices: [
      ["On his desktop, copied to a USB stick sometimes", false, "sara", "USB sticks get lost and can be infected too. Use the approved, backed-up storage."],
      ["In the approved, backed-up company storage", true, "sara", "Exactly. It's backed up and protected, so you can recover even after an attack."],
      ["In his personal cloud account", false, "sara", "Personal accounts aren't approved for work data. Keep work files in company storage."]] });
  talk("remote", "Public Wi-Fi and the VPN", "Conversation: 'Free Wi-Fi!'", ["tom", "lucy"], "cafe", "A busy café", [
    ["tom", "Lucy, this café has free Wi-Fi called 'Coffee Corner Free'. Perfect for finishing my proposal."],
    ["lucy", "Hang on. Have you checked with the staff that it's really theirs? Attackers set up fake hotspots with names like that."],
    ["tom", "Oh. I hadn't thought of that."],
    ["lucy", "Use your phone's hotspot, or connect through the company VPN first. And sit with your back to the wall, so no one can read your screen."],
    ["tom", "Hotspot it is. And I'll take that client call outside, too."]]);
  talk("remote", "Calls, screens and video meetings", "Conversation: before the client call", ["sara", "omar"], "home", "Working from home", [
    ["sara", "Omar, quick check before the client call. The whiteboard behind you has our product roadmap on it."],
    ["omar", "Oh no, I forgot it was there. I was also going to share my whole screen."]],
    { q: "What should Omar do before the call?", choices: [
      ["Share his whole screen. It's faster", false, "sara", "You might show private chats, emails or notifications. Share just the window you need."],
      ["Blur his background and share a single window", true, "sara", "Perfect. The blur hides the whiteboard, and sharing one window keeps everything else private."],
      ["Point his camera at the whiteboard to explain it", false, "sara", "The roadmap is confidential. Keep it off camera."]] });

  /* ---------------- Phishing & exec ---------------- */
  talk("phishing", "Spear phishing and whaling", "Conversation: the 'manager' email", ["tom", "maya"], "office", "Tuesday morning", [
    ["tom", "Maya, look. An email from my manager mentioning the Mumbai project by name, asking me to review a document urgently."],
    ["maya", "That's spear phishing territory. Attackers research projects online. What's the actual sender address?"],
    ["tom", "The name says Anita, but the address is from a free email provider."],
    ["maya", "Anita always uses her work address. And she'd share documents through our approved tools."],
    ["tom", "I'll message her on our chat app to check. She says she didn't send anything!"],
    ["maya", "Great catch. Report it with the phishing button so it's blocked for everyone."]]);
  talk("phishing", "MFA fatigue and consent phishing", "Conversation: 'Doc Viewer Pro'", ["rahul", "sara"], "office", "After lunch", [
    ["rahul", "Sara, a link asked me to sign in to view a shared file, and it was the real sign-in page. Now it wants permission to read my email and files."],
    ["sara", "Which app is asking?"],
    ["rahul", "Something called 'Doc Viewer Pro'. I've never heard of it."]],
    { q: "What should Rahul do?", choices: [
      ["Grant permission, since the sign-in page was real", false, "sara", "That's consent phishing. The sign-in is real, but the app is malicious and would get your mail."],
      ["Cancel, and report the link to security", true, "sara", "Exactly. Don't grant access to apps you don't recognise. Report it so the team can block the app."],
      ["Grant permission now and revoke it later", false, "sara", "Once granted, it can copy your data immediately. Cancel and report it."]] });
  talk("execfin", "Bank detail changes", "Conversation: the new bank letter", ["sam", "rahul"], "meeting", "One hour before the payment run", [
    ["sam", "Rahul, procurement forwarded a letter from our logistics vendor. New bank account, effective immediately, on their letterhead."],
    ["rahul", "The letterhead looks right. The payment run is in an hour, so let's update it."],
    ["sam", "Not before we call them. Letterheads are easy to fake."],
    ["rahul", "Which number do we call? There's one on the letter."],
    ["sam", "Never the one on the letter. We use the number already in our vendor master file."],
    ["rahul", "Calling now. They say their bank details haven't changed at all!"],
    ["sam", "Then we hold the payment, report it, and warn accounts payable. Process wins again."]]);
  talk("execfin", "Deepfakes and voice cloning", "Conversation: the confidential transfer", ["nisha", "sam"], "meeting", "Friday, 5:40 p.m.", [
    ["nisha", "Sam, I'm calling for the CFO. She's on a video call from Singapore and says the board approved an urgent transfer. She wants it done now, and kept confidential."],
    ["sam", "Secrecy and urgency together. That's a pattern I've learned to be wary of."],
    ["nisha", "But she's on the video call. It's definitely her face."]],
    { q: "What should Sam do?", choices: [
      ["Process it, since the CFO is visible on video", false, "sam", "Faces and voices can be deepfaked. Video alone isn't verification."],
      ["Call the CFO's known mobile, and use two-person approval", true, "sam", "I'll call her directly on the number we have, and it still needs a second approver. No exceptions."],
      ["Ask the CFO to confirm on the same call", false, "sam", "If the call is fake, so is the confirmation. Use a separate channel you trust."]] });

  /* ---------------- Standards ---------------- */
  talk("iso27001", "What to expect in an audit", "Conversation: nervous about the auditor", ["raj", "nisha"], "meeting", "The day before the audit", [
    ["raj", "Nisha, the auditor wants to talk to me tomorrow. I'm nervous. What if I don't know an answer?"],
    ["nisha", "Just describe what you actually do. They want to see how things work in real life."],
    ["raj", "Should I memorise the policy word for word?"],
    ["nisha", "No need. Know where to find it, and show evidence if they ask, like your access review records."]],
    { q: "If the auditor asks something Raj doesn't know, what should he say?", choices: [
      ["Give a confident answer anyway", false, "nisha", "Never guess or invent answers. Auditors spot it, and it creates a bigger finding."],
      ["Say he isn't sure, and offer to find the right person or record", true, "nisha", "Exactly. Honesty builds trust, and pointing to the right person or record is a great answer."],
      ["Say it's not his job", false, "nisha", "Be helpful instead. Offer to find out who knows."]] });
  talk("iso27001", "Change, suppliers and the cloud", "Conversation: the free trial", ["tom", "chris"], "office", "Sales team area", [
    ["tom", "Chris, I found a great online tool for tracking sales leads. I've already uploaded our customer list."],
    ["chris", "Has it been through the supplier security review?"],
    ["tom", "Review? It's only a free trial."],
    ["chris", "Free trials still store our data. Under our ISMS, any new supplier handling our information needs a review, a contract and an entry in the supplier register."],
    ["tom", "So I should stop using it?"],
    ["chris", "Pause it, delete the upload if you can, and raise a request. If it's good, security will help us use it properly."]]);
  talk("pcidss", "Taking payments safely", "Conversation: card details by email", ["nisha", "tom"], "office", "Order desk", [
    ["nisha", "Tom, a customer just emailed their full card number and security code so we can process their order."],
    ["tom", "Handy. Copy it into the order notes and process it."],
    ["nisha", "We can never store the security code. And card numbers shouldn't be in email or notes at all."],
    ["tom", "So what do we do with the email?"],
    ["nisha", "Follow the process: delete it securely, don't reply with the number in it, and send the customer our secure payment link."],
    ["tom", "Got it. Sending the link now."]]);
  talk("pcidss", "Protecting payment terminals", "Conversation: the surprise technician", ["raj", "sara"], "reception", "Store front, mid-morning", [
    ["raj", "Sara, a technician is here to swap the payment terminal at counter two. He says it's an urgent upgrade."],
    ["sara", "Was it scheduled? I haven't seen any notice from IT."],
    ["raj", "No notice. He's wearing a company T-shirt, though."]],
    { q: "What should Raj do?", choices: [
      ["Let him swap it. He has a uniform", false, "sara", "Uniforms are easy to fake. Terminal swaps are a known way to steal card data."],
      ["Verify the visit with IT before allowing any access", true, "sara", "Exactly. Check with IT first. If it's not genuine, keep the terminal and report it."],
      ["Let him take the old terminal away for checking", false, "sara", "Never let anyone remove a terminal without verified authorisation."]] });
  talk("cloudsec", "Protecting cloud storage", "Conversation: 'Just for an hour'", ["dev", "chris"], "meeting", "Incident stand-up", [
    ["dev", "Chris, I made a storage bucket public for an hour so the client could download the test data."],
    ["chris", "Test data, or real customer data?"],
    ["dev", "It's a copy of production. With email addresses."],
    ["chris", "Attackers scan for public buckets constantly, often finding them within minutes. Let's lock it down now and check the access logs."],
    ["dev", "Done. What should I have done instead?"],
    ["chris", "Share a short-lived signed link with just the client, and use masked test data. Our guardrails should block public buckets too. I'll find out why they didn't."]]);
  talk("cloudsec", "Securing the CI/CD pipeline", "Conversation: the three-year-old key", ["omar", "sara"], "office", "Platform team", [
    ["sara", "Omar, why does our deploy pipeline use an admin access key from three years ago?"],
    ["omar", "It just works, so nobody touched it. It's in the pipeline settings."],
    ["sara", "Long-lived keys leak through logs and forks. If that one leaks, someone owns our production account."]],
    { q: "What's the best fix?", choices: [
      ["Rotate the key once a year", false, "sara", "Better than nothing, but it's still a long-lived, powerful secret."],
      ["Use workload identity federation with short-lived, least-privilege credentials", true, "sara", "Exactly. No stored keys at all, and each deploy gets only the permissions it needs."],
      ["Keep the key in a comment in the repo so it's easy to find", false, "sara", "Never put secrets in code or repositories."]] });

  /* ---------------- Ethics & compliance ---------------- */
  talk("conduct", "Pressure and rationalisation", "Conversation: two deals short", ["tom", "maya"], "office", "Last day of the quarter", [
    ["tom", "Maya, it's the last day of the quarter and we're two deals short. My manager says just book next month's order now. Everyone does it."],
    ["maya", "That's moving revenue between periods. It makes our accounts false, even if the order is real."],
    ["tom", "But my bonus depends on it, and it's only a few days."],
    ["maya", "I get the pressure. But 'everyone does it' and 'just this once' are exactly the warning signs."],
    ["tom", "So what do I tell my manager?"],
    ["maya", "Be honest that you're not comfortable. If they insist, raise it with finance or the speak-up channel. No target is worth falsifying records."]]);
  talk("conduct", "Gifts and hospitality", "Conversation: the trip to Goa", ["kofi", "lucy"], "office", "Contract renewal week", [
    ["lucy", "Kofi, a supplier just invited me on an all-expenses trip to Goa. Their contract renewal is next week."],
    ["kofi", "That's generous. A bit too generous, given the timing."],
    ["lucy", "It would be a lovely break, though."]],
    { q: "What should Lucy do?", choices: [
      ["Accept, since she'll stay objective", false, "kofi", "Even if you stay objective, it looks like it could influence the renewal. That damages trust."],
      ["Politely decline, and record the offer in the gifts register", true, "kofi", "Exactly. Decline politely, log it, and let compliance know about the timing."],
      ["Accept, but pay for her own flights", false, "kofi", "It's still lavish hospitality from a supplier during a renewal. Decline it."]] });
  talk("coi", "Procurement and hiring decisions", "Conversation: the brother-in-law's bid", ["tom", "ananya"], "meeting", "Supplier selection week", [
    ["tom", "Ananya, I'm on the panel choosing our new IT supplier. It turns out my brother-in-law runs one of the bidders."],
    ["ananya", "Thanks for telling me. Have you said anything to the panel yet?"],
    ["tom", "Not yet. I'd still be totally fair, though."]],
    { q: "What should Tom do?", choices: [
      ["Stay on the panel and score fairly", false, "ananya", "Even if you're fair, others may see a conflict. That puts the whole decision at risk."],
      ["Disclose it and step back from the evaluation", true, "ananya", "Exactly. Disclose it through the declaration process and step back. That protects you and the decision."],
      ["Quietly give his relative's company a lower score", false, "ananya", "That's unfair too. The answer is disclosure, not secret adjustments."]] });
  talk("speakup", "How to raise a concern", "Conversation: the expense claims", ["jerry", "maya"], "cafe", "Quiet corner", [
    ["jerry", "Maya, I've noticed our team lead approving his own expense claims, some for dinners I'm sure were personal."],
    ["maya", "That doesn't sound right. Have you raised it?"],
    ["jerry", "I'm worried he'll find out it was me. And I don't have proof."]],
    { q: "What should Jerry do?", choices: [
      ["Stay quiet until he has proof", false, "maya", "You don't need proof. A good-faith concern is enough, and waiting lets it continue."],
      ["Use the speak-up channel, anonymously if he prefers", true, "maya", "Exactly. It's handled confidentially, and retaliation is never tolerated."],
      ["Confront the team lead in front of the team", false, "maya", "That could make things worse. Use the proper channels."]] });
  talk("abac", "Facilitation payments", "Conversation: 'speed money' at customs", ["nisha", "kofi"], "site", "Warehouse, day three of the delay", [
    ["nisha", "Kofi, our shipment's been stuck at customs for three days. The agent says a small 'speed money' payment will clear it today."],
    ["kofi", "How much?"],
    ["nisha", "Just five thousand rupees, in cash. He says everyone pays it."],
    ["kofi", "That's a facilitation payment, and our policy prohibits it everywhere, even where it's common."],
    ["nisha", "But the client is waiting."],
    ["kofi", "Ask for the official fee with a receipt, and report the request to compliance. We'll explain the delay to the client. Losing a day beats breaking the law."]]);
  talk("abac", "Third parties", "Conversation: the consultant who 'smooths things over'", ["tom", "harpreet"], "meeting", "New site project", [
    ["tom", "Harpreet, a consultant says he can smooth things over with the licensing department for our new site. He wants a twenty percent success fee, paid to an account in Dubai."],
    ["harpreet", "Who recommended him?"],
    ["tom", "Someone in the licensing department, actually."]],
    { q: "What should Tom do?", choices: [
      ["Hire him. The deadline is tight", false, "harpreet", "Recommended by an official, a huge success fee and an offshore account. Those are classic red flags."],
      ["Stop, and raise it with compliance before going further", true, "harpreet", "Exactly. Compliance needs to do due diligence. We're liable for what third parties do for us."],
      ["Pay the fee, but ask for an invoice", false, "harpreet", "An invoice doesn't make a bribe legal. Stop and talk to compliance."]] });
  talk("aml", "Know your customer", "Conversation: 'Open it today'", ["nisha", "jerry"], "office", "Onboarding team", [
    ["nisha", "Jerry, a new business customer wants their account opened today. They haven't sent the ownership documents yet."],
    ["jerry", "They're a big client. Can't we open it now and collect the documents later?"],
    ["nisha", "Not before KYC is complete. We need to know who really owns and controls the company."],
    ["jerry", "They said the owners prefer to stay private."],
    ["nisha", "Reluctance to share ownership is a red flag in itself. I'll explain politely what we need, and flag it to compliance."]]);
  talk("aml", "Tipping off", "Conversation: 'Why is my transfer delayed?'", ["raj", "maya"], "office", "Branch operations", [
    ["raj", "Maya, I reported a customer's transactions as suspicious yesterday. Now he's on the phone asking why his transfer is delayed."],
    ["maya", "What were you going to say?"],
    ["raj", "I thought I'd warn him that compliance is looking at it, to be fair to him."]],
    { q: "What should Raj tell the customer?", choices: [
      ["That compliance is investigating him", false, "maya", "That's tipping off, which is illegal. It could let the money disappear."],
      ["A neutral explanation, following compliance's guidance", true, "maya", "Exactly. Use the neutral explanation compliance provides, and say nothing about the report."],
      ["To move his money elsewhere quickly", false, "maya", "Never. That's tipping off, and it could make you part of the offence."]] });

  /* ---------------- Workplace & HR ---------------- */
  talk("posh", "Humour, banter and boundaries", "Conversation: the joke in the team chat", ["jerry", "tom", "sara"], "meeting", "After the team stand-up", [
    ["jerry", "Did you see the joke Rohan posted in the team chat about Neha's outfit? Hilarious."],
    ["sara", "I didn't find it funny. And Neha left the chat right after."],
    ["tom", "It was just banter, though, wasn't it?"],
    ["sara", "Banter stops being banter when it's about someone's body or clothes, and they clearly didn't welcome it."],
    ["jerry", "I laughed at it. I didn't really think."],
    ["tom", "Maybe we should check on Neha, and ask Rohan to take it down."],
    ["sara", "Yes. And if it carries on, Neha can go to the Internal Committee, and we'll support her."]]);
  talk("posh", "Being an active bystander", "Conversation: after the team dinner", ["maya", "tom"], "cafe", "The morning after", [
    ["maya", "Tom, at the team dinner last night, our manager kept touching Asha's shoulder. She looked really uncomfortable."],
    ["tom", "I noticed too. I didn't know what to do in the moment."],
    ["maya", "Neither did I. But it's not too late to help."]],
    { q: "What's a good thing for Maya and Tom to do now?", choices: [
      ["Nothing. It's not their business", false, "maya", "Staying silent sends the message that it's acceptable. Bystanders can make a real difference."],
      ["Check in privately with Asha, offer support, and share the Internal Committee details", true, "maya", "Exactly. We'll listen, let her decide what she wants to do, and tell her about the Internal Committee."],
      ["Post about it on social media", false, "maya", "That breaks confidentiality and could harm Asha. Support her privately instead."]] });
  talk("dei", "Inclusive meetings and communication", "Conversation: the quiet voice", ["lucy", "kofi", "sara"], "meeting", "Weekly product meeting", [
    ["lucy", "Okay team, let's wrap up. Great ideas from the usual suspects!"],
    ["sara", "Before we finish, Kofi hasn't had a chance to speak. Kofi, you mentioned an idea earlier?"],
    ["kofi", "Thanks, Sara. I think we're missing customers who use screen readers. Our new page has no captions or image descriptions."],
    ["lucy", "That's a really good point. I hadn't thought of it at all."],
    ["sara", "Let's add it to the plan, credited to Kofi. And next time I'll share the agenda early, so everyone can prepare."]]);
  talk("dei", "Microaggressions", "Conversation: 'Your English is amazing!'", ["lucy", "rahul"], "office", "Coffee point", [
    ["lucy", "Rahul, I told our new colleague her English was amazing, and she looked annoyed. I meant it as a compliment!"],
    ["rahul", "English is her first language. It can sound like you assumed it wasn't, because of how she looks."],
    ["lucy", "Oh no. I didn't mean that at all."]],
    { q: "What should Lucy do now?", choices: [
      ["Explain that she meant well, and move on", false, "rahul", "Explaining your intent can make her feel unheard. Focus on the impact."],
      ["Apologise briefly and sincerely, and learn from it", true, "rahul", "Exactly. A short, sincere apology goes a long way. What matters is how we respond."],
      ["Avoid her so it doesn't happen again", false, "rahul", "Avoiding her would make her feel excluded. Apologise, and keep building the relationship."]] });
  talk("safety", "If you discover a fire", "Conversation: smoke in the printer room", ["tom", "nisha"], "office", "Second floor", [
    ["nisha", "Tom, do you smell smoke? It's coming from the printer room."],
    ["tom", "There's smoke from the back of the big printer! I'll grab the water extinguisher."],
    ["nisha", "Wait, it's electrical. Water is dangerous on electrical fires. Raise the alarm first!"],
    ["tom", "Right. Pulling the alarm now, and calling 101."],
    ["nisha", "It's small, we're both trained, and the exit is behind us. Use the CO2 one: pull, aim at the base, squeeze, sweep."],
    ["tom", "It's out. But let's still evacuate, and let the fire brigade check it."]]);
  talk("safety", "Evacuation", "Conversation: 'Just one more email'", ["kofi", "sara"], "office", "Fire alarm sounding", [
    ["kofi", "Sara, the alarm's going off. I'm just going to finish this email and grab my laptop."],
    ["sara", "Kofi, leave it! An alarm means leave now."],
    ["kofi", "Okay, okay. The lift's right here, though. It's faster."]],
    { q: "What should Kofi do?", choices: [
      ["Take the lift. It's faster", false, "sara", "Never use lifts in a fire. They can stop, or fill with smoke."],
      ["Leave by the stairs and go to the assembly point", true, "sara", "Exactly. Stairs, close doors behind you, and stay at the assembly point until we're told it's safe."],
      ["Wait at his desk to see if it's a drill", false, "sara", "Treat every alarm as real. Leave immediately."]] });
  talk("aup", "AI tools at work", "Conversation: the email-writing extension", ["jerry", "maya"], "office", "Team area", [
    ["jerry", "Maya, I found a free browser extension that writes email replies for me. It just needs access to my work mailbox."],
    ["maya", "Has IT approved it?"],
    ["jerry", "No, but it's really popular."]],
    { q: "What should Jerry do?", choices: [
      ["Install it. Popular means safe", false, "maya", "Popular doesn't mean approved. It could read every email in your mailbox."],
      ["Ask IT to review it before connecting work accounts", true, "maya", "Exactly. If it's useful and safe, IT can approve it for everyone."],
      ["Use it on his personal account and forward work emails there", false, "maya", "Work emails shouldn't go to personal accounts. Ask IT first."]] });
  talk("aup", "Personal social media", "Conversation: the launch-party photo", ["omar", "jerry"], "office", "After the product launch", [
    ["omar", "Jerry, look at the team photo I'm posting from the launch party!"],
    ["jerry", "Nice! Wait, zoom in. The whiteboard behind us has next quarter's pricing on it."],
    ["omar", "Oh. And Priya's badge is clearly visible too."],
    ["jerry", "Maybe crop it, or pick the one by the window. Attackers love photos like that."],
    ["omar", "Good catch. Posting the window one. And I'll make it clear these are my own views."]]);
})();
