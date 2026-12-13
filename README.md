<div align="center">

# Final Say (Son Karar)

**Workshop on generative artificial intelligence in administrative processes: use, limits and responsibility**

*A live board game for the projector and the phones: a room of managers bets on the next token, builds prompts together, hunts for errors in documents written by a deterministic generative AI simulator and watches the consequences of its decisions*

![First version](https://img.shields.io/badge/first%20version-December%202026-566A73)
![Format](https://img.shields.io/badge/format-2--hour%20live%20workshop-1F5F8B)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Turkish-1F5F8B)
![Delivery](https://img.shields.io/badge/delivery-in%20person%2C%20phones%20%2B%20projector-0E7A78)
![Content](https://img.shields.io/badge/content-CC%20BY%204.0-555555)
![Code](https://img.shields.io/badge/code-MIT-555555)

**This workshop is updated in line with current developments in the field. First version: December 2026.**

**Prof. Dr. Utku Kose**

Full Professor, Department of Computer Engineering, Süleyman Demirel University, Isparta, Türkiye  
Founding Director, AI Application and Research Center (YAZEM), Süleyman Demirel University  
Head of the Computer Science Division, Department of Computer Engineering, Süleyman Demirel University  
Additional affiliations: University of North Dakota (USA), Universidad Panamericana (Mexico City, Mexico), Vel Tech University (Chennai, India)  
IEEE Senior Member, ACM Professional Member

[ORCID 0000-0002-9652-6415](https://orcid.org/0000-0002-9652-6415) | [utkukose.com](https://www.utkukose.com) | [github.com/utkukose](https://github.com/utkukose)

[utkukose@sdu.edu.tr](mailto:utkukose@sdu.edu.tr) | [utku.kose@und.edu](mailto:utku.kose@und.edu) | [ukose@up.edu.mx](mailto:ukose@up.edu.mx) | [utkukose@gmail.com](mailto:utkukose@gmail.com)

**[Open the application](https://utkukose.github.io/final-say-NB-workshop/)** | [Try it alone](https://utkukose.github.io/final-say-NB-workshop/solo.html) | [Türkçe README](README_TR.md)

</div>

## About the workshop

Final Say is a two-hour, in-person workshop for academic and administrative managers. It covers three questions about generative artificial intelligence (AI) in administrative work. Where can it be used? Where are its limits? Who is responsible for the result?

The workshop runs entirely in this application and is played like a board game on a committee table. Participants join with their phones by scanning a QR code, choose their role (academic or administrative manager) and receive a character of their own, generated from their pseudonym with a wide range of skin tones, hair styles and colours, glasses and beards, including some unusual, abstract characters. The characters take seats in two mixed teams, Purple and Yellow. Each role is split evenly between the teams as people join, so the competition stays fair whatever the mix of the room. They bet on the next token on Kalem's Wheel, sort administrative tasks by risk, vote on the instructions of a prompt and flag suspicious sentences in AI-written documents. For each document, they also choose one decision: sign, edit, reject or ask an expert. Fictional staff of the university bring the cases and the crises, and Kalem itself appears as a fast and always confident character.

Every answer window has a countdown. Points, ranks and streaks appear on the phones after each activity, together with badges. Standings with a podium, the biggest climbers and a tug of war between the two teams follow the scored activities. A delayed crisis arrives as an event card, and the session ends with a quick final round, "Myth or fact?", and a final podium. The projector plays short sound effects, which the presenter can turn off.

The documents are written by **Kalem**, a deterministic generative AI simulator built for the workshop. Kalem uses no language model and sends no data anywhere. It imitates how a language model writes, token by token, and produces realistic errors when the prompt invites them. The same prompt, temperature and seed value always give the same text, so every phone in the room reproduces the projector's document exactly.

All institutions, people, companies and numbers in the scenarios are fictional. The legal references are limited to published and binding texts: Turkish Law No. 6698 on personal data [3], two published documents of the Turkish Personal Data Protection Authority [1, 2], the Constitution of the Republic of Türkiye [5] and, as an international reference, the EU Artificial Intelligence Act [4].

## Use in other courses

The application and its content can be used at any level, in any course or in-service training, with attribution. Errors and suggestions can be reported through the issues section of the repository.

## A look inside

The screens below come from a rehearsal with 60 synthetic participants. Synthetic answers are used only for rehearsal and testing.

| | |
|---|---|
| ![Joining](screenshots/en/presenter-join.jpg) **Taking a seat.** Each participant chooses a role and receives a character. The characters drop into two mixed teams that split each role evenly. | ![Kalem's Wheel](screenshots/en/presenter-wheel.jpg) **Kalem's Wheel.** The room bets on the next token. The slices are Kalem's probabilities at the round's temperature, and the wheel decides. |
| ![Meet Kalem](screenshots/en/presenter-kalem-intro.jpg) **Meet Kalem.** The first lecture scene introduces Kalem, the institution's AI tool, which is fast and always sure of itself. | ![A case arrives](screenshots/en/presenter-case-brief.jpg) **A case arrives.** A fictional member of staff brings each case. Here the deputy director wants Kalem to draft the letter. |
| ![Task map](screenshots/en/presenter-task-map.jpg) **Task map.** Twelve administrative tasks are sorted by risk. The reveal shows the reference zones and the tasks that split the room. | ![Standings](screenshots/en/presenter-standings.jpg) **Standings.** A podium, the biggest climbers and a tug of war between the two teams follow the scored activities. |
| ![Prompt vote](screenshots/en/presenter-prompt-vote.jpg) **Building the prompt.** The room votes on instructions, tone and temperature before the countdown ends. | ![Kalem writing](screenshots/en/presenter-kalem-writing.jpg) **Kalem writes.** Tokens stream onto the page while a panel shows the candidates for the next token and their probabilities. |
| ![Error hunt](screenshots/en/presenter-error-hunt.jpg) **Error hunt.** Every flag from a phone tints the sentence on the projector, so the room sees its own red pen. | ![Reveal](screenshots/en/presenter-reveal.jpg) **Reveal.** Errors are explained, catch rates are compared by group and the room's decision is stamped on the document. |
| ![Masking](screenshots/en/presenter-masking.jpg) **Masking before sending.** The reveal shows how often direct identifiers and special categories of data were masked. | ![Event card](screenshots/en/presenter-event-card.jpg) **Event card.** A crisis turns over on the table. Which crisis arrives depends on whether the room signed a flawed document. |
| ![Final round](screenshots/en/presenter-final-round.jpg) **Final round.** "Myth or fact?" statements with a countdown, a stamp, the explanation and the fastest correct answer. | ![Results](screenshots/en/presenter-results.jpg) **Final podium.** The final ranking, the tug of war, a comparison of academic and administrative managers and the profile of the room close the session. |

| | | | |
|---|---|---|---|
| ![Phone bet](screenshots/en/phone-wheel-bet.jpg) | ![Phone points](screenshots/en/phone-points.jpg) | ![Phone hunt](screenshots/en/phone-error-hunt.jpg) | ![Phone results](screenshots/en/phone-results.jpg) |
| Betting on the next token | Points, rank and streak | Hunting errors | Profile and badges |

## Who the workshop is for

The workshop is designed for academic managers (deans, directors, heads of department) and administrative managers (heads of administrative departments, faculty secretaries, branch managers). No technical background is assumed. A phone with a camera and a web browser is enough to take part.

## Learning outcomes

By the end of the workshop, participants are expected to explain how a generative AI model produces text and why fluent text can still be wrong. They should be able to distinguish tasks that AI can draft, tasks where it may only support a human decision and tasks where it should not be used. They should also be able to recognise hallucination, bias, disclosure of personal data, sycophancy and prompt injection in an AI-written document. Finally, they should be able to explain why responsibility for a signed document stays with people and the institution.

## How the session works

| Section | Activity | Live data on the projector | Minutes |
|---|---|---|---|
| Opening | Cover, joining by QR code, three polls, trust thermometer | Characters on two team benches, poll bars by group, trust histogram | 12 |
| Use | How generative AI writes, Kalem's Wheel (three rounds), where it helps, task map, standings, risk-based view | Token probabilities, wheel slices and the room's guesses, task distribution, podium | 28 |
| Limits | Five limits, Case 1 (official letter), standings, five seeds, break, data protection, masking, Case 2 (supplier e-mail), standings | Prompt votes, error heat map, decisions, catch rates, masking rates, podium and climbers | 54 |
| Responsibility | Event card (delayed crisis), sharing responsibility, six questions before signing | Crisis poll, average responsibility by party | 15 |
| Closing | Final round "Myth or fact?", trust thermometer again, results, thanks | Answers and fastest correct answers, trust before and after, final podium, roles compared, profiles | 11 |

Each participant leaves with a personal *unit AI compass*: their own task map, their profile, their badges and six questions to ask before signing. It can be printed or saved as a PDF from the phone.

## How points are earned

| Activity | Points | Badge |
|---|---|---|
| Kalem's Wheel | +10 if the wheel stops on the chosen token, +5 for choosing the most likely token | Probability Reader: the most likely token in two rounds |
| Task map | +10 for each task placed in its reference zone | Risk Mapper: at least 10 of 12 tasks |
| Error hunt | +20 for each error caught, −5 for each false flag, and points for the decision (on a flawed text: edit or expert +15, reject +5, sign −20) | One badge for each kind of error caught, such as Hallucination Hunter |
| Masking | +5 for each item that must be masked, +5 more for special categories of data, −3 for each unnecessary mask | Privacy Shield: everything required and nothing else |
| Sharing responsibility | +10 for giving the AI tool 5 points or fewer | Decision Ownership |
| Final round | +10 for a correct answer and up to +10 more for speed | Myth Buster: at least 5 of 6 |
| Any five scored activities in a row with points | | Unbroken Streak |

Speed earns points only in the final round. In the error hunt and the other activities, careful work is rewarded, which matches the message of the workshop.

## Kalem: a deterministic generative AI simulator

Kalem writes each document from a plan. For every sentence, it chooses among competing *modes*, such as a citation taken from the attached directive or a plausible but invented one. The weight of each mode depends on the prompt. For critical tokens such as dates, numbers and article numbers, it samples from a probability distribution that the temperature reshapes. All draws come from a seeded pseudo-random generator, and the language only affects the final wording. As a result, the Turkish and English versions of a document contain the same errors in the same sentences.

| Failure mode | More likely when | Less likely when |
|---|---|---|
| Hallucination (invented article, invented comparison) | The source text is missing, the prompt demands a citation | The source text is attached, the prompt asks to flag uncertainty |
| Number or date error | The temperature is high | The temperature is low |
| Outdated information | The source text is missing | The source text is attached |
| Disclosure of personal or health data | The prompt gives the full staff table | The prompt asks for masking and for necessary information only |
| Biased assessment through proxies | No fairness instruction | The prompt limits the assessment to the posted criteria |
| Sycophancy | The manager adds an opinion to the prompt | No opinion in the prompt |
| Prompt injection | The e-mail is summarised without precautions | The prompt marks the e-mail as data and forbids following its instructions (the risk remains) |
| Overclaiming | Persuasive tone, high temperature | Formal tone, uncertainty instruction |

The five scenarios together allow more than 1.36 million distinct texts in each language. Kalem's Wheel uses the same softmax and temperature on a single token, so the room can see how the probabilities become slices of the wheel. After a reveal, the presenter can also show a counterfactual run. It uses the same seed value with every instruction added, or with none if the room had already chosen them all.

## Architecture and privacy

- `docs/` holds the web application. It is plain HTML, CSS and JavaScript and is published with GitHub Pages.
- `server/` holds a small FastAPI application. It connects the projector and the phones through WebSockets and serves the same web application.
- The phones need only the parameters of a document (scenario, instructions, tone, temperature and seed value). Each phone generates the document itself and checks a hash against the projector's version.
- Comparisons between academic and administrative managers appear only when both groups have at least five participants, so that no one is singled out.
- No name, e-mail address or password is requested. Participants receive random pseudonyms such as *Careful Seal 27*. The server keeps answers only in memory and forgets a room ten hours after it was created.
- The server closes each answer window when its countdown ends, with a short grace period.
- Sound effects are synthesised in the browser. No audio file is loaded.
- If the live server cannot be reached, the projector switches to an offline room mode and the room votes by show of hands.

## Running the materials

- **Alone, in the browser:** [solo.html](https://utkukose.github.io/final-say-NB-workshop/solo.html) offers the Kalem lab, the task map and the masking exercise without a server.
- **Live session:** open `present.html` on the presenter's computer and project it. The top bar shows the room code. Participants scan the QR code or open `join.html` and type the code. The session is run from the keyboard. `→`, `Space` or `PageDown` moves forward, `←` or `PageUp` returns to the previous activity and `Shift + ←` goes back one step. A presentation clicker therefore works as well. `S` completes the streaming at once. In demonstrations, `T` changes the temperature and `N` changes the seed value. On the brief of a case, keys `1` to `5` choose the scenario. After a reveal, `C` opens the counterfactual comparison. `+` adds 15 seconds to the countdown and `M` turns the sound on or off. `Q` shows the join code, `L` switches the language, `F` toggles full screen, `H` lists the keys and `X` resets the room.
- **Server:** `docker compose up -d --build` starts the server on `127.0.0.1:8091`. A reverse proxy publishes it over HTTPS. See [deploy/DEPLOY.md](deploy/DEPLOY.md).
- **Local test:** `pip install -r server/requirements.txt` and `python -m uvicorn server.app:app --port 8091`, then open `http://localhost:8091/present.html`.
- **Rehearsal:** `python tools/loadtest.py --base http://localhost:8091 --room <code> --n 60` adds synthetic participants. Synthetic answers must never be presented to an audience as real data.

## Citing this workshop

Kose, U. (2026). *Final Say (Son Karar): A live, gamified workshop on generative AI in administrative processes* [Workshop materials and software]. GitHub. https://github.com/utkukose/final-say-NB-workshop

## License

The characters are generated with DiceBear from the Personas designs by Draftbit, licensed under CC BY 4.0. The code is released under the MIT License (`LICENSE`). The workshop content is released under the Creative Commons Attribution 4.0 International License (`LICENSE-CONTENT`). Third-party components and their licenses are listed in `THIRD_PARTY_NOTICES.md`.

## References cited on this page

[1] Kişisel Verileri Koruma Kurumu. (2025, November 24). *Üretken Yapay Zekâ ve Kişisel Verilerin Korunması Rehberi (15 Soruda)* [Guide on generative AI and the protection of personal data, in 15 questions]. https://www.kvkk.gov.tr/Icerik/8547/uretken-yapay-zeka-ve-kisisel-verilerin-korunmasi-rehberi-15-soruda

[2] Kişisel Verileri Koruma Kurumu. (2026, March 5). *İş Yerlerinde Üretken Yapay Zekâ Araçlarının Kullanımı* [Use of generative AI tools in workplaces]. https://www.kvkk.gov.tr/Icerik/8674/is-yerlerinde-uretken-yapay-zeka-araclarinin-kullanimi

[3] Law No. 6698 on the Protection of Personal Data (Kişisel Verilerin Korunması Kanunu). *Resmî Gazete*, No. 29677, 7 April 2016. https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5

[4] Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). *Official Journal of the European Union*, 12 July 2024. http://data.europa.eu/eli/reg/2024/1689/oj

[5] Constitution of the Republic of Türkiye (Türkiye Cumhuriyeti Anayasası), Law No. 2709, Articles 125 and 129. https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2709&MevzuatTur=1&MevzuatTertip=5

## Human-AI collaboration

This workshop was developed through human-AI collaboration. Human intellectual knowledge and expertise are the fundamental starting point of the workshop. The workshop author guides and supervises every stage of its development. The final version is presented only after the workshop author's review and approval.

<div align="center">

**Prof. Dr. Utku Kose**

Full Professor, Department of Computer Engineering, Süleyman Demirel University, Isparta, Türkiye  
Founding Director, AI Application and Research Center (YAZEM), Süleyman Demirel University  
Head of the Computer Science Division, Department of Computer Engineering, Süleyman Demirel University  
Additional affiliations: University of North Dakota (USA), Universidad Panamericana (Mexico City, Mexico), Vel Tech University (Chennai, India)  
IEEE Senior Member, ACM Professional Member

[ORCID 0000-0002-9652-6415](https://orcid.org/0000-0002-9652-6415) | [utkukose.com](https://www.utkukose.com) | [github.com/utkukose](https://github.com/utkukose)

</div>

## Acknowledgments

This workshop and its application were prepared for an in-service training for academic and administrative managers in December 2026. The author thanks the participants of the training, whose answers and decisions give the workshop its live data.
