**The problem.** A voice assistant for India has to answer in the user's own voice, including in languages the user
never recorded. Its written replies mix Hindi or Tamil with English and are full of amounts, dates, account numbers
and names, so it also has to read them correctly. Open tools fall short: Bhojpuri has almost no transcribed speech,
asking a large language model (LLM) to rewrite each reply for speech takes seconds and sometimes changes a number,
and standard quality checkers rate machine speech above real recordings on Indian data.

**What we built.** Four connected parts, all from open models:

1. **Reading replies aloud correctly (our main contribution).** A trained tagger marks every number, code and name
   in a reply. Then a book of written rules decides how each one is said, for example "₹10,000" in a Hindi reply as
   "दस हज़ार रुपये" (ten thousand rupees). No LLM rewrites the reply. A small open model is asked only about the rare
   piece that no rule covers. It takes about **20 milliseconds per reply, against 2.3 seconds** for the LLM baseline the
   organisers specified.
2. **Speech data for Bhojpuri.** The Vaani collection has 489.9 hours of spontaneous Bhojpuri speech, and only 26.6
   hours of it are transcribed. Our pipeline filters and transcribes it into 202,497 audio–text pairs (374.3 hours),
   15 times the audio of the baseline recipe, while keeping at least 93% of the speakers. The same code also handles
   three other languages.
3. **Your voice in other languages.** From a 30-second recording, the system speaks Hindi, Tamil, Indian English and
   Bhojpuri in the user's voice. On 720 test items, the share of misheard characters in Bhojpuri falls from 22.4% to
   19.9% compared with the standard zero-shot model.
4. **An automatic judge of speech.** It scores Hindi and Tamil machine speech for naturalness, speaker similarity and
   pronunciation. It listens to the speech itself, not to the recording equipment or the intended text.

**What we found.**

- **Reading replies (Part 3).** We checked the 50 replies the organisers released against their answers, the lists of
  accepted ways to say each amount, date, time and code, with an open model judging readings not on the lists. Ours
  said 93.0% of these facts right in the text sent to the voice, against 76.6% for the LLM baseline. Counting only
  word-for-word matches with the lists, names included, ours scores 65.8% against 39.5%. Our wording is the same every
  time we run it. The baseline's wording changed on 6 to 9 of the 50 replies between repeated runs.
- **Speech judge (Part 4).** On four recording collections it had never seen, telling real speech from machine speech
  improves from 0.15 to 0.91 on a 0-to-1 scale (0.5 is a coin flip; the standard tool's 0.15 means it is mostly
  backwards). Recognising the same speaker across different recordings goes from 42.8% to 85.6%.
- **Cloned voice (Part 2).** On the organisers' released test, the cloned voice gets full marks for sounding like the
  speaker, and so does the baseline. Our gain in how easily it is understood is too small to be certain on 75 items.
- **Where it still fails.** Feet and inches, like 4'10", are still read as bare numbers. The official verdict comes from
  the organisers' listening tests, which we cannot run ourselves.

**One example.** A clinic's reply says: *"Doctor Meera ne aapko Paracetamol 500 mg din mein 3 baar … lene ko kaha hai.
Bukhaar 101.5°F se zyada ho to turant clinic aayein"* (take Paracetamol 500 mg three times a day; if the fever goes
above 101.5°F, come to the clinic at once). The LLM baseline turned the temperature into "one hundred and fifteen
degrees", a wrong and alarming number. Our system said "साढ़े एक सौ एक डिग्री फ़ारेनहाइट" (one hundred and one and a half
 degrees Fahrenheit), in 74 milliseconds. Both were spoken in the same cloned voice.
