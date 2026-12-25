// Bilingual plain-language glossary + rewrite-rule knowledge base.
//
// Each entry is one "difficult term" the model knows about:
//   term    – how it is shown in the UI
//   plain   – the plainer word or phrase
//   why     – a one-line explanation (English; shown for both languages)
//   whyKo   – optional Korean explanation (shown for Korean documents)
//   pattern – global RegExp that finds the term in a sentence (also used by the rewriter)
//   to      – replacement used by the rule-based rewriter (string or function)
//   noRule  – true when the term should be explained but never auto-replaced
//
// The rewriter applies entries in array order, so longer / more specific phrases
// must come before the shorter fragments they contain.

const w = (s) => new RegExp(`\\b${s}\\b`, 'gi');

// ───────────────────────────── English ─────────────────────────────

export const EN_ENTRIES = [
  // multi-word phrases first
  { id: 'en-pursuant-to', term: 'pursuant to', plain: 'under', why: '"Pursuant to" is legal writing for "under" or "following".', pattern: w('pursuant to'), to: 'under' },
  { id: 'en-notwithstanding-the-foregoing', term: 'notwithstanding the foregoing', plain: 'even so', why: '"Notwithstanding the foregoing" means "even so" or "despite the above".', pattern: w('notwithstanding the foregoing'), to: 'Even so,' },
  { id: 'en-notwithstanding-provision', term: 'notwithstanding any provision herein to the contrary', plain: 'even if this document says otherwise', why: 'A long way of saying "even if this document says otherwise".', pattern: w('notwithstanding any provision herein to the contrary'), to: 'even if this document says otherwise' },
  { id: 'en-notwithstanding', term: 'notwithstanding', plain: 'even if', why: '"Notwithstanding" means "even if" or "despite".', pattern: w('notwithstanding'), to: 'even if' },
  { id: 'en-in-the-event-that', term: 'in the event that', plain: 'if', why: '"In the event that" is a longer way to say "if".', pattern: w('in the event that'), to: 'if' },
  { id: 'en-in-the-event-of', term: 'in the event of', plain: 'if there is', why: '"In the event of" means "if there is".', pattern: w('in the event of'), to: 'if there is' },
  { id: 'en-prior-to', term: 'prior to', plain: 'before', why: '"Prior to" means "before".', pattern: w('prior to'), to: 'before' },
  { id: 'en-subsequent-to', term: 'subsequent to', plain: 'after', why: '"Subsequent to" means "after".', pattern: w('subsequent to'), to: 'after' },
  { id: 'en-in-accordance-with', term: 'in accordance with', plain: 'under', why: '"In accordance with" means "under" or "following".', pattern: w('in accordance with'), to: 'under' },
  { id: 'en-in-compliance-with', term: 'in compliance with', plain: 'following', why: '"In compliance with" means "following".', pattern: w('in compliance with'), to: 'following' },
  { id: 'en-in-lieu-of', term: 'in lieu of', plain: 'instead of', why: '"In lieu of" means "instead of".', pattern: w('in lieu of'), to: 'instead of' },
  { id: 'en-with-respect-to', term: 'with respect to', plain: 'about', why: '"With respect to" means "about".', pattern: w('with respect to'), to: 'about' },
  { id: 'en-in-regard-to', term: 'in regard to', plain: 'about', why: '"In regard to" means "about".', pattern: w('in regard to'), to: 'about' },
  { id: 'en-in-order-to', term: 'in order to', plain: 'to', why: '"In order to" just means "to".', pattern: w('in order to'), to: 'to' },
  { id: 'en-for-the-purpose-of-providing', term: 'for the purpose of providing', plain: 'to provide', why: '"For the purpose of providing" just means "to provide".', pattern: w('for the purpose of providing'), to: 'to provide' },
  { id: 'en-for-the-purpose-of', term: 'for the purpose of', plain: 'for', why: '"For the purpose of" just means "for" or "to".', pattern: w('for the purpose of'), to: 'for' },
  { id: 'en-for-the-purposes-of', term: 'for the purposes of', plain: 'for', why: '"For the purposes of" means "for".', pattern: w('for the purposes of'), to: 'for' },
  { id: 'en-no-later-than', term: 'no later than', plain: 'by', why: '"No later than" means "by".', pattern: w('no later than'), to: 'by' },
  { id: 'en-on-or-before', term: 'on or before', plain: 'by', why: '"On or before" means "by".', pattern: w('on or before'), to: 'by' },
  { id: 'en-as-soon-as-practicable', term: 'as soon as practicable', plain: 'as soon as possible', why: '"Practicable" means "possible".', pattern: w('as soon as practicable'), to: 'as soon as possible' },
  { id: 'en-at-this-time', term: 'at this time', plain: 'now', why: '"At this time" means "now".', pattern: w('at this time'), to: 'now' },
  { id: 'en-in-the-amount-of', term: 'in the amount of', plain: 'for', why: '"In the amount of" means "for".', pattern: w('in the amount of'), to: 'for' },
  { id: 'en-during-the-period-of', term: 'during the period of', plain: 'during', why: '"During the period of" just means "during".', pattern: w('during the period of'), to: 'during' },
  { id: 'en-please-be-advised-that', term: 'please be advised that', plain: '', why: '"Please be advised that" adds nothing. Say it directly.', pattern: w('please be advised that'), to: '' },
  { id: 'en-are-hereby-advised-that', term: 'are hereby advised that', plain: 'should know that', why: '"Are hereby advised that" just means "should know that".', pattern: w('are hereby advised that'), to: 'should know that' },
  { id: 'en-is-hereby-advised-that', term: 'is hereby advised that', plain: 'should know that', why: '"Is hereby advised that" just means "should know that".', pattern: w('is hereby advised that'), to: 'should know that' },
  { id: 'en-it-should-be-noted-that', term: 'it should be noted that', plain: '', why: '"It should be noted that" adds nothing. Say it directly.', pattern: w('it should be noted that'), to: '' },
  { id: 'en-shall-be-required-to', term: 'shall be required to', plain: 'must', why: '"Shall be required to" is a long way to say "must".', pattern: w('shall be required to'), to: 'must' },
  { id: 'en-are-required-to', term: 'are required to', plain: 'must', why: '"Are required to" is a long way to say "must".', pattern: w('are required to'), to: 'must' },
  { id: 'en-is-required-to', term: 'is required to', plain: 'must', why: '"Is required to" is a long way to say "must".', pattern: w('is required to'), to: 'must' },
  { id: 'en-shall-be-entitled-to', term: 'shall be entitled to', plain: 'may', why: '"Shall be entitled to" means "may" or "can".', pattern: w('shall be entitled to'), to: 'may' },
  { id: 'en-shall-have-the-right-to', term: 'shall have the right to', plain: 'can', why: '"Shall have the right to" means "can".', pattern: w('shall have the right to'), to: 'can' },
  { id: 'en-have-the-right-to', term: 'have the right to', plain: 'can', why: '"Have the right to" means "can".', pattern: w('have the right to'), to: 'can' },
  { id: 'en-has-the-right-to', term: 'has the right to', plain: 'can', why: '"Has the right to" means "can".', pattern: w('has the right to'), to: 'can' },
  { id: 'en-shall-not', term: 'shall not', plain: 'must not', why: '"Shall not" means "must not".', pattern: w('shall not'), to: 'must not' },
  { id: 'en-shall', term: 'shall', plain: 'must', why: '"Shall" is legal wording for "must".', pattern: w('shall'), to: 'must' },
  { id: 'en-provided-that', term: 'provided that', plain: 'if', why: '"Provided that" means "if".', pattern: w('provided that'), to: 'if' },
  { id: 'en-hereby', term: 'hereby', plain: '', why: '"Hereby" is old legal filler and can almost always be dropped.', pattern: w('hereby'), to: '' },
  { id: 'en-hereinafter', term: 'hereinafter', plain: 'below', why: '"Hereinafter" means "from here on" or "below".', pattern: w('hereinafter'), to: 'below' },
  { id: 'en-herein', term: 'herein', plain: 'in this document', why: '"Herein" means "in this document".', pattern: w('herein'), to: 'in this document' },
  { id: 'en-thereof', term: 'thereof', plain: 'of it', why: '"Thereof" means "of it" or "of them".', pattern: w('thereof'), to: 'of it' },
  { id: 'en-therein', term: 'therein', plain: 'in it', why: '"Therein" means "in it".', pattern: w('therein'), to: 'in it' },
  { id: 'en-aforementioned', term: 'aforementioned', plain: 'this', why: '"Aforementioned" means "named earlier" — usually just "this".', pattern: w('(?:the\\s+)?aforementioned'), to: 'this' },
  { id: 'en-such', term: 'such', plain: 'this', why: '"Such" as a determiner is often just "this" or "these".', pattern: /\bsuch(?=\s+(?!as\b))/gi, to: 'this', skip: true },
  { id: 'en-utilize', term: 'utilize', plain: 'use', why: '"Utilize" means "use".', pattern: w('utili[sz]e[ds]?'), to: (m) => (/d$/i.test(m) ? 'used' : /s$/i.test(m) ? 'uses' : 'use') },
  { id: 'en-utilization', term: 'utilization', plain: 'use', why: '"Utilization" means "use".', pattern: w('utili[sz]ation'), to: 'use' },
  { id: 'en-commencement', term: 'commencement', plain: 'start', why: '"Commencement" means "start".', pattern: w('commencement'), to: 'start' },
  { id: 'en-commence', term: 'commence', plain: 'start', why: '"Commence" means "start".', pattern: w('commence[sd]?'), to: (m) => (/d$/i.test(m) ? 'started' : /s$/i.test(m) ? 'starts' : 'start') },
  { id: 'en-termination', term: 'termination', plain: 'end', why: '"Termination" means "end".', pattern: w('termination'), to: 'end' },
  { id: 'en-terminate', term: 'terminate', plain: 'end', why: '"Terminate" means "end".', pattern: w('terminate[sd]?'), to: (m) => (/d$/i.test(m) ? 'ended' : /s$/i.test(m) ? 'ends' : 'end') },
  { id: 'en-endeavor', term: 'endeavor', plain: 'try', why: '"Endeavor" means "try".', pattern: w('endeavou?r'), to: 'try' },
  { id: 'en-approximately', term: 'approximately', plain: 'about', why: '"Approximately" means "about".', pattern: w('approximately'), to: 'about' },
  { id: 'en-sufficient', term: 'sufficient', plain: 'enough', why: '"Sufficient" means "enough".', pattern: w('sufficient'), to: 'enough' },
  { id: 'en-remuneration', term: 'remuneration', plain: 'pay', why: '"Remuneration" means "pay".', pattern: w('remuneration'), to: 'pay' },
  { id: 'en-reimburse', term: 'reimburse', plain: 'pay back', why: '"Reimburse" means "pay back".', pattern: w('reimburse[sd]?'), to: 'pay back' },
  { id: 'en-indemnify', term: 'indemnify', plain: 'pay back losses to', why: '"Indemnify" means "pay someone back for their losses".', pattern: w('indemnif(?:y|ies|ied)'), to: 'pay back losses to' },
  { id: 'en-liability', term: 'liability', plain: 'legal responsibility', why: '"Liability" means "legal responsibility" — what you must pay for.', pattern: w('liabilit(?:y|ies)'), to: 'legal responsibility' },
  { id: 'en-warrant', term: 'warrant', plain: 'promise', why: '"Warrant" (verb) means "promise" or "guarantee".', pattern: w('warrant[s]?'), to: 'promise' },
  { id: 'en-obtain', term: 'obtain', plain: 'get', why: '"Obtain" means "get".', pattern: w('obtain(?:s|ed)?'), to: (m) => (/ed$/i.test(m) ? 'got' : /s$/i.test(m) ? 'gets' : 'get') },
  { id: 'en-provide', term: 'provide', plain: 'give', why: '"Provide" means "give".', pattern: w('provid(?:e|es|ing)'), to: (m) => ({ provide: 'give', provides: 'gives', providing: 'giving' }[m.toLowerCase()]) },
  { id: 'en-assistance', term: 'assistance', plain: 'help', why: '"Assistance" means "help".', pattern: w('assistance'), to: 'help' },
  { id: 'en-assist', term: 'assist', plain: 'help', why: '"Assist" means "help".', pattern: w('assist[s]?'), to: 'help' },
  { id: 'en-additional', term: 'additional', plain: 'more', why: '"Additional" means "more" or "extra".', pattern: w('additional'), to: 'more' },
  { id: 'en-numerous', term: 'numerous', plain: 'many', why: '"Numerous" means "many".', pattern: w('numerous'), to: 'many' },
  { id: 'en-subsequently', term: 'subsequently', plain: 'later', why: '"Subsequently" means "later".', pattern: w('subsequently'), to: 'later' },
  { id: 'en-currently', term: 'currently', plain: 'now', why: '"Currently" means "now".', pattern: w('currently'), to: 'now' },
  { id: 'en-expiration', term: 'expiration', plain: 'end date', why: '"Expiration" means "the date something ends".', pattern: w('expiration'), to: 'end date' },
  { id: 'en-expire', term: 'expire', plain: 'end', why: '"Expire" means "end".', pattern: w('expire[sd]?'), to: 'end' },
  { id: 'en-modification', term: 'modification', plain: 'change', why: '"Modification" means "change".', pattern: w('modification[s]?'), to: 'change' },
  { id: 'en-modify', term: 'modify', plain: 'change', why: '"Modify" means "change".', pattern: w('modif(?:y|ies|ied)'), to: (m) => (/ied$/i.test(m) ? 'changed' : /ies$/i.test(m) ? 'changes' : 'change') },
  { id: 'en-notify', term: 'notify', plain: 'tell', why: '"Notify" means "tell".', pattern: w('notif(?:y|ies|ied)'), to: (m) => (/ied$/i.test(m) ? 'told' : /ies$/i.test(m) ? 'tells' : 'tell') },
  { id: 'en-notification', term: 'notification', plain: 'notice', why: '"Notification" means "a notice".', pattern: w('notification[s]?'), to: 'notice' },
  { id: 'en-eligibility', term: 'eligibility', plain: 'whether you qualify', why: '"Eligibility" means "whether you qualify".', pattern: w('eligibility'), to: 'whether you qualify', skip: true },
  { id: 'en-eligible', term: 'eligible', plain: 'qualifying', why: '"Eligible" means "able to get it because you meet the rules".', pattern: w('eligible'), to: 'qualifying', skip: true },
  { id: 'en-eligible-residents', term: 'eligible residents', plain: 'residents who qualify', why: '"Eligible" means "able to get it because you meet the rules".', pattern: w('eligible residents'), to: 'residents who qualify' },
  { id: 'en-is-eligible', term: 'is eligible', plain: 'qualifies', why: '"Is eligible" means "qualifies".', pattern: w('is eligible'), to: 'qualifies' },
  { id: 'en-are-eligible', term: 'are eligible', plain: 'qualify', why: '"Are eligible" means "qualify".', pattern: w('are eligible'), to: 'qualify' },
  { id: 'en-eligibility-determination', term: 'eligibility determination', plain: 'decision about who qualifies', why: '"Eligibility determination" means "the decision about who qualifies".', pattern: w('eligibility determination'), to: 'the decision about who qualifies' },
  { id: 'en-verification-procedures', term: 'verification procedures', plain: 'checks', why: '"Verification procedures" just means "checks".', pattern: w('verification procedures'), to: 'checks' },
  { id: 'en-the-completion-of', term: 'the completion of', plain: '', why: '"The completion of" can usually be dropped: "after verification" is enough.', pattern: w('the completion of'), to: '' },
  { id: 'en-may-be-subject-to', term: 'may be subject to', plain: 'may face', why: '"May be subject to" means "may face" or "may get".', pattern: w('may be subject to'), to: 'may face' },
  { id: 'en-proof-of-residence', term: 'proof of residence', plain: 'proof of where you live', why: '"Proof of residence" is a paper showing where you live.', pattern: w('proof of residence'), to: 'proof of where you live' },
  { id: 'en-comply-with', term: 'comply with', plain: 'follow', why: '"Comply with" means "follow".', pattern: w('comply with'), to: 'follow' },
  { id: 'en-compliance', term: 'compliance', plain: 'following the rules', why: '"Compliance" means "following the rules".', pattern: w('compliance'), to: 'following the rules' },
  { id: 'en-violation', term: 'violation', plain: 'breaking the rules', why: '"Violation" means "breaking the rules".', pattern: w('violation[s]?'), to: 'breaking the rules' },
  { id: 'en-cease', term: 'cease', plain: 'stop', why: '"Cease" means "stop".', pattern: w('cease[sd]?'), to: (m) => (/d$/i.test(m) ? 'stopped' : /s$/i.test(m) ? 'stops' : 'stop') },
  { id: 'en-discontinue', term: 'discontinue', plain: 'stop', why: '"Discontinue" means "stop".', pattern: w('discontinue[sd]?'), to: (m) => (/d$/i.test(m) ? 'stopped' : /s$/i.test(m) ? 'stops' : 'stop') },
  { id: 'en-initiate', term: 'initiate', plain: 'start', why: '"Initiate" means "start".', pattern: w('initiate[sd]?'), to: (m) => (/d$/i.test(m) ? 'started' : /s$/i.test(m) ? 'starts' : 'start') },
  { id: 'en-ascertain', term: 'ascertain', plain: 'find out', why: '"Ascertain" means "find out".', pattern: w('ascertain'), to: 'find out' },
  { id: 'en-furnish', term: 'furnish', plain: 'give', why: '"Furnish" means "give" or "provide".', pattern: w('furnish'), to: 'give' },
  { id: 'en-evidencing', term: 'evidencing', plain: 'showing', why: '"Evidencing" means "showing proof of".', pattern: w('evidencing'), to: 'showing' },
  { id: 'en-documentation', term: 'documentation', plain: 'documents', why: '"Documentation" means "documents" or "papers".', pattern: w('documentation'), to: 'documents' },
  { id: 'en-individual', term: 'individual', plain: 'person', why: '"Individual" usually just means "person".', pattern: w('individual'), to: 'person' },
  { id: 'en-individuals', term: 'individuals', plain: 'people', why: '"Individuals" usually just means "people".', pattern: w('individuals'), to: 'people' },
  { id: 'en-any-individual-who', term: 'any individual who', plain: 'anyone who', why: '"Any individual who" means "anyone who".', pattern: w('any individual who'), to: 'anyone who' },
  { id: 'en-at-its-sole-discretion', term: 'at its sole discretion', plain: 'if it chooses', why: '"At its sole discretion" means "if it chooses to".', pattern: w('at (?:its|their) sole discretion'), to: 'if it chooses' },
  { id: 'en-sole-discretion', term: 'sole discretion', plain: 'own judgment', why: '"Sole discretion" means the power to decide alone.', pattern: w('sole discretion'), to: 'own judgment', noRule: true },
  { id: 'en-inaccurate', term: 'inaccurate', plain: 'wrong', why: '"Inaccurate" means "wrong" or "not correct".', pattern: w('inaccurate'), to: 'wrong' },
  { id: 'en-dispatched', term: 'dispatched', plain: 'sent', why: '"Dispatched" means "sent".', pattern: w('dispatch(?:ed)?'), to: 'sent' },
  { id: 'en-is-determined-to-be', term: 'is determined to be', plain: 'is found to be', why: '"Is determined to be" means "is found to be".', pattern: w('is determined to be'), to: 'is found to be' },
  { id: 'en-are-requested-to', term: 'are requested to', plain: 'are asked to', why: '"Are requested to" means "are asked to".', pattern: w('are requested to'), to: 'are asked to' },
  { id: 'en-requested-to', term: 'requested to', plain: 'asked to', why: '"Requested to" means "asked to".', pattern: w('requested to'), to: 'asked to' },
  { id: 'en-refrain-from-contacting', term: 'refrain from contacting', plain: 'not contact', why: '"Refrain from contacting" means "not contact".', pattern: w('refrain from contacting'), to: 'not contact' },
  { id: 'en-refrain-from', term: 'refrain from', plain: 'do not', why: '"Refrain from" means "do not".', pattern: w('refrain from'), to: 'do not' },
  { id: 'en-civil-penalties', term: 'civil penalties', plain: 'fines', why: '"Civil penalties" means "fines".', pattern: w('civil penalties'), to: 'fines' },
  { id: 'en-penalties', term: 'penalties', plain: 'fines', why: '"Penalties" means "fines" or "punishments".', pattern: w('penalt(?:y|ies)'), to: (m) => (m.toLowerCase() === 'penalties' ? 'fines' : 'fine') },
  { id: 'en-processed', term: 'processed', plain: 'used', why: '"Processed" often just means "used" or "handled".', pattern: w('processed'), to: 'used' },
  { id: 'en-retained', term: 'retained', plain: 'kept', why: '"Retained" means "kept".', pattern: w('retained'), to: 'kept' },
  { id: 'en-retain', term: 'retain', plain: 'keep', why: '"Retain" means "keep".', pattern: w('retain'), to: 'keep' },
  { id: 'en-disclosed', term: 'disclosed', plain: 'shared', why: '"Disclosed" means "shared" or "given out".', pattern: w('disclosed'), to: 'shared' },
  { id: 'en-disclose', term: 'disclose', plain: 'share', why: '"Disclose" means "share" or "give out".', pattern: w('disclose[sd]?'), to: 'share' },
  { id: 'en-disclosure', term: 'disclosure', plain: 'sharing', why: '"Disclosure" means "sharing information".', pattern: w('disclosure'), to: 'sharing' },
  { id: 'en-third-parties', term: 'third parties', plain: 'other companies', why: '"Third parties" means "other companies or people".', pattern: w('third parties'), to: 'other companies' },
  { id: 'en-third-party', term: 'third party', plain: 'other company', why: '"Third party" means "another company or person".', pattern: w('third part(?:y|ies)'), to: 'another company' },
  { id: 'en-expressly', term: 'expressly', plain: 'clearly', why: '"Expressly" means "clearly" or "in plain words".', pattern: w('expressly'), to: 'clearly' },
  { id: 'en-to-the-contrary', term: 'to the contrary', plain: '', why: '"To the contrary" is an old legal phrase that can usually be dropped.', pattern: w('to the contrary'), to: '', noRule: true },
  { id: 'en-prior', term: 'prior', plain: 'earlier', why: '"Prior" means "earlier".', pattern: w('prior'), to: 'earlier' },
  { id: 'en-request', term: 'request', plain: 'ask for', why: '"Request" is fine, but "ask for" is plainer.', pattern: w('request'), to: 'ask for', skip: true },
  { id: 'en-hereto', term: 'hereto', plain: 'to this document', why: '"Hereto" means "to this document".', pattern: w('hereto'), to: 'to this document', noRule: true },
  { id: 'en-whereby', term: 'whereby', plain: 'which means', why: '"Whereby" means "by which" or "which means".', pattern: w('whereby'), to: 'which means', noRule: true },
  { id: 'en-whereas', term: 'whereas', plain: 'because', why: '"Whereas" is legal writing for "because" or "while".', pattern: w('whereas'), to: 'because', noRule: true },
  { id: 'en-subject-to', term: 'subject to', plain: 'depending on', why: '"Subject to" means "only if" or "depending on".', pattern: w('subject to'), to: 'depending on', noRule: true },
  { id: 'en-and-or', term: 'and/or', plain: 'or both', why: '"And/or" is hard to read — write "or both" or rewrite the list.', pattern: /\band\/or\b/gi, to: 'or both', noRule: true },
  { id: 'en-pursuant', term: 'hereunder', plain: 'under this', why: '"Hereunder" means "under this document".', pattern: w('hereunder'), to: 'under this', noRule: true },
  { id: 'en-said', term: 'said', plain: 'the', why: '"Said" as in "said document" is old legal writing for "the".', pattern: w('said'), to: 'the', noRule: true },
  { id: 'en-aforesaid', term: 'aforesaid', plain: 'named earlier', why: '"Aforesaid" means "named earlier".', pattern: w('aforesaid'), to: 'named earlier', noRule: true },
  { id: 'en-witnesseth', term: 'witnesseth', plain: '', why: '"Witnesseth" is archaic contract wording.', pattern: w('witnesseth'), to: '', noRule: true },
];

// ───────────────────────────── Korean ─────────────────────────────

export const KO_ENTRIES = [
  { id: 'ko-gwiha', term: '귀하', plain: '고객님', why: 'A very formal way to write "you" in official letters.', whyKo: '편지에서 쓰는 딱딱한 "당신"이라는 뜻입니다.', pattern: /귀하/g, to: '고객님' },
  { id: 'ko-eoligeo', term: '~에 의거하여', plain: '~에 따라', why: '"에 의거하여" is legal Korean for "based on / under".', whyKo: '"~을 근거로 해서"라는 뜻입니다.', pattern: /에 의거하여|에 의거/g, to: '에 따라' },
  { id: 'ko-eohayeo', term: '~에 의하여', plain: '~에 따라', why: '"에 의하여" is legal Korean for "by / under".', whyKo: '"~에 따라"라는 뜻입니다.', pattern: /에 의하여|에 의해/g, to: '에 따라' },
  { id: 'ko-ro-inhae', term: '~로 인하여', plain: '~때문에', why: '"로 인하여" means "because of".', whyKo: '"~때문에"라는 뜻입니다.', pattern: /으로 인하여|로 인하여|으로 인해|로 인해/g, to: ' 때문에' },
  { id: 'ko-eul-tonghae', term: '~에 있어서', plain: '~에서', why: '"에 있어서" means "in / when it comes to".', whyKo: '"~에서는"이라는 뜻입니다.', pattern: /에 있어서/g, to: '에서' },
  { id: 'ko-hame-isssseo', term: '~함에 있어', plain: '~할 때', why: '"함에 있어" means "when doing".', whyKo: '"~할 때"라는 뜻입니다.', pattern: /함에 있어/g, to: '할 때' },
  { id: 'ko-hameurosseo', term: '~함으로써', plain: '~해서', why: '"함으로써" means "by doing".', whyKo: '"~해서"라는 뜻입니다.', pattern: /함으로써/g, to: '해서' },
  { id: 'ko-muneo-baramnida', term: '문의하시기 바랍니다', plain: '물어보세요', why: '"하시기 바랍니다" is a stiff request; "물어보세요" is friendlier.', whyKo: '"꼭 물어보세요"라는 뜻입니다.', pattern: /문의하시기 바랍니다|문의하여 주시기 바랍니다/g, to: '물어보세요' },
  { id: 'ko-yeollak-baramnida', term: '연락하시기 바랍니다', plain: '연락 주세요', why: '"하시기 바랍니다" is a stiff request.', whyKo: '"연락해 주세요"라는 뜻입니다.', pattern: /연락하시기 바랍니다|연락하여 주시기 바랍니다/g, to: '연락 주세요' },
  { id: 'ko-yuui-baramnida', term: '유의하시기 바랍니다', plain: '조심하세요', why: '"유의하시기 바랍니다" means "please be careful".', whyKo: '"조심하세요"라는 뜻입니다.', pattern: /유의하시기 바랍니다/g, to: '조심하세요' },
  { id: 'ko-jechul-baramnida', term: '제출하여 주시기 바랍니다', plain: '제출해 주세요', why: '"하여 주시기 바랍니다" is a stiff way to ask someone to do something.', whyKo: '"제출해 주세요"라는 뜻입니다.', pattern: /제출하여 주시기 바랍니다|제출하여 주십시오|제출하시기 바랍니다/g, to: '제출해 주세요' },
  { id: 'ko-hayeo-baramnida', term: '~하여 주시기 바랍니다', plain: '~해 주세요', why: '"하여 주시기 바랍니다" is a stiff way to ask someone to do something.', whyKo: '"~해 주세요"라는 뜻입니다.', pattern: /하여 주시기 바랍니다|하여 주십시오/g, to: '해 주세요' },
  { id: 'ko-hasigi-baramnida', term: '~하시기 바랍니다', plain: '~하세요', why: '"하시기 바랍니다" is a stiff way to give an instruction.', whyKo: '"~하세요"라는 뜻입니다.', pattern: /하시기 바랍니다/g, to: '하세요' },
  { id: 'ko-jusigi-baramnida', term: '~주시기 바랍니다', plain: '~주세요', why: '"주시기 바랍니다" is a stiff way to ask for something.', whyKo: '"~주세요"라는 뜻입니다.', pattern: /주시기 바랍니다/g, to: '주세요' },
  { id: 'ko-haeyeoya-hamnida', term: '~하여야 합니다', plain: '~해야 합니다', why: '"하여야 합니다" is formal for "must".', whyKo: '"반드시 ~해야 합니다"라는 뜻입니다.', pattern: /하여야 합니다|되어야 합니다/g, to: '해야 합니다' },
  { id: 'ko-haeyeoya', term: '~하여야', plain: '~해야', why: '"하여야" is formal for "must".', whyKo: '"~해야 한다"라는 뜻입니다.', pattern: /하여야|되어야/g, to: '해야' },
  { id: 'ko-geumji', term: '금지되어 있습니다', plain: '안 됩니다', why: '"금지되어 있습니다" means "is not allowed".', whyKo: '"하면 안 된다"는 뜻입니다.', pattern: /금지되어 있습니다|금지됩니다|금지되어 있다/g, to: '안 됩니다' },
  { id: 'ko-heoyong', term: '허용되지 않습니다', plain: '할 수 없습니다', why: '"허용되지 않습니다" means "is not allowed".', whyKo: '"할 수 없다"는 뜻입니다.', pattern: /허용되지 않습니다/g, to: '할 수 없습니다' },
  { id: 'ko-doeji-anseumnida', term: '~되지 않습니다', plain: '~안 됩니다', why: '"되지 않습니다" is a passive way to say "is not".', whyKo: '"~이 안 된다"는 뜻입니다.', pattern: /되지 않습니다/g, to: '안 됩니다' },
  { id: 'ko-anheun-gyeongu', term: '~지 않은 경우에는', plain: '~지 않으면', why: '"경우에는" ("in the case of") turns a rule into a long noun phrase.', whyKo: '"~하지 않으면"이라는 뜻입니다.', pattern: /지 않은 경우에는|지 않은 경우|않은 경우에는|않은 경우/g, to: (m) => (m.startsWith('지') ? '지 않으면' : '않으면') },
  { id: 'ko-haneun-gyeongu', term: '~하는 경우에는', plain: '~하면', why: '"하는 경우에는" means "if / when".', whyKo: '"~하면"이라는 뜻입니다.', pattern: /하는 경우에는|하는 경우/g, to: '하면' },
  { id: 'ko-doehl-gyeongu', term: '~될 경우', plain: '~되면', why: '"될 경우" means "if it becomes".', whyKo: '"~되면"이라는 뜻입니다.', pattern: /될 경우에는|될 경우/g, to: '되면' },
  { id: 'ko-in-gyeongu', term: '~인 경우', plain: '~일 때', why: '"인 경우" means "if it is".', whyKo: '"~일 때"라는 뜻입니다.', pattern: /인 경우에는|인 경우/g, to: '일 때' },
  { id: 'ko-han-gyeongu', term: '~한 경우', plain: '~했을 때', why: '"한 경우" means "if / when".', whyKo: '"~했을 때"라는 뜻입니다.', pattern: /한 경우에는|한 경우/g, to: '했을 때' },
  { id: 'ko-badeun-gyeongu', term: '받은 경우', plain: '받으면', why: '"받은 경우" means "if you receive".', whyKo: '"받으면"이라는 뜻입니다.', pattern: /받은 경우에는|받은 경우/g, to: '받으면' },
  { id: 'ko-gyeonggwa', term: '경과한 경우', plain: '지나면', why: '"경과한 경우" means "if the time has passed".', whyKo: '"지나면"이라는 뜻입니다.', pattern: /경과한 경우에는|경과한 경우/g, to: '지나면' },
  { id: 'ko-gyeongu', term: '경우', plain: '때', why: '"경우" means "case / when" — "때" is plainer.', whyKo: '"~할 때"라는 뜻입니다.', pattern: /경우에는|경우/g, to: (m) => (m.startsWith('경우에는') ? '때에는' : '때') },
  { id: 'ko-gihan-nae', term: '기한 내', plain: '정한 날까지', why: '"기한 내" means "by the deadline".', whyKo: '"정한 날까지"라는 뜻입니다.', pattern: /기한 내에|기한 내/g, to: '정한 날까지' },
  { id: 'ko-gihan', term: '기한', plain: '정한 날', why: '"기한" means "deadline".', whyKo: '"마감 날짜"라는 뜻입니다.', pattern: /기한/g, to: '정한 날' },
  { id: 'ko-jeugsi', term: '즉시', plain: '바로', why: '"즉시" means "immediately / right away".', whyKo: '"바로"라는 뜻입니다.', pattern: /즉시/g, to: '바로' },
  { id: 'ko-aulreo', term: '아울러', plain: '그리고', why: '"아울러" means "also / in addition".', whyKo: '"그리고"라는 뜻입니다.', pattern: /아울러,?\s*/g, to: '그리고 ' },
  { id: 'ko-mit', term: '및', plain: ',', why: '"및" ("and") in a list is plainer as a comma.', whyKo: '나열할 때는 쉼표로 충분합니다.', pattern: / 및 /g, to: ', ' },
  { id: 'ko-sanggi', term: '상기', plain: '위의', why: '"상기" means "above".', whyKo: '"위에 있는"이라는 뜻입니다.', pattern: /상기/g, to: '위의' },
  { id: 'ko-bon', term: '본', plain: '이', why: '"본" as in "본 계약" is formal for "this".', whyKo: '"이"라는 뜻입니다.', pattern: /(?<![\uAC00-\uD7A3])본 (?=[\uAC00-\uD7A3])/g, to: '이 ' },
  { id: 'ko-dangsa', term: '당사', plain: '우리 회사', why: '"당사" is a formal way to say "our company".', whyKo: '"우리 회사"라는 뜻입니다.', pattern: /당사는|당사가|당사의|당사를|당사/g, to: (m) => ({ 당사는: '우리 회사는', 당사가: '우리 회사가', 당사의: '우리 회사의', 당사를: '우리 회사를', 당사: '우리 회사' }[m]) },
  { id: 'ko-myeongsi', term: '명시되어 있습니다', plain: '적혀 있습니다', why: '"명시되어 있습니다" means "is written / stated".', whyKo: '"적혀 있습니다"라는 뜻입니다.', pattern: /명시되어 있습니다/g, to: '적혀 있습니다' },
  { id: 'ko-myeongsi2', term: '명시되어', plain: '적혀', why: '"명시되어" means "written / stated".', whyKo: '"적혀"라는 뜻입니다.', pattern: /명시되어/g, to: '적혀' },
  { id: 'ko-myeongsin', term: '명시된', plain: '적힌', why: '"명시된" means "stated".', whyKo: '"적힌"이라는 뜻입니다.', pattern: /명시된/g, to: '적힌' },
  { id: 'ko-gijae', term: '기재하여', plain: '적어', why: '"기재하여" means "write down".', whyKo: '"적어서"라는 뜻입니다.', pattern: /기재하여|기재하시기/g, to: '적어' },
  { id: 'ko-gubi', term: '구비서류', plain: '필요한 서류', why: '"구비서류" means "the documents you need to prepare".', whyKo: '"준비해야 하는 서류"라는 뜻입니다.', pattern: /구비서류|구비 서류/g, to: '필요한 서류' },
  { id: 'ko-gubihayeo', term: '구비하여', plain: '준비해', why: '"구비하여" means "prepare and bring".', whyKo: '"준비해서"라는 뜻입니다.', pattern: /구비하여/g, to: '준비해' },
  { id: 'ko-cheongguin', term: '청구인', plain: '청구하는 사람', why: '"청구인" means "the person making the claim".', whyKo: '"보험금을 요청하는 사람"이라는 뜻입니다.', pattern: /청구인/g, to: '청구하는 사람' },
  { id: 'ko-sinjeongin', term: '신청인', plain: '신청한 사람', why: '"신청인" means "the person applying".', whyKo: '"신청한 사람"이라는 뜻입니다.', pattern: /신청인/g, to: '신청한 사람' },
  { id: 'ko-suryeongin', term: '수령인', plain: '받는 사람', why: '"수령인" means "the person who receives it".', whyKo: '"받는 사람"이라는 뜻입니다.', pattern: /수령인/g, to: '받는 사람' },
  { id: 'ko-gonggo', term: '공고합니다', plain: '알립니다', why: '"공고합니다" means "announces".', whyKo: '"알립니다"라는 뜻입니다.', pattern: /공고합니다/g, to: '알립니다' },
  { id: 'ko-cheonggu-hagoja', term: '청구하고자 하는 경우', plain: '청구하려면', why: '"하고자 하는 경우" means "if you want to".', whyKo: '"청구하려면"이라는 뜻입니다.', pattern: /청구하고자 하는 경우에는|청구하고자 하는 경우/g, to: '청구하려면' },
  { id: 'ko-hagoja-haneun', term: '~하고자 하는', plain: '~하려는', why: '"하고자 하는" is formal for "wanting to".', whyKo: '"~하려는"이라는 뜻입니다.', pattern: /하고자 하는/g, to: '하려는' },
  { id: 'ko-hagoja', term: '~하고자', plain: '~하려고', why: '"하고자" is formal for "in order to".', whyKo: '"~하려고"라는 뜻입니다.', pattern: /하고자/g, to: '하려고' }, 
  { id: 'ko-cheombu', term: '첨부하여', plain: '붙여서', why: '"첨부하여" means "attach".', whyKo: '"붙여서"라는 뜻입니다.', pattern: /첨부하여/g, to: '붙여서' },
  { id: 'ko-jechul', term: '제출하여야', plain: '내야', why: '"제출하여야" means "must submit".', whyKo: '"내야 한다"라는 뜻입니다.', pattern: /제출하여야 합니다|제출하여야/g, to: (m) => (m.includes('합니다') ? '내야 합니다' : '내야') },
  { id: 'ko-jechul2', term: '제출하여', plain: '내', why: '"제출하여" means "submit".', whyKo: '"내서"라는 뜻입니다.', pattern: /제출하여/g, to: '내' },
  { id: 'ko-chogwa', term: '초과하는', plain: '넘는', why: '"초과하는" means "more than".', whyKo: '"넘는"이라는 뜻입니다.', pattern: /초과하는/g, to: '넘는' },
  { id: 'ko-somyeol', term: '소멸합니다', plain: '사라집니다', why: '"소멸합니다" means "expires / ends".', whyKo: '"사라집니다"라는 뜻입니다.', pattern: /소멸합니다/g, to: '사라집니다' },
  { id: 'ko-jeoe', term: '제외될 수 있으며', plain: '빠질 수 있고', why: '"제외되다" means "be left out".', whyKo: '"빠질 수 있다"는 뜻입니다.', pattern: /제외될 수 있으며|제외될 수 있습니다/g, to: (m) => (m.includes('있습니다') ? '빠질 수 있습니다' : '빠질 수 있고') },
  { id: 'ko-jeoe2', term: '제외되므로', plain: '빠지므로', why: '"제외되다" means "be left out".', whyKo: '"빠지기 때문에"라는 뜻입니다.', pattern: /제외되므로/g, to: '빠지므로' },
  { id: 'ko-jeoe3', term: '제외됩니다', plain: '빠집니다', why: '"제외되다" means "be left out".', whyKo: '"빠집니다"라는 뜻입니다.', pattern: /제외됩니다/g, to: '빠집니다' },
  { id: 'ko-tongji', term: '통지되어야 합니다', plain: '알려야 합니다', why: '"통지" means "notify".', whyKo: '"알려야 합니다"라는 뜻입니다.', pattern: /통지되어야 합니다|통지하여야 합니다/g, to: '알려야 합니다' },
  { id: 'ko-byeoldo', term: '별도로', plain: '따로', why: '"별도로" means "separately".', whyKo: '"따로"라는 뜻입니다.', pattern: /별도로/g, to: '따로' },
  { id: 'ko-daehayeo', term: '대하여는', plain: '대해서는', why: '"대하여는" is a stiff form of "about".', whyKo: '"대해서는"이라는 뜻입니다.', pattern: /대하여는/g, to: '대해서는' },
  { id: 'ko-wanryo-hu', term: '완료한 후', plain: '마친 뒤', why: '"완료한 후" means "after finishing".', whyKo: '"마친 뒤"라는 뜻입니다.', pattern: /완료한 후/g, to: '마친 뒤' },
  { id: 'ko-gyeoljeong-hu', term: '결정한 후', plain: '정한 뒤', why: '"결정한 후" means "after deciding".', whyKo: '"정한 뒤"라는 뜻입니다.', pattern: /결정한 후/g, to: '정한 뒤' },
  { id: 'ko-wiban', term: '위반할 경우', plain: '어기면', why: '"위반" means "breaking a rule".', whyKo: '"어기면"이라는 뜻입니다.', pattern: /위반할 경우/g, to: '어기면' },
  { id: 'ko-haeng', term: '이행하여야', plain: '지켜야', why: '"이행" means "carry out / keep (a promise)".', whyKo: '"지켜야"라는 뜻입니다.', pattern: /이행하여야/g, to: '지켜야' },
  { id: 'ko-goi', term: '고의 또는 중대한 과실', plain: '일부러 하거나 큰 실수', why: '"고의" means "on purpose", "중대한 과실" means "a serious mistake".', whyKo: '"일부러 한 일이나 아주 큰 실수"라는 뜻입니다.', pattern: /고의 또는 중대한 과실/g, to: '일부러 하거나 큰 실수' },
  { id: 'ko-napbu-gloss', term: '납부', plain: '내기', why: '"납부" means "pay (a bill or fee)".', whyKo: '"돈을 내는 것"이라는 뜻입니다.', pattern: /납부/g, noRule: true },
  { id: 'ko-daman', term: '다만', plain: '하지만', why: '"다만" is a formal "however".', whyKo: '"하지만"이라는 뜻입니다.', pattern: /다만,?\s*/g, to: '하지만 ' },
  { id: 'ko-gaesi', term: '개시되며', plain: '시작되고', why: '"개시되다" means "begin".', whyKo: '"시작된다"는 뜻입니다.', pattern: /개시되며|개시됩니다|개시/g, to: (m) => (m === '개시되며' ? '시작되고' : m === '개시됩니다' ? '시작됩니다' : '시작') },
  { id: 'ko-yakjeong', term: '약정한', plain: '정한', why: '"약정하다" means "agree on".', whyKo: '"서로 정한"이라는 뜻입니다.', pattern: /약정한/g, to: '정한' },
  { id: 'ko-jigeup-gloss', term: '지급', plain: '돈을 줌', why: '"지급" means "pay out".', whyKo: '"돈을 주는 것"이라는 뜻입니다.', pattern: /지급(?!비)/g, noRule: true },
  { id: 'ko-jigeup-doe', term: '지급됩니다', plain: '나옵니다', why: '"지급됩니다" means "is paid out".', whyKo: '"돈이 나온다"는 뜻입니다.', pattern: /지급됩니다/g, to: '나옵니다' },
  { id: 'ko-cheonggu-gloss', term: '청구', plain: '요청하기', why: '"청구" means "claim / request (money)".', whyKo: '"돈을 달라고 요청하는 것"이라는 뜻입니다.', pattern: /청구(?!인|하고자)/g, noRule: true },
  { id: 'ko-myeonchaek', term: '면책', plain: '책임을 지지 않음', why: '"면책" means "not being held responsible".', whyKo: '"책임을 지지 않는다"는 뜻입니다.', pattern: /면책/g, noRule: true },
  { id: 'ko-sonhae', term: '손해배상', plain: '손해를 물어 줌', why: '"손해배상" means "paying back for damage".', whyKo: '"입은 피해를 돈으로 물어 주는 것"이라는 뜻입니다.', pattern: /손해배상/g, noRule: true },
  { id: 'ko-wiban-gloss', term: '위반', plain: '어기기', why: '"위반" means "breaking a rule".', whyKo: '"규칙을 어기는 것"이라는 뜻입니다.', pattern: /위반/g, noRule: true },
  { id: 'ko-ihaeng-gloss', term: '이행', plain: '지키기', why: '"이행" means "keeping a promise or contract".', whyKo: '"약속을 지키는 것"이라는 뜻입니다.', pattern: /이행/g, noRule: true },
  { id: 'ko-hoein', term: '~함', plain: '~하기', why: '"~함" endings make a sentence sound like a legal form.', whyKo: '"~하는 것"이라는 뜻입니다.', pattern: /(?<=[가-힣])함(?=[.,\s]|$)/g, noRule: true },
  { id: 'ko-pibohumja', term: '피보험자', plain: '보험으로 보호받는 사람', why: '"피보험자" is the person the insurance covers.', whyKo: '"보험으로 보호받는 사람"이라는 뜻입니다.', pattern: /피보험자/g, noRule: true },
  { id: 'ko-gyeongyakja', term: '보험계약자', plain: '보험에 든 사람', why: '"보험계약자" is the person who signed up for the insurance.', whyKo: '"보험에 가입한 사람"이라는 뜻입니다.', pattern: /보험계약자/g, noRule: true },
  { id: 'ko-cheonggugwon', term: '청구권', plain: '요구할 권리', why: '"청구권" means "the right to claim".', whyKo: '"돈을 달라고 요구할 수 있는 권리"라는 뜻입니다.', pattern: /청구권/g, noRule: true },
  { id: 'ko-jungwisoedeuk', term: '기준 중위소득', plain: '소득 기준선', why: '"기준 중위소득" is the government\'s standard middle-income line.', whyKo: '"나라에서 정한 가구 소득의 기준선"이라는 뜻입니다.', pattern: /기준 중위소득/g, noRule: true },
  { id: 'ko-deungbon', term: '주민등록등본', plain: '주소가 적힌 공식 서류', why: '"주민등록등본" is an official paper listing where you live.', whyKo: '"주민센터에서 떼는 주소 확인 서류"라는 뜻입니다.', pattern: /주민등록등본/g, noRule: true },
  { id: 'ko-yeoboo', term: '여부', plain: '인지 아닌지', why: '"여부" means "whether or not".', whyKo: '"~인지 아닌지"라는 뜻입니다.', pattern: /여부/g, noRule: true },
  { id: 'ko-ganggwangyi', term: '중대한 과실', plain: '큰 실수', why: '"중대한 과실" means "a serious mistake".', whyKo: '"아주 큰 실수"라는 뜻입니다.', pattern: /중대한 과실/g, noRule: true },
  { id: 'ko-goi-gloss', term: '고의', plain: '일부러', why: '"고의" means "on purpose".', whyKo: '"일부러"라는 뜻입니다.', pattern: /고의/g, noRule: true },
];

export const GLOSSARY = { en: EN_ENTRIES, ko: KO_ENTRIES };

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Pre-build lightweight matchers for every entry that has a term pattern.
function toRegex(entry) {
  if (entry.pattern instanceof RegExp) {
    return new RegExp(entry.pattern.source, entry.pattern.flags.includes('g') ? entry.pattern.flags : entry.pattern.flags + 'g');
  }
  // term like "~에 의거하여" -> match the meaningful part; generic fallback
  return w(escapeRe(entry.term.replace(/^~/, '').trim()));
}

const COMPILED = {
  en: EN_ENTRIES.map((e) => ({ entry: e, re: toRegex(e) })),
  ko: KO_ENTRIES.map((e) => ({ entry: e, re: toRegex(e) })),
};

/**
 * Find glossary terms inside a sentence.
 * Returns non-overlapping matches sorted by position:
 *   { start, end, term, plain, why, whyKo, entryId, canRewrite }
 * Longest match wins when two terms overlap.
 */
export function findGlossary(text, lang) {
  const s = String(text || '');
  const list = COMPILED[lang] || COMPILED.en;
  const candidates = [];
  for (const { entry, re } of list) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s)) !== null) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      candidates.push({
        start: m.index,
        end: m.index + m[0].length,
        matched: m[0],
        entry,
        canRewrite: !entry.noRule && !entry.skip && entry.to !== undefined,
      });
    }
  }
  // longest match first, then leftmost
  candidates.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const chosen = [];
  for (const c of candidates) {
    if (chosen.some((x) => c.start < x.end && c.end > x.start)) continue;
    chosen.push(c);
  }
  chosen.sort((a, b) => a.start - b.start);
  return chosen.map((c) => ({
    start: c.start,
    end: c.end,
    matched: c.matched,
    term: c.entry.term,
    plain: c.entry.plain,
    why: c.entry.why,
    whyKo: c.entry.whyKo || null,
    entryId: c.entry.id,
    canRewrite: c.canRewrite,
  }));
}

/** Terms with a rewrite rule (used by the rewriter and for the jargon feature). */
export function glossaryTermsFor(lang) {
  return (GLOSSARY[lang] || GLOSSARY.en).map((e) => ({ id: e.id, term: e.term, regex: toRegex(e), to: e.to, noRule: e.noRule, skip: e.skip }));
}
