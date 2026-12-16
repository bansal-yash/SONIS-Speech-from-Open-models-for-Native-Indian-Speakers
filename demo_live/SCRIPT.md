# Demo script: Team 8511 live demo (22 steps, about 4 minutes)

Press `→` to move to the next step and Space to play or pause audio. The step number is shown in the URL (`#0` to `#21`).
**Bold** = say it. *Italics* = do it.

---

## Part 2: one voice, three languages

**#0: Hindi enrollment (10.5 s)**
*Press Space and let the whole clip play.*
**"This is our only input: about ten seconds of one person speaking Hindi. Listen to the voice, because that's what
we'll keep. Everything you hear next is generated from this one recording."**

**#1: Hindi → Bhojpuri (5.4 s)**
**"First, Bhojpuri. This speaker never recorded a word of Bhojpuri."**
*Play.*
**"Same voice, Bhojpuri words and pronunciation. Two parts make this possible. Part 1's pipeline built 374 hours of clean
Bhojpuri training data from Vaani. Part 2 borrows the pronunciation from the closest native speaker, converted into
this voice."**

**#2: Hindi → Hindi (7.3 s)**
**"Now the enrollment's own language, casual Hindi with English words mixed in, like 'call' and 'office'."**
*Play.*
**"The English words stay English, and the voice stays the same."**

**#3: Hindi → Tamil (5.9 s)**
**"And Tamil, a different script and a different language family."**
*Play.*
**"Three languages, one voice, and none of it recorded by the speaker."**

---

## Part 3: from a typed reply to spoken words

**#4: Reply 1, raw text (shopping)**
**"This is a typical agent reply: Hindi, English, rupee amounts, a percentage and an abbreviation all in one line. A voice
model can't read '₹18,999' or 'EMI' correctly as written. Our frontend decides how every piece should be said."**

**#5: Tags**
**"One pass of our tagger marks every span: its class (money, measure, letters), its type, and its language. Plain words
are left alone."**

**#6: ₹18,999 (MONEY)**
**"For each span, rules write the words. The rule chain on the left parses it, the middle shows the value it
understood, 18,999 rupees, and the right is what gets spoken: 'अठारह हज़ार नौ सौ निन्यानवे रुपये'. Rules write every
number, so no model can make one up."**

**#7: 10% (MEASURE)**
**"Ten percent: 'दस प्रतिशत'."**

**#8: ₹17,099 (MONEY)**
**"The second amount, 'सत्रह हज़ार निन्यानवे रुपये'. Every digit is kept."**

**#9: 6 महीने (MEASURE)**
**"A number with a Hindi unit, read as 'छह महीने'."**

**#10: EMI (LETTERS)**
**"EMI is an acronym, so it's spelled out letter by letter in English: E M I."**

**#11: Reply 1, final (22.6 ms)**
**"The full spoken text. Rewritten spans are highlighted, and the colour shows Hindi or English. The whole frontend
took 23 milliseconds."**
*Play.*
**"And here it is in the Part 2 voice."**

**#12: Reply 2, raw text (bank alert)**
**"A harder one: a bank alert with a name, an abbreviation, a masked account number, a date, an amount in lakhs with
paise, and a helpline number."**

**#13: Tags**
**"Six spans: a name, a short form, an ID, a date, money and a phone number."**

**#14: Rahul (NAME)**
**"Names don't go through grammar rules. The name reader looks them up in our gazetteer of about 80,000 spellings from
Wikipedia, so Rahul is written 'राहुल' for the voice."**

**#15: A/c (SHORT)**
**"'A/c' could mean several things. Our short-form reader looks at the sentence and picks 'Account'."**

**#16: XX7731 (ID)**
**"A masked account number is read character by character: X X seven seven three one."**

**#17: 03/01/2025 (DATETIME)**
**"Dates are read day-month-year, the Indian convention: 'तीन जनवरी दो हज़ार पच्चीस'."**

**#18: ₹1,25,000.75 (MONEY)**
**"Indian digit grouping and paise: 'एक लाख पच्चीस हज़ार रुपये पचहत्तर पैसे'. No LLM touches this number."**

**#19: 1800-11-2211 (PHONE)**
**"A helpline number keeps its written groups, four-two-four, so a listener can write it down."**

**#20: Reply 2, final (140.2 ms)**
**"The full spoken reply. This one took 140 milliseconds, more than the first, because it uses the name reader and the
short-form reader. Our median over the 50 released replies is about 20 milliseconds, against 2.3 seconds for the LLM
baseline."**
*Play.*

**#21: Thank you**
**"That's SONIS: Part 1's data, Part 2's voice and Part 3's text, all from open models. Thank you. We're happy to take
questions."**

---

## Quick answers if a judge asks
- **Why is reply 2 slower (140 ms)?** It's longer and uses two extra readers, for the name and the short form. The 20 ms
  figure is the median over the 50 released replies. The 90th percentile is 107 ms.
- **Why 3 January and not 1 March?** The rule book reads numeric dates day-month-year, the Indian convention.
- **Is a model making up the numbers?** No. Rules write every digit. The LLM fallback is called only for spans the rules
  can't parse, and a phone number, ID, e-mail or name never reaches it.
- **Is the enrollment from the test set?** Check with the Part 2 team which speaker and clip this is before the demo.
